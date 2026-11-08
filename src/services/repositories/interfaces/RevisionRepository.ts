import type {
  MistakeNotebookEntry,
  RevisionPreferences,
  RevisionScheduleEntry,
  SavedQuestionEntry,
} from '@/types/revision';

export interface RevisionRepository {
  getNotebookEntries(): Promise<MistakeNotebookEntry[]>;
  saveNotebookEntries(
    entries: MistakeNotebookEntry[],
  ): Promise<MistakeNotebookEntry[]>;
  getSavedQuestions(): Promise<SavedQuestionEntry[]>;
  saveSavedQuestions(
    saved: SavedQuestionEntry[],
  ): Promise<SavedQuestionEntry[]>;
  getSchedules(): Promise<RevisionScheduleEntry[]>;
  saveSchedules(
    schedules: RevisionScheduleEntry[],
  ): Promise<RevisionScheduleEntry[]>;
  getPreferences(): Promise<RevisionPreferences>;
  savePreferences(
    preferences: RevisionPreferences,
  ): Promise<RevisionPreferences>;
  clearAll(): Promise<void>;
}
