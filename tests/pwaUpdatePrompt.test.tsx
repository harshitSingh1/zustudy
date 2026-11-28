import { render, screen, fireEvent, act } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PWAUpdatePrompt } from '@/components/pwa/PWAUpdatePrompt';
import { PWAInstallButton } from '@/components/pwa/PWAInstallButton';
import {
  MobileInstallPopup,
  MOBILE_INSTALL_POPUP_AUTO_HIDE_MS,
} from '@/components/pwa/MobileInstallPopup';
import { resetPWAInstallStateForTesting } from '@/hooks/usePWAInstall';
import {
  swUpdateManager,
  type ServiceWorkerLike,
  type ServiceWorkerRegistrationLike,
} from '@/services/pwa/swUpdateManager';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import { useFocusStore } from '@/store/useFocusStore';
import { translate } from '@/i18n';
import { enPwa } from '@/i18n/locales/en/pwa';
import { hiPwa } from '@/i18n/locales/hi/pwa';
import { hinglishPwa } from '@/i18n/locales/hinglish/pwa';

function mockMatchMedia(matchesMap: Record<string, boolean>) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: vi.fn((query: string) => ({
      matches: Boolean(matchesMap[query]),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

function createMockWorker(options?: {
  scriptURL?: string;
  state?: ServiceWorkerState;
  version?: string;
  autoActivateOnSkipWaiting?: boolean;
}): ServiceWorkerLike & { emitStateChange: (nextState: ServiceWorkerState) => void } {
  const listeners = new Map<string, Set<EventListener>>();
  const worker: ServiceWorkerLike & { emitStateChange: (nextState: ServiceWorkerState) => void } = {
    scriptURL: options?.scriptURL ?? '/sw.js',
    state: options?.state ?? 'installed',
    version: options?.version,
    postMessage: vi.fn((msg: unknown) => {
      if (
        options?.autoActivateOnSkipWaiting !== false &&
        typeof msg === 'object' &&
        msg !== null &&
        (msg as { type?: string }).type === 'SKIP_WAITING'
      ) {
        worker.emitStateChange('activated');
      }
    }),
    addEventListener: vi.fn((type: string, listener: EventListener) => {
      if (!listeners.has(type)) {
        listeners.set(type, new Set());
      }
      listeners.get(type)!.add(listener);
    }),
    removeEventListener: vi.fn((type: string, listener: EventListener) => {
      listeners.get(type)?.delete(listener);
    }),
    emitStateChange: (nextState: ServiceWorkerState) => {
      worker.state = nextState;
      const set = listeners.get('statechange');
      if (set) {
        for (const fn of set) {
          fn(new Event('statechange'));
        }
      }
    },
  };
  return worker;
}

describe('PWA Auto-Update Lifecycle, Mobile Install Icon & First-Time Popup Tests', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    vi.useRealTimers();
    window.localStorage.clear();
    window.sessionStorage.clear();
    mockMatchMedia({
      '(display-mode: standalone)': false,
      '(max-width: 767px)': false,
    });
    swUpdateManager.resetForTesting();
    resetPWAInstallStateForTesting();
    useFocusStore.setState({ activeTimer: null });
    await usePreferenceStore.getState().setInterfaceLanguage('en');
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('1. Dictionary Verification in All Locales', () => {
    const requiredKeys = [
      'pwa.updateAvailableTitle',
      'pwa.updateAvailableDesc',
      'pwa.updateLater',
      'pwa.updateNow',
      'pwa.updateDeferredFocus',
      'pwa.dismiss',
      'pwa.mobilePopupTitle',
      'pwa.mobilePopupDesc',
      'pwa.installCta',
      'pwa.installMobileTitle',
    ] as const;

    it('contains all required PWA keys in English, Hindi, and Hinglish dictionaries', () => {
      for (const dict of [enPwa, hiPwa, hinglishPwa]) {
        requiredKeys.forEach((key) => {
          expect(dict[key]).toBeDefined();
          expect(dict[key].length).toBeGreaterThan(0);
          expect(dict[key]).not.toContain('pwa.');
        });
      }

      expect(translate('en', 'pwa.mobilePopupTitle')).toBe('Install ZUSTUDY App');
      expect(translate('hi', 'pwa.mobilePopupTitle')).toBe('ZUSTUDY ऐप इंस्टॉल करें');
      expect(translate('hinglish', 'pwa.mobilePopupTitle')).toBe('ZUSTUDY App install karein');
    });
  });

  describe('2. Silent Automatic Service Worker Updates (No User Prompt)', () => {
    it('never renders a manual update prompt UI', () => {
      act(() => {
        swUpdateManager.setNeedRefreshForTesting(true, 'v1.0.1');
      });

      render(<PWAUpdatePrompt />);
      expect(screen.queryByTestId('pwa-update-prompt')).not.toBeInTheDocument();
      expect(swUpdateManager.getSnapshot().needRefresh).toBe(false);
    });

    it('First visit with no active worker does not reload or prompt', async () => {
      const reloadSpy = vi.fn();
      swUpdateManager.setReloadHandlerForTesting(reloadSpy);

      const reg: ServiceWorkerRegistrationLike = {
        waiting: null,
        installing: createMockWorker({ version: '1.0.0', state: 'installing' }),
        active: null,
      };

      await act(async () => {
        await swUpdateManager.attachRegistration(reg);
      });

      render(<PWAUpdatePrompt />);
      expect(screen.queryByTestId('pwa-update-prompt')).not.toBeInTheDocument();
      expect(reloadSpy).not.toHaveBeenCalled();
    });

    it('Automatically activates a genuinely new waiting worker, reloads once, and never loops', async () => {
      const reloadSpy = vi.fn();
      swUpdateManager.setReloadHandlerForTesting(reloadSpy);

      const activeWorker = createMockWorker({ version: '1.0.0', state: 'activated' });
      const waitingWorker = createMockWorker({ version: '1.2.0', state: 'installed' });
      const reg: ServiceWorkerRegistrationLike = {
        waiting: waitingWorker,
        installing: null,
        active: activeWorker,
      };

      render(<PWAUpdatePrompt />);

      await act(async () => {
        await swUpdateManager.attachRegistration(reg);
      });

      // Never prompts user
      expect(screen.queryByTestId('pwa-update-prompt')).not.toBeInTheDocument();
      // Automatically sent SKIP_WAITING and reloaded exactly once
      expect(waitingWorker.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
      expect(reloadSpy).toHaveBeenCalledTimes(1);

      // Duplicate controllerchange does not reload again
      act(() => {
        swUpdateManager.handleControllerChange();
      });
      expect(reloadSpy).toHaveBeenCalledTimes(1);

      // Re-evaluating the exact same already-activated version does not reload again
      await act(async () => {
        await swUpdateManager.evaluateWaitingWorker(
          createMockWorker({ version: '1.2.0', state: 'installed' }),
          reg,
        );
      });
      expect(reloadSpy).toHaveBeenCalledTimes(1);
    });

    it('Preserves authentication tokens and local student study records during auto-update', async () => {
      swUpdateManager.setReloadHandlerForTesting(vi.fn());

      window.localStorage.setItem('sb-zustudy-auth-token', JSON.stringify({ access_token: 'jwt_123' }));
      window.localStorage.setItem('zustudy.v1.studySessions', JSON.stringify([{ id: 's1', minutes: 50 }]));
      window.localStorage.setItem('zustudy.v1.subjects', JSON.stringify([{ id: 'sub1', name: 'Physics' }]));

      const activeWorker = createMockWorker({ version: '1.0.0', state: 'activated' });
      const waitingWorker = createMockWorker({ version: '2.0.0', state: 'installed' });

      await act(async () => {
        await swUpdateManager.attachRegistration({
          waiting: waitingWorker,
          installing: null,
          active: activeWorker,
        });
      });

      expect(window.localStorage.getItem('sb-zustudy-auth-token')).toContain('jwt_123');
      expect(window.localStorage.getItem('zustudy.v1.studySessions')).toContain('s1');
      expect(window.localStorage.getItem('zustudy.v1.subjects')).toContain('Physics');
    });

    it('Silently defers auto-update during an active running focus timer and activates once stopped', async () => {
      const reloadSpy = vi.fn();
      swUpdateManager.setReloadHandlerForTesting(reloadSpy);

      useFocusStore.setState({
        activeTimer: {
          status: 'running',
        } as never,
      });

      const activeWorker = createMockWorker({ version: '1.0.0', state: 'activated' });
      const waitingWorker = createMockWorker({ version: '2.1.0', state: 'installed' });

      await act(async () => {
        await swUpdateManager.attachRegistration({
          waiting: waitingWorker,
          installing: null,
          active: activeWorker,
        });
      });

      // Protected active focus session: no reload and no prompt
      expect(reloadSpy).not.toHaveBeenCalled();
      expect(waitingWorker.postMessage).not.toHaveBeenCalled();

      // Once focus timer stops, deferred update activates automatically
      await act(async () => {
        useFocusStore.setState({ activeTimer: null });
        await Promise.resolve();
      });

      expect(waitingWorker.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
      expect(reloadSpy).toHaveBeenCalledTimes(1);
    });

    it('Does not duplicate registration updatefound listeners on repeated attach calls', async () => {
      swUpdateManager.setReloadHandlerForTesting(vi.fn());
      const addEventListenerSpy = vi.fn();
      const reg: ServiceWorkerRegistrationLike = {
        waiting: null,
        installing: null,
        active: createMockWorker({ version: '1.0.0', state: 'activated' }),
        addEventListener: addEventListenerSpy,
      };

      await act(async () => {
        await swUpdateManager.attachRegistration(reg);
        await swUpdateManager.attachRegistration(reg);
        await swUpdateManager.attachRegistration(reg);
      });

      expect(addEventListenerSpy).toHaveBeenCalledTimes(1);
    });
  });

  describe('3. Mobile Navbar Install App Icon', () => {
    it('renders compact install icon on mobile devices when alwaysShowOnMobile is enabled and portals guide modal to document.body', () => {
      mockMatchMedia({
        '(display-mode: standalone)': false,
        '(max-width: 767px)': true,
      });
      resetPWAInstallStateForTesting();

      const { container } = render(
        <header>
          <PWAInstallButton variant="compact" alwaysShowOnMobile />
        </header>,
      );

      const installBtn = screen.getByTestId('pwa-install-button');
      expect(installBtn).toBeInTheDocument();

      fireEvent.click(installBtn);
      const modal = screen.getByTestId('pwa-install-guide-modal');
      expect(modal).toBeInTheDocument();
      // Portaled to document.body so sticky header transforms cannot clip it
      expect(modal.parentElement).toBe(document.body);
      expect(container.contains(modal)).toBe(false);
    });

    it('hides install icon when already running in standalone installed mode', () => {
      mockMatchMedia({
        '(display-mode: standalone)': true,
        '(max-width: 767px)': true,
      });
      resetPWAInstallStateForTesting();

      render(<PWAInstallButton variant="compact" alwaysShowOnMobile />);
      expect(screen.queryByTestId('pwa-install-button')).not.toBeInTheDocument();
    });
  });

  describe('4. Mobile Install Popup (4s Auto-Dismiss + Shown Whenever App Not Installed)', () => {
    it('shows on mobile when app is not installed and auto-removes after 4 seconds', () => {
      vi.useFakeTimers();
      expect(MOBILE_INSTALL_POPUP_AUTO_HIDE_MS).toBe(4000);
      mockMatchMedia({
        '(display-mode: standalone)': false,
        '(max-width: 767px)': true,
      });
      resetPWAInstallStateForTesting();

      render(<MobileInstallPopup />);

      expect(screen.getByTestId('mobile-install-popup')).toBeInTheDocument();

      act(() => {
        vi.advanceTimersByTime(MOBILE_INSTALL_POPUP_AUTO_HIDE_MS - 100);
      });
      expect(screen.getByTestId('mobile-install-popup')).toBeInTheDocument();

      act(() => {
        vi.advanceTimersByTime(150);
      });
      expect(screen.queryByTestId('mobile-install-popup')).not.toBeInTheDocument();
    });

    it('closes immediately when the cross (X) button is clicked', () => {
      mockMatchMedia({
        '(display-mode: standalone)': false,
        '(max-width: 767px)': true,
      });
      resetPWAInstallStateForTesting();

      render(<MobileInstallPopup />);
      expect(screen.getByTestId('mobile-install-popup')).toBeInTheDocument();

      fireEvent.click(screen.getByTestId('mobile-install-popup-close'));
      expect(screen.queryByTestId('mobile-install-popup')).not.toBeInTheDocument();
    });

    it('appears again when reopening the website on mobile while the app is still not installed', () => {
      mockMatchMedia({
        '(display-mode: standalone)': false,
        '(max-width: 767px)': true,
      });
      resetPWAInstallStateForTesting();

      const { unmount } = render(<MobileInstallPopup />);
      expect(screen.getByTestId('mobile-install-popup')).toBeInTheDocument();
      fireEvent.click(screen.getByTestId('mobile-install-popup-close'));
      expect(screen.queryByTestId('mobile-install-popup')).not.toBeInTheDocument();
      unmount();

      // Reopening the website on mobile still shows the popup if app is not installed
      render(<MobileInstallPopup />);
      expect(screen.getByTestId('mobile-install-popup')).toBeInTheDocument();
    });

    it('does not show on desktop screens or when already installed', () => {
      mockMatchMedia({
        '(display-mode: standalone)': false,
        '(max-width: 767px)': false,
      });
      resetPWAInstallStateForTesting();

      const { unmount } = render(<MobileInstallPopup />);
      expect(screen.queryByTestId('mobile-install-popup')).not.toBeInTheDocument();
      unmount();

      mockMatchMedia({
        '(display-mode: standalone)': true,
        '(max-width: 767px)': true,
      });
      resetPWAInstallStateForTesting();

      render(<MobileInstallPopup />);
      expect(screen.queryByTestId('mobile-install-popup')).not.toBeInTheDocument();
    });
  });

  describe('5. Installed PWA App — Bottom Update Available Popup', () => {
    it('shows the bottom Update Available popup for installed app users and updates on click', async () => {
      mockMatchMedia({
        '(display-mode: standalone)': true,
        '(max-width: 767px)': true,
      });
      resetPWAInstallStateForTesting();

      const reloadSpy = vi.fn();
      swUpdateManager.setReloadHandlerForTesting(reloadSpy);

      const activeWorker = createMockWorker({ version: '1.0.0', state: 'activated' });
      const waitingWorker = createMockWorker({ version: '2.5.0', state: 'installed' });

      render(<PWAUpdatePrompt />);

      await act(async () => {
        await swUpdateManager.attachRegistration({
          waiting: waitingWorker,
          installing: null,
          active: activeWorker,
        });
      });

      // Installed app does NOT force-reload silently; it shows the bottom update popup
      expect(reloadSpy).not.toHaveBeenCalled();
      expect(screen.getByTestId('pwa-update-prompt')).toBeInTheDocument();
      const updateBtn = screen.getByTestId('pwa-update-now-btn');
      expect(updateBtn).toBeInTheDocument();

      await act(async () => {
        fireEvent.click(updateBtn);
      });

      expect(waitingWorker.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
      expect(reloadSpy).toHaveBeenCalledTimes(1);
      expect(screen.queryByTestId('pwa-update-prompt')).not.toBeInTheDocument();
    });

    it('dismisses the bottom update popup for the current version without reloading', async () => {
      mockMatchMedia({
        '(display-mode: standalone)': true,
        '(max-width: 767px)': true,
      });
      resetPWAInstallStateForTesting();

      const reloadSpy = vi.fn();
      swUpdateManager.setReloadHandlerForTesting(reloadSpy);

      const activeWorker = createMockWorker({ version: '1.0.0', state: 'activated' });
      const waitingWorker = createMockWorker({ version: '2.6.0', state: 'installed' });

      render(<PWAUpdatePrompt />);

      await act(async () => {
        await swUpdateManager.attachRegistration({
          waiting: waitingWorker,
          installing: null,
          active: activeWorker,
        });
      });

      expect(screen.getByTestId('pwa-update-prompt')).toBeInTheDocument();

      fireEvent.click(screen.getByTestId('pwa-update-dismiss-btn'));
      expect(screen.queryByTestId('pwa-update-prompt')).not.toBeInTheDocument();
      expect(reloadSpy).not.toHaveBeenCalled();
    });
  });
});
