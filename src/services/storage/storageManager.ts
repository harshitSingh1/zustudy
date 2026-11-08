import { STORAGE_PREFIX } from '@/lib/constants/app';

export interface StorageUsageSummary {
  localStorageBytes: number;
  localStorageFormatted: string;
  cacheStorageBytes: number | null;
  cacheStorageFormatted: string;
  quotaBytes: number | null;
  quotaFormatted: string;
  percentUsed: number | null;
  isAvailable: boolean;
  isQuotaConstrained: boolean;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function isStorageAvailable(): boolean {
  try {
    const testKey = `${STORAGE_PREFIX}__storage_test__`;
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

export function getLocalStorageUsage(): number {
  let totalBytes = 0;
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith(STORAGE_PREFIX)) {
        const value = window.localStorage.getItem(key);
        totalBytes += (key.length + (value?.length || 0)) * 2; // UTF-16 ~2 bytes per char
      }
    }
  } catch {
    // ignore
  }
  return totalBytes;
}

export async function getStorageUsageSummary(): Promise<StorageUsageSummary> {
  const localStorageBytes = getLocalStorageUsage();
  let cacheStorageBytes: number | null = null;
  let quotaBytes: number | null = null;
  let percentUsed: number | null = null;

  if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.estimate) {
    try {
      const estimate = await navigator.storage.estimate();
      if (estimate.usage !== undefined) {
        cacheStorageBytes = estimate.usage;
      }
      if (estimate.quota !== undefined) {
        quotaBytes = estimate.quota;
        if (estimate.usage !== undefined && estimate.quota > 0) {
          percentUsed = Math.round((estimate.usage / estimate.quota) * 100);
        }
      }
    } catch {
      // ignore
    }
  }

  const isAvailable = isStorageAvailable();
  const isQuotaConstrained = (percentUsed !== null && percentUsed > 85) || !isAvailable;

  return {
    localStorageBytes,
    localStorageFormatted: formatBytes(localStorageBytes),
    cacheStorageBytes,
    cacheStorageFormatted: cacheStorageBytes !== null ? formatBytes(cacheStorageBytes) : 'N/A',
    quotaBytes,
    quotaFormatted: quotaBytes !== null ? formatBytes(quotaBytes) : 'N/A',
    percentUsed,
    isAvailable,
    isQuotaConstrained,
  };
}

/**
 * Safely clears Service Worker runtime caches.
 * CRITICAL RULE: NEVER touches window.localStorage or student records!
 */
export async function clearAppCache(): Promise<boolean> {
  if (typeof window === 'undefined' || !('caches' in window)) {
    return false;
  }
  try {
    const cacheNames = await window.caches.keys();
    await Promise.all(cacheNames.map((name) => window.caches.delete(name)));
    return true;
  } catch {
    return false;
  }
}
