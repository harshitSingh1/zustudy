import { create } from 'zustand';
import { buildScopedStorageKey } from '@/services/storage/versionedStore';
import { registerUserSessionResetHandler } from '@/services/storage/userSessionReset';
type Snapshot = { known: string[]; unread: string[] };
const key = (userId: string) => buildScopedStorageKey('gamification.unread.v1', 'user', userId);
function read(userId: string): Snapshot | null {
  try {
    const value = JSON.parse(localStorage.getItem(key(userId)) ?? 'null');
    if (value && Array.isArray(value.known) && Array.isArray(value.unread)) return {
      known: value.known.filter((x: unknown) => typeof x === 'string'),
      unread: value.unread.filter((x: unknown) => typeof x === 'string'),
    };
  } catch { /* storage unavailable */ }
  return null;
}
function persist(userId: string, value: Snapshot) {
  try { localStorage.setItem(key(userId), JSON.stringify(value)); } catch { /* keep session state */ }
}
export function reconcileUnread(previous: Snapshot | null, current: string[], newlyUnlocked: string[]): Snapshot {
  const known = new Set(previous?.known ?? []);
  const unread = new Set(previous?.unread ?? []);
  const fresh = new Set(newlyUnlocked);
  for (const id of current) {
    if (!known.has(id) && (previous !== null || fresh.has(id))) unread.add(id);
    known.add(id);
  }
  return { known: [...known], unread: [...unread].filter(id => current.includes(id)) };
}
interface State extends Snapshot {
  userId: string | null;
  reconcile: (userId: string, current: string[], newlyUnlocked: string[]) => void;
  markSeen: (userId: string, id: string) => void;
}
export const useUnreadRewardsStore = create<State>((set, get) => ({
  userId: null, known: [], unread: [],
  reconcile(userId, current, newlyUnlocked) {
    const state = get();
    const previous = state.userId === userId ? { known: state.known, unread: state.unread } : read(userId);
    const next = reconcileUnread(previous, current, newlyUnlocked);
    persist(userId, next);
    set({ userId, ...next });
  },
  markSeen(userId, id) {
    const state = get();
    if (state.userId !== userId || !state.unread.includes(id)) return;
    const next = { known: state.known, unread: state.unread.filter(x => x !== id) };
    persist(userId, next);
    set(next);
  },
}));
registerUserSessionResetHandler('unread-rewards', () => useUnreadRewardsStore.setState({ userId: null, known: [], unread: [] }));
