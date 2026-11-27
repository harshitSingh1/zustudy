import { useServiceWorkerUpdate } from '@/hooks/useServiceWorkerUpdate';

/**
 * Headless service worker auto-update activator.
 * Updates are applied automatically without prompting the user.
 */
export function PWAUpdatePrompt() {
  useServiceWorkerUpdate();
  return null;
}
