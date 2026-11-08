import type { VersionedStore } from '@/services/storage/versionedStore';
import type { RevisionRepository } from '@/services/repositories/interfaces/RevisionRepository';
import {
  DEFAULT_REVISION_INTERVAL_DAYS,
  type MistakeNotebookEntry,
  type RevisionPreferences,
  type RevisionScheduleEntry,
  type SavedQuestionEntry,
} from '@/types/revision';

export function createDefaultRevisionPreferences(): RevisionPreferences {
  return {
    autoCaptureMistakes: true,
    intervalSequenceDays: [...DEFAULT_REVISION_INTERVAL_DAYS],
    dailyRevisionReminderEnabled: true,
    dailyRevisionTargetCount: 10,
    preferredSessionQuestionCount: 10,
    allowUnansweredManualCapture: true,
    estimatedMinutesPerRevisionQuestion: 3,
    updatedAt: new Date().toISOString(),
  };
}

export interface LocalRevisionRepositoryDeps {
  notebookStore: VersionedStore<MistakeNotebookEntry[]>;
  savedStore: VersionedStore<SavedQuestionEntry[]>;
  schedulesStore: VersionedStore<RevisionScheduleEntry[]>;
  preferencesStore: VersionedStore<RevisionPreferences>;
}

export function createLocalRevisionRepository(
  deps: LocalRevisionRepositoryDeps,
): RevisionRepository {
  return {
    async getNotebookEntries(): Promise<MistakeNotebookEntry[]> {
      return deps.notebookStore.read() ?? [];
    },

    async saveNotebookEntries(
      entries: MistakeNotebookEntry[],
    ): Promise<MistakeNotebookEntry[]> {
      deps.notebookStore.write(entries);
      return entries;
    },

    async getSavedQuestions(): Promise<SavedQuestionEntry[]> {
      return deps.savedStore.read() ?? [];
    },

    async saveSavedQuestions(
      saved: SavedQuestionEntry[],
    ): Promise<SavedQuestionEntry[]> {
      deps.savedStore.write(saved);
      return saved;
    },

    async getSchedules(): Promise<RevisionScheduleEntry[]> {
      return deps.schedulesStore.read() ?? [];
    },

    async saveSchedules(
      schedules: RevisionScheduleEntry[],
    ): Promise<RevisionScheduleEntry[]> {
      deps.schedulesStore.write(schedules);
      return schedules;
    },

    async getPreferences(): Promise<RevisionPreferences> {
      const existing = deps.preferencesStore.read();
      if (existing) {
        return existing;
      }
      const fallback = createDefaultRevisionPreferences();
      deps.preferencesStore.write(fallback);
      return fallback;
    },

    async savePreferences(
      preferences: RevisionPreferences,
    ): Promise<RevisionPreferences> {
      deps.preferencesStore.write(preferences);
      return preferences;
    },

    async clearAll(): Promise<void> {
      deps.notebookStore.clear();
      deps.savedStore.clear();
      deps.schedulesStore.clear();
      deps.preferencesStore.clear();
    },
  };
}
