import type {
  ComebackModeState,
  ConsistencyPreferences,
  Id,
  MotivationalNotificationItem,
} from '@/types/domain';

export interface ConsistencyRepository {
  getPreferences(userId: Id): Promise<ConsistencyPreferences>;
  savePreferences(
    userId: Id,
    patch: Partial<Omit<ConsistencyPreferences, 'userId' | 'updatedAt'>>,
  ): Promise<ConsistencyPreferences>;
  getComebackState(userId: Id): Promise<ComebackModeState>;
  saveComebackState(
    userId: Id,
    state: ComebackModeState,
  ): Promise<ComebackModeState>;
  getNotifications(userId: Id): Promise<MotivationalNotificationItem[]>;
  saveNotifications(
    userId: Id,
    items: MotivationalNotificationItem[],
  ): Promise<MotivationalNotificationItem[]>;
  resetAll(userId: Id): Promise<void>;
}
