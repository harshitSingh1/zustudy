import { useEffect, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const PWA_PROMPT_DISMISSED_KEY = 'zustudy_pwa_install_dismissed';

interface PWAInstallStoreState {
  deferredPrompt: BeforeInstallPromptEvent | null;
  isInstalled: boolean;
  isIOS: boolean;
  isMobileViewport: boolean;
  isDismissed: boolean;
}

function detectStandalone(): boolean {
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

function detectIOS(): boolean {
  if (typeof window === 'undefined') return false;
  return /iphone|ipad|ipod/.test(window.navigator.userAgent.toLowerCase());
}

function detectMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  if (typeof window.matchMedia === 'function') {
    return window.matchMedia('(max-width: 767px)').matches;
  }
  return window.innerWidth <= 767;
}

function readSessionDismissed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(PWA_PROMPT_DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

let storeState: PWAInstallStoreState = {
  deferredPrompt: null,
  isInstalled: detectStandalone(),
  isIOS: detectIOS(),
  isMobileViewport: detectMobileViewport(),
  isDismissed: readSessionDismissed(),
};

const listeners = new Set<() => void>();
let globalListenersAttached = false;

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

function updateStore(partial: Partial<PWAInstallStoreState>) {
  storeState = { ...storeState, ...partial };
  notifyListeners();
}

function ensureGlobalListeners() {
  if (globalListenersAttached || typeof window === 'undefined') return;
  globalListenersAttached = true;

  const handleBeforeInstallPrompt = (e: Event) => {
    e.preventDefault();
    updateStore({
      deferredPrompt: e as BeforeInstallPromptEvent,
      isInstalled: detectStandalone(),
    });
  };

  const handleAppInstalled = () => {
    updateStore({
      isInstalled: true,
      deferredPrompt: null,
    });
  };

  const handleViewportChange = () => {
    const nextMobile = detectMobileViewport();
    const nextStandalone = detectStandalone();
    if (
      nextMobile !== storeState.isMobileViewport ||
      nextStandalone !== storeState.isInstalled
    ) {
      updateStore({
        isMobileViewport: nextMobile,
        isInstalled: nextStandalone,
      });
    }
  };

  window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  window.addEventListener('appinstalled', handleAppInstalled);
  window.addEventListener('resize', handleViewportChange, { passive: true });
}

if (typeof window !== 'undefined') {
  ensureGlobalListeners();
}

export function resetPWAInstallStateForTesting() {
  storeState = {
    deferredPrompt: null,
    isInstalled: detectStandalone(),
    isIOS: detectIOS(),
    isMobileViewport: detectMobileViewport(),
    isDismissed: readSessionDismissed(),
  };
  notifyListeners();
}

export function usePWAInstall() {
  const [, forceUpdate] = useState(0);

  useEffect(() => {
    ensureGlobalListeners();
    updateStore({
      isInstalled: detectStandalone(),
      isIOS: detectIOS(),
      isMobileViewport: detectMobileViewport(),
    });

    const onStoreChange = () => {
      forceUpdate((n) => n + 1);
    };
    listeners.add(onStoreChange);
    return () => {
      listeners.delete(onStoreChange);
    };
  }, []);

  const dismiss = () => {
    try {
      window.sessionStorage.setItem(PWA_PROMPT_DISMISSED_KEY, '1');
    } catch {
      // ignore
    }
    updateStore({ isDismissed: true });
  };

  const install = async (): Promise<boolean> => {
    const promptEvent = storeState.deferredPrompt;
    if (!promptEvent) return false;
    try {
      await promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      if (outcome === 'accepted') {
        updateStore({ isInstalled: true, deferredPrompt: null });
        return true;
      } else {
        dismiss();
        return false;
      }
    } catch {
      return false;
    }
  };

  return {
    isInstallable: Boolean(storeState.deferredPrompt) && !storeState.isInstalled,
    isInstalled: storeState.isInstalled,
    isIOS: storeState.isIOS,
    isMobileViewport: storeState.isMobileViewport,
    isDismissed: storeState.isDismissed,
    install,
    dismiss,
  };
}
