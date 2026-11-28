import { STORAGE_PREFIX } from '@/lib/constants/app';
import { useFocusStore } from '@/store/useFocusStore';

export type SWUpdateLifecycleStatus =
  | 'idle'
  | 'available'
  | 'dismissed'
  | 'activating'
  | 'activated';

export interface SWUpdateSnapshot {
  status: SWUpdateLifecycleStatus;
  needRefresh: boolean;
  offlineReady: boolean;
  pendingVersionId: string | null;
  activatedVersionId: string | null;
  dismissedVersionId: string | null;
  isActivating: boolean;
}

interface PersistedSWUpdateRecord {
  activatedVersionId: string | null;
  activatedAt: string | null;
}

const ACTIVATED_STORAGE_KEY = `${STORAGE_PREFIX}pwa.sw_update_state`;
const DISMISSED_SESSION_KEY = `${STORAGE_PREFIX}pwa.sw_dismissed_version`;
const UPDATE_CHECK_THROTTLE_MS = 5 * 60 * 1000;
const STANDALONE_UPDATE_CHECK_THROTTLE_MS = 60 * 1000;

/**
 * Detects whether the app is currently running as an installed PWA (standalone display mode).
 */
export function isStandaloneInstalledApp(): boolean {
  if (typeof window === 'undefined') return false;
  const standaloneMedia =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(display-mode: standalone)').matches
      : false;
  return (
    standaloneMedia ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

export interface ServiceWorkerLike {
  scriptURL: string;
  state: ServiceWorkerState;
  version?: string;
  postMessage: (message: unknown) => void;
  addEventListener?: (type: string, listener: EventListener) => void;
  removeEventListener?: (type: string, listener: EventListener) => void;
}

export interface ServiceWorkerRegistrationLike {
  waiting: ServiceWorkerLike | null;
  installing: ServiceWorkerLike | null;
  active: ServiceWorkerLike | null;
  update?: () => Promise<unknown>;
  addEventListener?: (type: string, listener: EventListener) => void;
  removeEventListener?: (type: string, listener: EventListener) => void;
}

function readActivatedVersionId(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(ACTIVATED_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedSWUpdateRecord>;
    return typeof parsed.activatedVersionId === 'string' ? parsed.activatedVersionId : null;
  } catch {
    return null;
  }
}

function writeActivatedVersionId(versionId: string): void {
  if (typeof window === 'undefined') return;
  try {
    const payload: PersistedSWUpdateRecord = {
      activatedVersionId: versionId,
      activatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(ACTIVATED_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage write errors in restricted browsing modes
  }
}

function readDismissedVersionId(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage.getItem(DISMISSED_SESSION_KEY);
  } catch {
    return null;
  }
}

function writeDismissedVersionId(versionId: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (versionId) {
      window.sessionStorage.setItem(DISMISSED_SESSION_KEY, versionId);
    } else {
      window.sessionStorage.removeItem(DISMISSED_SESSION_KEY);
    }
  } catch {
    // Ignore sessionStorage errors
  }
}

/**
 * Computes a deterministic 32-bit FNV-1a hash string for service worker script contents.
 */
export function computeScriptHash(content: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < content.length; i++) {
    hash ^= content.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `sw-${(hash >>> 0).toString(16).padStart(8, '0')}`;
}

/**
 * Resolves a deterministic version identifier for a waiting service worker.
 * Uses explicit worker version, URL query parameters, or a content hash of the script.
 */
export async function resolveWorkerVersionId(
  worker: ServiceWorkerLike,
  scriptFetcher?: (url: string) => Promise<string | null>,
): Promise<string> {
  if (typeof worker.version === 'string' && worker.version.trim().length > 0) {
    return `sw-ver:${worker.version.trim()}`;
  }

  const scriptURL = worker.scriptURL || '/sw.js';

  try {
    const parsedUrl = new URL(
      scriptURL,
      typeof window !== 'undefined' ? window.location.origin : 'http://localhost',
    );
    if (parsedUrl.search && parsedUrl.search !== '?dev-sw') {
      return `sw-url:${parsedUrl.pathname}${parsedUrl.search}`;
    }
  } catch {
    // Ignore URL parsing error and continue
  }

  if (scriptFetcher) {
    try {
      const text = await scriptFetcher(scriptURL);
      if (text && text.length > 0) {
        return computeScriptHash(text);
      }
    } catch {
      // Fallback to scriptURL
    }
  }

  return `sw-url:${scriptURL}`;
}

async function defaultScriptFetcher(url: string): Promise<string | null> {
  if (typeof window === 'undefined' || typeof window.fetch !== 'function') {
    return null;
  }
  if (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent || '')) {
    return null;
  }
  try {
    const response = await window.fetch(url, { cache: 'no-store' });
    if (!response.ok) return null;
    return await response.text();
  } catch {
    return null;
  }
}

type Subscriber = (snapshot: SWUpdateSnapshot) => void;

class SWUpdateManager {
  private snapshot: SWUpdateSnapshot = {
    status: 'idle',
    needRefresh: false,
    offlineReady: false,
    pendingVersionId: null,
    activatedVersionId: null,
    dismissedVersionId: null,
    isActivating: false,
  };

  private subscribers = new Set<Subscriber>();
  private observedRegistrations = new WeakSet<object>();
  private currentRegistration: ServiceWorkerRegistrationLike | null = null;
  private waitingWorker: ServiceWorkerLike | null = null;
  private externalUpdateCallback: (() => Promise<void>) | null = null;
  private initialized = false;
  private controllerChangeAttached = false;
  private visibilityListenerAttached = false;
  private hadControllerOnInit = false;
  private lastUpdateCheckAt = 0;
  private pendingReload = false;
  private hasReloaded = false;
  private deferredFocusUnsubscribe: (() => void) | null = null;
  private reloadHandler: () => void = () => {
    if (typeof window !== 'undefined' && typeof window.location?.reload === 'function') {
      try {
        window.location.reload();
      } catch {
        // Ignore in test environments where reload is not implemented
      }
    }
  };
  private scriptFetcher: (url: string) => Promise<string | null> = defaultScriptFetcher;

  constructor() {
    this.syncFromStorage();
  }

  private syncFromStorage(): void {
    const activatedVersionId = readActivatedVersionId();
    const dismissedVersionId = readDismissedVersionId();
    this.snapshot = {
      ...this.snapshot,
      activatedVersionId,
      dismissedVersionId,
    };
  }

  public getSnapshot(): SWUpdateSnapshot {
    return this.snapshot;
  }

  public subscribe(listener: Subscriber): () => void {
    this.subscribers.add(listener);
    listener(this.snapshot);
    return () => {
      this.subscribers.delete(listener);
    };
  }

  private emit(partial: Partial<SWUpdateSnapshot>): void {
    this.snapshot = {
      ...this.snapshot,
      ...partial,
    };
    for (const listener of this.subscribers) {
      listener(this.snapshot);
    }
  }

  public setReloadHandlerForTesting(handler: () => void): void {
    this.reloadHandler = handler;
  }

  public setScriptFetcherForTesting(fetcher: (url: string) => Promise<string | null>): void {
    this.scriptFetcher = fetcher;
  }

  /**
   * Initializes the singleton service worker auto-update listener once for the application lifetime.
   */
  public initialize(): void {
    if (this.initialized) return;
    if (typeof window === 'undefined' || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }

    this.initialized = true;
    this.hadControllerOnInit = Boolean(navigator.serviceWorker.controller);
    this.syncFromStorage();
    this.attachControllerChangeListener();
    this.attachVisibilityUpdateCheck();

    if (typeof navigator.serviceWorker.getRegistration === 'function') {
      void navigator.serviceWorker
        .getRegistration()
        .then((reg) => {
          if (reg) {
            void this.attachRegistration(reg as unknown as ServiceWorkerRegistrationLike);
          }
        })
        .catch(() => {
          // Ignore registration lookup errors
        });
    }

    // Register via virtual:pwa-register with immediate auto-update
    import('virtual:pwa-register')
      .then(({ registerSW }) => {
        const updateSW = registerSW({
          immediate: true,
          onRegisteredSW: (_swUrl, reg) => {
            if (reg) {
              void this.attachRegistration(reg as unknown as ServiceWorkerRegistrationLike);
            }
          },
          onRegistered: (reg) => {
            if (reg) {
              void this.attachRegistration(reg as unknown as ServiceWorkerRegistrationLike);
            }
          },
          onNeedRefresh: () => {
            void this.checkRegistrationForWaitingUpdate();
          },
          onOfflineReady: () => {
            this.emit({ offlineReady: true });
          },
        });

        this.externalUpdateCallback = async () => {
          await updateSW(true);
        };
      })
      .catch(() => {
        // Fallback for environments without virtual:pwa-register
      });
  }

  private checkForRegistrationUpdate(force = false): void {
    if (!this.currentRegistration?.update) return;
    const now = Date.now();
    const throttleMs = isStandaloneInstalledApp()
      ? STANDALONE_UPDATE_CHECK_THROTTLE_MS
      : UPDATE_CHECK_THROTTLE_MS;
    if (!force && now - this.lastUpdateCheckAt < throttleMs) return;
    this.lastUpdateCheckAt = now;
    void this.currentRegistration.update().catch(() => undefined);
  }

  private attachVisibilityUpdateCheck(): void {
    if (this.visibilityListenerAttached || typeof document === 'undefined') return;
    this.visibilityListenerAttached = true;

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return;
      this.checkForRegistrationUpdate();
    });

    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        this.checkForRegistrationUpdate(true);
      });
    }
  }

  private attachControllerChangeListener(): void {
    if (this.controllerChangeAttached) return;
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    const swContainer = navigator.serviceWorker;
    if (!swContainer || typeof swContainer.addEventListener !== 'function') return;

    this.controllerChangeAttached = true;
    swContainer.addEventListener('controllerchange', () => {
      this.handleControllerChange();
    });
  }

  private scheduleAutoActivateAfterFocus(): void {
    if (this.deferredFocusUnsubscribe) return;
    this.deferredFocusUnsubscribe = useFocusStore.subscribe((state) => {
      if (state.activeTimer?.status !== 'running') {
        const unsub = this.deferredFocusUnsubscribe;
        this.deferredFocusUnsubscribe = null;
        unsub?.();
        if (this.waitingWorker || this.snapshot.pendingVersionId) {
          void this.triggerUpdate();
        }
      }
    });
  }

  /**
   * Handles controllerchange when a new service worker takes control of the page.
   * Automatically reloads once to display the latest version without prompting the user,
   * while strictly preventing reload loops and protecting active focus sessions.
   */
  public handleControllerChange(): void {
    const activatedVersion = this.snapshot.pendingVersionId ?? this.snapshot.activatedVersionId;
    if (activatedVersion) {
      writeActivatedVersionId(activatedVersion);
    }
    writeDismissedVersionId(null);
    this.waitingWorker = null;

    this.emit({
      status: 'activated',
      needRefresh: false,
      isActivating: false,
      pendingVersionId: null,
      activatedVersionId: activatedVersion ?? this.snapshot.activatedVersionId,
      dismissedVersionId: null,
    });

    const isFocusActive = Boolean(
      useFocusStore.getState().activeTimer?.status === 'running',
    );
    const shouldReload =
      (this.pendingReload || (this.initialized && this.hadControllerOnInit)) &&
      !this.hasReloaded &&
      !isFocusActive;

    if (shouldReload) {
      this.hasReloaded = true;
      this.pendingReload = false;
      this.reloadHandler();
    }
  }

  /**
   * Attaches lifecycle listeners to a ServiceWorkerRegistration without duplicating listeners.
   */
  public async attachRegistration(registration: ServiceWorkerRegistrationLike): Promise<void> {
    this.currentRegistration = registration;

    if (!this.observedRegistrations.has(registration)) {
      this.observedRegistrations.add(registration);

      registration.addEventListener?.('updatefound', () => {
        const installing = registration.installing;
        if (!installing) return;

        installing.addEventListener?.('statechange', () => {
          if (installing.state === 'installed') {
            const hasExistingController = Boolean(
              (typeof navigator !== 'undefined' && navigator.serviceWorker?.controller) ||
                (registration.active && registration.active !== installing),
            );
            if (hasExistingController) {
              void this.evaluateWaitingWorker(registration.waiting ?? installing, registration);
            } else {
              this.emit({ offlineReady: true });
            }
          }
        });
      });
    }

    await this.checkRegistrationForWaitingUpdate(registration);

    // For installed standalone apps, proactively check for newer SW builds on startup
    if (isStandaloneInstalledApp()) {
      this.checkForRegistrationUpdate();
    }
  }

  public async checkRegistrationForWaitingUpdate(
    registration?: ServiceWorkerRegistrationLike | null,
  ): Promise<void> {
    const reg =
      registration ??
      this.currentRegistration ??
      ((typeof navigator !== 'undefined' &&
      typeof navigator.serviceWorker?.getRegistration === 'function'
        ? await navigator.serviceWorker.getRegistration().catch(() => null)
        : null) as ServiceWorkerRegistrationLike | null);

    if (!reg) {
      return;
    }

    this.currentRegistration = reg;

    if (!reg.waiting) {
      if (this.snapshot.needRefresh && !this.snapshot.isActivating) {
        this.waitingWorker = null;
        this.emit({
          status: 'idle',
          needRefresh: false,
          pendingVersionId: null,
        });
      }
      return;
    }

    const hasExistingController = Boolean(
      (typeof navigator !== 'undefined' && navigator.serviceWorker?.controller) ||
        (reg.active && reg.active !== reg.waiting),
    );
    if (!hasExistingController) {
      return;
    }

    await this.evaluateWaitingWorker(reg.waiting, reg);
  }

  /**
   * Evaluates a waiting service worker and automatically activates genuinely new versions
   * so users immediately receive the updated site without being asked to update.
   */
  public async evaluateWaitingWorker(
    worker: ServiceWorkerLike | null,
    registration?: ServiceWorkerRegistrationLike | null,
  ): Promise<void> {
    if (!worker) {
      return;
    }

    // Ignore dev-sw.js in Vite development server
    if (worker.scriptURL && worker.scriptURL.includes('dev-sw.js')) {
      return;
    }

    if (worker.state === 'activated' || worker.state === 'redundant') {
      return;
    }

    if (registration) {
      this.currentRegistration = registration;
    }
    this.waitingWorker = worker;

    const versionId = await resolveWorkerVersionId(worker, this.scriptFetcher);
    const activatedVersionId = readActivatedVersionId() ?? this.snapshot.activatedVersionId;

    // 1. If this exact worker version was already activated, skip re-reloading to avoid loops.
    if (activatedVersionId && versionId === activatedVersionId) {
      try {
        worker.postMessage({ type: 'SKIP_WAITING' });
      } catch {
        // Ignore postMessage error
      }
      this.emit({
        status: 'activated',
        needRefresh: false,
        pendingVersionId: null,
        activatedVersionId,
      });
      return;
    }

    // 2. Installed PWA app (standalone): show bottom "Update Available" popup button
    // instead of silently force-reloading so installed users can update on demand.
    if (isStandaloneInstalledApp()) {
      const dismissedVersionId = readDismissedVersionId() ?? this.snapshot.dismissedVersionId;
      if (dismissedVersionId && dismissedVersionId === versionId) {
        this.emit({
          status: 'dismissed',
          needRefresh: false,
          pendingVersionId: versionId,
          activatedVersionId,
          dismissedVersionId,
          isActivating: false,
        });
        return;
      }

      this.emit({
        status: 'available',
        needRefresh: true,
        pendingVersionId: versionId,
        activatedVersionId,
        dismissedVersionId: null,
        isActivating: false,
      });
      return;
    }

    // 3. Regular website visitor: record version and auto-activate silently without prompting.
    this.emit({
      status: 'available',
      needRefresh: false,
      pendingVersionId: versionId,
      activatedVersionId,
      dismissedVersionId: null,
      isActivating: false,
    });

    const activated = await this.triggerUpdate();
    if (!activated) {
      // Deferred silently because a focus timer session is actively running
      this.scheduleAutoActivateAfterFocus();
    }
  }

  public dismissUpdate(): void {
    const versionToDismiss = this.snapshot.pendingVersionId ?? 'sw-pending-dismissed';
    writeDismissedVersionId(versionToDismiss);
    this.emit({
      status: 'dismissed',
      needRefresh: false,
      dismissedVersionId: versionToDismiss,
      isActivating: false,
    });
  }

  /**
   * Silently activates the waiting service worker.
   * Protects active running focus timer sessions, sends SKIP_WAITING, records the activated
   * version to guarantee no loops, and reloads once when the worker takes control.
   */
  public async triggerUpdate(): Promise<boolean> {
    const isFocusActive = Boolean(
      useFocusStore.getState().activeTimer?.status === 'running',
    );
    if (isFocusActive) {
      return false;
    }

    if (this.snapshot.isActivating) {
      return true;
    }

    const waiting = this.waitingWorker ?? this.currentRegistration?.waiting ?? null;
    const targetVersionId =
      this.snapshot.pendingVersionId ??
      (waiting ? await resolveWorkerVersionId(waiting, this.scriptFetcher) : 'sw-activated');

    writeActivatedVersionId(targetVersionId);
    writeDismissedVersionId(null);

    this.pendingReload = true;
    this.emit({
      status: 'activating',
      needRefresh: false,
      isActivating: true,
      activatedVersionId: targetVersionId,
      dismissedVersionId: null,
    });

    if (!waiting) {
      if (this.externalUpdateCallback) {
        await this.externalUpdateCallback();
      }
      this.handleControllerChange();
      return true;
    }

    await new Promise<void>((resolve) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        this.handleControllerChange();
        resolve();
      };

      const onStateChange = () => {
        if (waiting.state === 'activated' || waiting.state === 'redundant') {
          waiting.removeEventListener?.('statechange', onStateChange);
          finish();
        }
      };

      waiting.addEventListener?.('statechange', onStateChange);

      try {
        waiting.postMessage({ type: 'SKIP_WAITING' });
      } catch {
        // Ignore postMessage failure
      }

      if (this.externalUpdateCallback) {
        void this.externalUpdateCallback().catch(() => undefined);
      }

      setTimeout(finish, 400);
    });

    return true;
  }

  public setNeedRefreshForTesting(value: boolean, versionId = 'sw-test-version'): void {
    if (value) {
      this.emit({
        status: 'available',
        needRefresh: isStandaloneInstalledApp(),
        pendingVersionId: versionId,
        dismissedVersionId: null,
        isActivating: false,
      });
    } else {
      this.emit({
        status: 'idle',
        needRefresh: false,
        isActivating: false,
      });
    }
  }

  public resetForTesting(): void {
    this.deferredFocusUnsubscribe?.();
    this.deferredFocusUnsubscribe = null;
    this.observedRegistrations = new WeakSet<object>();
    this.currentRegistration = null;
    this.waitingWorker = null;
    this.externalUpdateCallback = null;
    this.initialized = false;
    this.hadControllerOnInit = false;
    this.lastUpdateCheckAt = 0;
    this.pendingReload = false;
    this.hasReloaded = false;
    this.scriptFetcher = defaultScriptFetcher;
    this.reloadHandler = () => {
      if (typeof window !== 'undefined' && typeof window.location?.reload === 'function') {
        try {
          window.location.reload();
        } catch {
          // Ignore in jsdom
        }
      }
    };
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(ACTIVATED_STORAGE_KEY);
        window.sessionStorage.removeItem(DISMISSED_SESSION_KEY);
      } catch {
        // Ignore
      }
    }
    this.snapshot = {
      status: 'idle',
      needRefresh: false,
      offlineReady: false,
      pendingVersionId: null,
      activatedVersionId: null,
      dismissedVersionId: null,
      isActivating: false,
    };
    for (const listener of this.subscribers) {
      listener(this.snapshot);
    }
  }
}

export const swUpdateManager = new SWUpdateManager();
