import { DEMO_USER_ID } from '@/lib/constants/app';
import type {
  GoalRepository,
  SaveGoalInput,
} from '@/services/repositories/interfaces/GoalRepository';
import type { VersionedStore } from '@/services/storage/versionedStore';
import type {
  GoalHistoryAction,
  GoalRecord,
  GoalStatus,
} from '@/types/domain';

function belongsToTargetUser(recordUserId: string, requestedUserId: string): boolean {
  if (recordUserId === requestedUserId) return true;
  if (requestedUserId === DEMO_USER_ID && !recordUserId.startsWith('usr-student-')) {
    return true;
  }
  return false;
}

function createGoalId(prefix = 'goal'): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createLocalGoalRepository(
  goalsStore: VersionedStore<GoalRecord[]>,
): GoalRepository {
  return {
    async getGoals(userId) {
      const all = goalsStore.read() ?? [];
      return all.filter((g) => belongsToTargetUser(g.userId, userId));
    },

    async saveGoal(userId, input: SaveGoalInput) {
      const now = new Date().toISOString();
      const all = goalsStore.read() ?? [];
      const userGoals = all.filter((g) => belongsToTargetUser(g.userId, userId));
      const otherGoals = all.filter((g) => !belongsToTargetUser(g.userId, userId));

      const safeTarget = Math.max(1, Math.round(input.targetValue || 1));

      if (input.id) {
        const existingIndex = userGoals.findIndex((g) => g.id === input.id);
        if (existingIndex >= 0) {
          const existing = userGoals[existingIndex];
          const targetChanged = existing.targetValue !== safeTarget;
          const statusChanged =
            input.status !== undefined && input.status !== existing.status;

          let action: GoalHistoryAction = 'updated';
          if (statusChanged && input.status) {
            if (input.status === 'paused') action = 'paused';
            else if (input.status === 'active') action = 'resumed';
            else if (input.status === 'archived') action = 'archived';
            else if (input.status === 'completed') action = 'completed';
          }

          const historyEntry = {
            id: createGoalId('hist'),
            timestamp: now,
            action,
            previousTargetValue: targetChanged
              ? existing.targetValue
              : undefined,
            newTargetValue: safeTarget,
            note: input.changeNote,
          };

          const updated: GoalRecord = {
            ...existing,
            type: input.type,
            title: input.title.trim() || existing.title,
            description: input.description,
            frequency: input.frequency,
            targetValue: safeTarget,
            subjectId: input.subjectId,
            subjectName: input.subjectName,
            subjectColorKey: input.subjectColorKey,
            timerOnly: input.timerOnly,
            status: input.status ?? existing.status,
            startDate: input.startDate || existing.startDate,
            endDate: input.endDate,
            isPrimaryOnboardingGoal:
              input.isPrimaryOnboardingGoal ?? existing.isPrimaryOnboardingGoal,
            history: [...(existing.history ?? []), historyEntry],
            updatedAt: now,
          };

          const nextUserGoals = [...userGoals];
          nextUserGoals[existingIndex] = updated;
          goalsStore.write([...otherGoals, ...nextUserGoals]);
          return updated;
        }
      }

      const id = input.id || createGoalId('goal');
      const created: GoalRecord = {
        id,
        userId,
        type: input.type,
        title: input.title.trim() || 'Study Goal',
        description: input.description,
        frequency: input.frequency,
        targetValue: safeTarget,
        subjectId: input.subjectId,
        subjectName: input.subjectName,
        subjectColorKey: input.subjectColorKey,
        timerOnly: input.timerOnly,
        status: input.status ?? 'active',
        startDate: input.startDate || now.slice(0, 10),
        endDate: input.endDate,
        isPrimaryOnboardingGoal: input.isPrimaryOnboardingGoal,
        history: [
          {
            id: createGoalId('hist'),
            timestamp: now,
            action: 'created',
            newTargetValue: safeTarget,
            note: input.changeNote,
          },
        ],
        source: 'user',
        createdAt: now,
        updatedAt: now,
      };

      goalsStore.write([...otherGoals, ...userGoals, created]);
      return created;
    },

    async updateGoalStatus(
      userId,
      goalId,
      status: GoalStatus,
      note?: string,
    ) {
      const now = new Date().toISOString();
      const all = goalsStore.read() ?? [];
      const idx = all.findIndex((g) => belongsToTargetUser(g.userId, userId) && g.id === goalId);
      if (idx < 0) return null;

      const existing = all[idx];
      let action: GoalHistoryAction = 'updated';
      if (status === 'paused') action = 'paused';
      else if (status === 'active') action = 'resumed';
      else if (status === 'archived') action = 'archived';
      else if (status === 'completed') action = 'completed';

      const updated: GoalRecord = {
        ...existing,
        status,
        history: [
          ...(existing.history ?? []),
          {
            id: createGoalId('hist'),
            timestamp: now,
            action,
            previousTargetValue: existing.targetValue,
            newTargetValue: existing.targetValue,
            note,
          },
        ],
        updatedAt: now,
      };

      const next = [...all];
      next[idx] = updated;
      goalsStore.write(next);
      return updated;
    },

    async deleteGoal(userId, goalId) {
      const all = goalsStore.read() ?? [];
      const next = all.filter(
        (g) => !(belongsToTargetUser(g.userId, userId) && g.id === goalId),
      );
      goalsStore.write(next);
    },

    async replaceAllGoals(userId, goals) {
      const all = goalsStore.read() ?? [];
      const others = all.filter((g) => !belongsToTargetUser(g.userId, userId));
      goalsStore.write([...others, ...goals]);
      return goals;
    },
  };
}
