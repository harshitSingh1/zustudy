import { generateId } from '@/lib/utils/id';
import type { ActiveFocusTimerRecord } from '@/types/domain';

const FOCUS_CHANNEL_NAME = 'zustudy.v1.focus.channel';
const FOCUS_ACTIVE_STORAGE_KEY = 'zustudy.v1.focus.active';

const currentTabId = `tab-${generateId()}`;

export function getFocusTabId(): string {
  return currentTabId;
}

export type FocusTabSyncEvent =
  | {
      type: 'TIMER_UPDATED';
      senderTabId: string;
      record: ActiveFocusTimerRecord | null;
    }
  | {
      type: 'SESSION_SAVED';
      senderTabId: string;
      sessionId: string;
    };

type FocusTabSyncListener = (event: FocusTabSyncEvent) => void;

class FocusTabCoordinator {
  private channel: BroadcastChannel | null = null;
  private listeners = new Set<FocusTabSyncListener>();
  private initialized = false;

  private ensureInitialized() {
    if (this.initialized || typeof window === 'undefined') {
      return;
    }
    this.initialized = true;

    if (typeof BroadcastChannel !== 'undefined') {
      try {
        this.channel = new BroadcastChannel(FOCUS_CHANNEL_NAME);
        this.channel.onmessage = (event: MessageEvent<FocusTabSyncEvent>) => {
          const data = event.data;
          if (!data || data.senderTabId === currentTabId) return;
          this.listeners.forEach((listener) => listener(data));
        };
      } catch {
        this.channel = null;
      }
    }

    window.addEventListener('storage', (event: StorageEvent) => {
      if (event.key === FOCUS_ACTIVE_STORAGE_KEY) {
        try {
          const parsed = event.newValue ? JSON.parse(event.newValue) : null;
          const record: ActiveFocusTimerRecord | null = parsed?.data ?? null;
          if (record && record.ownerTabId === currentTabId) {
            return;
          }
          this.listeners.forEach((listener) =>
            listener({
              type: 'TIMER_UPDATED',
              senderTabId: record?.ownerTabId ?? 'external-tab',
              record,
            }),
          );
        } catch {
          // Ignore malformed external storage events
        }
      }
    });
  }

  subscribe(listener: FocusTabSyncListener): () => void {
    this.ensureInitialized();
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  broadcastTimerUpdate(record: ActiveFocusTimerRecord | null): void {
    this.ensureInitialized();
    if (!this.channel) return;
    try {
      const payload: FocusTabSyncEvent = {
        type: 'TIMER_UPDATED',
        senderTabId: currentTabId,
        record,
      };
      this.channel.postMessage(payload);
    } catch {
      // Ignore BroadcastChannel errors
    }
  }

  broadcastSessionSaved(sessionId: string): void {
    this.ensureInitialized();
    if (!this.channel) return;
    try {
      const payload: FocusTabSyncEvent = {
        type: 'SESSION_SAVED',
        senderTabId: currentTabId,
        sessionId,
      };
      this.channel.postMessage(payload);
    } catch {
      // Ignore BroadcastChannel errors
    }
  }
}

export const focusTabCoordinator = new FocusTabCoordinator();
