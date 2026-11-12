import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PWAUpdatePrompt } from '@/components/pwa/PWAUpdatePrompt';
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

describe('PWA Update Notification, Service Worker Lifecycle & Localization Tests', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    window.localStorage.clear();
    window.sessionStorage.clear();
    swUpdateManager.resetForTesting();
    useFocusStore.setState({ activeTimer: null });
    await usePreferenceStore.getState().setInterfaceLanguage('en');
  });

  describe('1. Dictionary Verification in All Locales', () => {
    const requiredKeys = [
      'pwa.updateAvailableTitle',
      'pwa.updateAvailableDesc',
      'pwa.updateLater',
      'pwa.updateNow',
      'pwa.updateDeferredFocus',
      'pwa.dismiss',
    ] as const;

    it('contains all required PWA keys in English dictionary', () => {
      requiredKeys.forEach((key) => {
        expect(enPwa[key]).toBeDefined();
        expect(enPwa[key].length).toBeGreaterThan(0);
        expect(enPwa[key]).not.toContain('pwa.');
      });
      expect(enPwa['pwa.updateAvailableTitle']).toBe('A new version is available');
      expect(enPwa['pwa.updateAvailableDesc']).toBe(
        'Update ZUSTUDY to enjoy the latest improvements.',
      );
      expect(enPwa['pwa.updateLater']).toBe('Later');
      expect(enPwa['pwa.updateNow']).toBe('Update now');
    });

    it('contains all required PWA keys in Hindi dictionary', () => {
      requiredKeys.forEach((key) => {
        expect(hiPwa[key]).toBeDefined();
        expect(hiPwa[key].length).toBeGreaterThan(0);
        expect(hiPwa[key]).not.toContain('pwa.');
      });
      expect(hiPwa['pwa.updateAvailableTitle']).toBe('नया संस्करण उपलब्ध है');
      expect(hiPwa['pwa.updateLater']).toBe('बाद में');
      expect(hiPwa['pwa.updateNow']).toBe('अभी अपडेट करें');
    });

    it('contains all required PWA keys in Hinglish dictionary', () => {
      requiredKeys.forEach((key) => {
        expect(hinglishPwa[key]).toBeDefined();
        expect(hinglishPwa[key].length).toBeGreaterThan(0);
        expect(hinglishPwa[key]).not.toContain('pwa.');
      });
      expect(hinglishPwa['pwa.updateAvailableTitle']).toBe('Ek naya version available hai');
      expect(hinglishPwa['pwa.updateLater']).toBe('Baad mein');
      expect(hinglishPwa['pwa.updateNow']).toBe('Update karein');
    });

    it('resolves translations via the translate() function across all three locales', () => {
      expect(translate('en', 'pwa.updateAvailableTitle')).toBe('A new version is available');
      expect(translate('hi', 'pwa.updateAvailableTitle')).toBe('नया संस्करण उपलब्ध है');
      expect(translate('hinglish', 'pwa.updateAvailableTitle')).toBe(
        'Ek naya version available hai',
      );
    });
  });

  describe('2. Component Rendering & Dynamic Locale Switching', () => {
    it('renders the update notification without displaying any raw pwa.* identifiers', () => {
      act(() => {
        swUpdateManager.setNeedRefreshForTesting(true, 'v1.0.1');
      });

      render(<PWAUpdatePrompt />);

      const prompt = screen.getByTestId('pwa-update-prompt');
      expect(prompt).toBeInTheDocument();
      expect(screen.getByText('A new version is available')).toBeInTheDocument();
      expect(
        screen.getByText('Update ZUSTUDY to enjoy the latest improvements.'),
      ).toBeInTheDocument();
      expect(screen.getByText('Later')).toBeInTheDocument();
      expect(screen.getByText('Update now')).toBeInTheDocument();

      expect(prompt.textContent).not.toContain('pwa.updateAvailableTitle');
      expect(prompt.textContent).not.toContain('pwa.updateAvailableDesc');
      expect(prompt.textContent).not.toContain('pwa.updateLater');
      expect(prompt.textContent).not.toContain('pwa.updateNow');
    });

    it('switches text dynamically to Hindi and Hinglish when user preference changes', async () => {
      act(() => {
        swUpdateManager.setNeedRefreshForTesting(true, 'v1.0.1');
      });

      const { rerender } = render(<PWAUpdatePrompt />);
      expect(screen.getByText('A new version is available')).toBeInTheDocument();

      await usePreferenceStore.getState().setInterfaceLanguage('hi');
      rerender(<PWAUpdatePrompt />);

      await waitFor(() => {
        expect(screen.getByText('नया संस्करण उपलब्ध है')).toBeInTheDocument();
        expect(screen.getByText('बाद में')).toBeInTheDocument();
        expect(screen.getByText('अभी अपडेट करें')).toBeInTheDocument();
      });

      await usePreferenceStore.getState().setInterfaceLanguage('hinglish');
      rerender(<PWAUpdatePrompt />);

      await waitFor(() => {
        expect(screen.getByText('Ek naya version available hai')).toBeInTheDocument();
        expect(screen.getByText('Baad mein')).toBeInTheDocument();
        expect(screen.getByText('Update karein')).toBeInTheDocument();
      });
    });
  });

  describe('3. Complete 12-Scenario Service Worker Update Lifecycle', () => {
    it('Case 1: First visit with no waiting worker -> no notification appears', async () => {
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
      expect(swUpdateManager.getSnapshot().needRefresh).toBe(false);
    });

    it('Case 2: Returning visit with the same active worker and no waiting worker -> no notification', async () => {
      const activeWorker = createMockWorker({ version: '1.0.0', state: 'activated' });
      const reg: ServiceWorkerRegistrationLike = {
        waiting: null,
        installing: null,
        active: activeWorker,
      };

      await act(async () => {
        await swUpdateManager.attachRegistration(reg);
      });

      render(<PWAUpdatePrompt />);
      expect(screen.queryByTestId('pwa-update-prompt')).not.toBeInTheDocument();
    });

    it('Case 3: Genuine new worker waiting alongside an active worker -> one notification appears', async () => {
      const activeWorker = createMockWorker({ version: '1.0.0', state: 'activated' });
      const waitingWorker = createMockWorker({ version: '1.1.0', state: 'installed' });
      const reg: ServiceWorkerRegistrationLike = {
        waiting: waitingWorker,
        installing: null,
        active: activeWorker,
      };

      await act(async () => {
        await swUpdateManager.attachRegistration(reg);
      });

      render(<PWAUpdatePrompt />);
      expect(screen.getByTestId('pwa-update-prompt')).toBeInTheDocument();
      expect(swUpdateManager.getSnapshot().pendingVersionId).toBe('sw-ver:1.1.0');
    });

    it('Case 4: Clicking Later -> notification disappears without triggering worker activation', async () => {
      const activeWorker = createMockWorker({ version: '1.0.0', state: 'activated' });
      const waitingWorker = createMockWorker({ version: '1.1.0', state: 'installed' });
      const reg: ServiceWorkerRegistrationLike = {
        waiting: waitingWorker,
        installing: null,
        active: activeWorker,
      };

      await act(async () => {
        await swUpdateManager.attachRegistration(reg);
      });

      render(<PWAUpdatePrompt />);
      fireEvent.click(screen.getByTestId('pwa-update-later'));

      expect(screen.queryByTestId('pwa-update-prompt')).not.toBeInTheDocument();
      expect(waitingWorker.postMessage).not.toHaveBeenCalled();
      expect(swUpdateManager.getSnapshot().status).toBe('dismissed');
      expect(swUpdateManager.getSnapshot().activatedVersionId).toBeNull();
    });

    it('Case 5: Clicking X close -> notification disappears and does not reopen on rerender or re-check', async () => {
      const activeWorker = createMockWorker({ version: '1.0.0', state: 'activated' });
      const waitingWorker = createMockWorker({ version: '1.1.0', state: 'installed' });
      const reg: ServiceWorkerRegistrationLike = {
        waiting: waitingWorker,
        installing: null,
        active: activeWorker,
      };

      await act(async () => {
        await swUpdateManager.attachRegistration(reg);
      });

      const { rerender } = render(<PWAUpdatePrompt />);
      const dismissBtn = screen.getByTestId('pwa-update-dismiss');
      expect(dismissBtn).toHaveAttribute('aria-label', 'Dismiss');
      fireEvent.click(dismissBtn);

      expect(screen.queryByTestId('pwa-update-prompt')).not.toBeInTheDocument();

      // Re-rendering or re-evaluating the same waiting worker must not re-open the notification
      rerender(<PWAUpdatePrompt />);
      await act(async () => {
        await swUpdateManager.checkRegistrationForWaitingUpdate(reg);
      });
      expect(screen.queryByTestId('pwa-update-prompt')).not.toBeInTheDocument();
    });

    it('Cases 6, 7 & 12: Clicking Update now activates waiting worker, reloads once, and never prompts again for that installed version', async () => {
      const reloadSpy = vi.fn();
      swUpdateManager.setReloadHandlerForTesting(reloadSpy);

      const activeWorker = createMockWorker({ version: '1.0.0', state: 'activated' });
      const waitingWorker = createMockWorker({ version: '1.2.0', state: 'installed' });
      const reg: ServiceWorkerRegistrationLike = {
        waiting: waitingWorker,
        installing: null,
        active: activeWorker,
      };

      await act(async () => {
        await swUpdateManager.attachRegistration(reg);
      });

      const { unmount } = render(<PWAUpdatePrompt />);
      expect(screen.getByTestId('pwa-update-prompt')).toBeInTheDocument();

      await act(async () => {
        fireEvent.click(screen.getByTestId('pwa-update-now'));
      });

      // Verify SKIP_WAITING message was sent to the waiting worker
      expect(waitingWorker.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
      // Verify reload was called exactly once (no reload loop)
      expect(reloadSpy).toHaveBeenCalledTimes(1);
      // Even if controllerchange fires again, reload must not be called a second time
      act(() => {
        swUpdateManager.handleControllerChange();
      });
      expect(reloadSpy).toHaveBeenCalledTimes(1);

      // Notification is cleared
      expect(screen.queryByTestId('pwa-update-prompt')).not.toBeInTheDocument();
      unmount();

      // Simulate subsequent visit / reload where the browser checks version 1.2.0 again
      await act(async () => {
        await swUpdateManager.evaluateWaitingWorker(
          createMockWorker({ version: '1.2.0', state: 'installed' }),
          reg,
        );
      });

      render(<PWAUpdatePrompt />);
      // Must NOT show notification for already-activated version 1.2.0
      expect(screen.queryByTestId('pwa-update-prompt')).not.toBeInTheDocument();
    });

    it('Case 8: A later, genuinely newer worker version (v1.3.0) triggers the update notification again', async () => {
      const reloadSpy = vi.fn();
      swUpdateManager.setReloadHandlerForTesting(reloadSpy);

      const activeWorker = createMockWorker({ version: '1.0.0', state: 'activated' });
      const workerV120 = createMockWorker({ version: '1.2.0', state: 'installed' });
      const reg: ServiceWorkerRegistrationLike = {
        waiting: workerV120,
        installing: null,
        active: activeWorker,
      };

      await act(async () => {
        await swUpdateManager.attachRegistration(reg);
        await swUpdateManager.triggerUpdate();
      });
      expect(swUpdateManager.getSnapshot().needRefresh).toBe(false);

      // Now a newer version v1.3.0 arrives
      const workerV130 = createMockWorker({ version: '1.3.0', state: 'installed' });
      const nextReg: ServiceWorkerRegistrationLike = {
        waiting: workerV130,
        installing: null,
        active: workerV120,
      };

      await act(async () => {
        await swUpdateManager.attachRegistration(nextReg);
      });

      render(<PWAUpdatePrompt />);
      expect(screen.getByTestId('pwa-update-prompt')).toBeInTheDocument();
      expect(swUpdateManager.getSnapshot().pendingVersionId).toBe('sw-ver:1.3.0');
    });

    it('Cases 9 & 10: Preserves authentication tokens and local student study records during update activation', async () => {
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
        await swUpdateManager.triggerUpdate();
      });

      expect(window.localStorage.getItem('sb-zustudy-auth-token')).toContain('jwt_123');
      expect(window.localStorage.getItem('zustudy.v1.studySessions')).toContain('s1');
      expect(window.localStorage.getItem('zustudy.v1.subjects')).toContain('Physics');
    });

    it('Case 11: Multiple component mounts share singleton state and do not duplicate registration listeners', async () => {
      const addEventListenerSpy = vi.fn();
      const activeWorker = createMockWorker({ version: '1.0.0', state: 'activated' });
      const waitingWorker = createMockWorker({ version: '1.5.0', state: 'installed' });
      const reg: ServiceWorkerRegistrationLike = {
        waiting: waitingWorker,
        installing: null,
        active: activeWorker,
        addEventListener: addEventListenerSpy,
      };

      await act(async () => {
        await swUpdateManager.attachRegistration(reg);
        await swUpdateManager.attachRegistration(reg);
        await swUpdateManager.attachRegistration(reg);
      });

      // updatefound listener is registered only once on the same registration object
      expect(addEventListenerSpy).toHaveBeenCalledTimes(1);

      const { unmount } = render(<PWAUpdatePrompt />);
      fireEvent.click(screen.getByTestId('pwa-update-later'));
      unmount();

      // Mounting PWAUpdatePrompt again after route change keeps the dismissed state
      render(<PWAUpdatePrompt />);
      expect(screen.queryByTestId('pwa-update-prompt')).not.toBeInTheDocument();
    });

    it('shows deferred focus protection message when update is clicked during an active focus timer session', async () => {
      useFocusStore.setState({
        activeTimer: {
          status: 'running',
        } as never,
      });

      act(() => {
        swUpdateManager.setNeedRefreshForTesting(true, 'v2.1.0');
      });

      render(<PWAUpdatePrompt />);
      fireEvent.click(screen.getByTestId('pwa-update-now'));

      await waitFor(() => {
        expect(screen.getByTestId('pwa-update-blocked-notice')).toBeInTheDocument();
        expect(
          screen.getByText('Update postponed to protect your active focus session.'),
        ).toBeInTheDocument();
      });
    });
  });
});
