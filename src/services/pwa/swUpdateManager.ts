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

  // If the scriptURL includes a version query or custom path, preserve it directly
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

  // Optionally fetch the script text to compute a deterministic build fingerprint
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
  // Do not fetch in vitest/jsdom unless explicitly mocked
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
  private userRequestedUpdate = false;
  private hasReloaded = false;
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
   * Initializes the singleton service worker update listener once for the application lifetime.
   */
  public initialize(): void {
    if (this.initialized) return;
    if (typeof window === 'undefined' || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }

    this.initialized = true;
    this.syncFromStorage();
    this.attachControllerChangeListener();

    // Inspect existing registration if present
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

    // Register via virtual:pwa-register once
    import('virtual:pwa-register')
      .then(({ registerSW }) => {
        const updateSW = registerSW({
          immediate: false,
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
          await updateSW(false);
        };
      })
      .catch(() => {
        // Fallback for environments without virtual:pwa-register
      });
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

  /**
   * Handles controllerchange when a new service worker takes control of the page.
   * Only reloads if the user explicitly clicked "Update now", preventing unexpected reloads or loops.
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

    if (this.userRequestedUpdate && !this.hasReloaded) {
      this.hasReloaded = true;
      this.userRequestedUpdate = false;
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
            // Only treat as an update if there is already an active controller/worker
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
      // No waiting worker exists; ensure false update notifications are cleared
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

    // Do not prompt if there is no existing active controller (first-time installation)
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
   * Evaluates a waiting service worker to determine whether it is a genuinely new version,
   * an already activated version, or a version dismissed by the user in this session.
   */
  public async evaluateWaitingWorker(
    worker: ServiceWorkerLike | null,
    registration?: ServiceWorkerRegistrationLike | null,
  ): Promise<void> {
    if (!worker) {
      return;
    }

    // Ignore dev-sw.js in Vite development server to prevent false random-revision prompts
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
    const dismissedVersionId = readDismissedVersionId() ?? this.snapshot.dismissedVersionId;

    // 1. If this exact worker version was already activated by the user, do not prompt again.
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

    // 2. If this exact worker version was dismissed ("Later" or "X") in this session, keep hidden.
    if (dismissedVersionId && versionId === dismissedVersionId) {
      this.emit({
        status: 'dismissed',
        needRefresh: false,
        pendingVersionId: versionId,
        dismissedVersionId,
      });
      return;
    }

    // 3. Genuine new version waiting -> display notification once.
    this.emit({
      status: 'available',
      needRefresh: true,
      pendingVersionId: versionId,
      activatedVersionId,
      dismissedVersionId,
      isActivating: false,
    });
  }

  /**
   * Dismisses the update notification for the current session ("Later" or "X")
   * while preserving the pending update worker so it is not falsely marked as installed.
   */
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
   * Activates the waiting service worker when the user clicks "Update now".
   * Protects active focus timer sessions, sends SKIP_WAITING, records the activated version,
   * and reloads once when the worker takes control.
   */
  public async triggerUpdate(): Promise<boolean> {
    // Critical safety rule: Never interrupt an active running focus timer session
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

    // Persist activated version so this version never prompts again after reload
    writeActivatedVersionId(targetVersionId);
    writeDismissedVersionId(null);

    this.userRequestedUpdate = true;
    this.emit({
      status: 'activating',
      needRefresh: false,
      isActivating: true,
      activatedVersionId: targetVersionId,
      dismissedVersionId: null,
    });

    if (!waiting) {
      // No waiting worker reference (e.g., already activated externally)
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

      // Safe fallback timeout in case controllerchange/statechange is not emitted by the environment
      setTimeout(finish, 400);
    });

    return true;
  }

  public setNeedRefreshForTesting(value: boolean, versionId = 'sw-test-version'): void {
    if (value) {
      this.emit({
        status: 'available',
        needRefresh: true,
        pendingVersionId: versionId,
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
    this.observedRegistrations = new WeakSet<object>();
    this.currentRegistration = null;
    this.waitingWorker = null;
    this.externalUpdateCallback = null;
    this.initialized = false;
    this.userRequestedUpdate = false;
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
