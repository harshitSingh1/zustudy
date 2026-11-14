import { create } from 'zustand';
import { DEMO_USER_ID } from '@/lib/constants/app';
import { subjectRepository } from '@/services/repositories';
import { subjectRecordToStudentSubject } from '@/services/repositories/local/localSubjectRepository';
import { resolveAuthoritativeStudyTargets } from '@/services/student/canonicalStudentService';
import { syncEngine } from '@/services/sync/syncEngine';
import { useConsistencyStore } from '@/store/useConsistencyStore';
import { useDashboardStore } from '@/store/useDashboardStore';
import { useGamificationStore } from '@/store/useGamificationStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import type {
  SubjectCategoryKey,
  SubjectDeletionImpact,
  SubjectMigrationResult,
  SubjectPriority,
  SubjectRecord,
  SubjectUpsertInput,
  SubjectWithMetrics,
  TopicRecord,
  TopicStatus,
  TopicUpsertInput,
} from '@/types/domain';

export type SubjectStoreStatus = 'idle' | 'loading' | 'ready' | 'error';
export type SubjectSortField = 'name' | 'priority' | 'progress' | 'updatedAt';
export type SubjectViewMode = 'grid' | 'list';
export type SubjectStatusFilter = 'all' | 'active' | 'inactive';

const PRIORITY_WEIGHT: Record<SubjectPriority, number> = {
  high: 3,
  medium: 2,
  low: 1,
};

export function filterAndSortSubjects(
  items: SubjectWithMetrics[],
  filters: {
    searchQuery: string;
    categoryFilter: SubjectCategoryKey | 'all';
    priorityFilter: SubjectPriority | 'all';
    statusFilter: SubjectStatusFilter;
    sortBy: SubjectSortField;
  },
): SubjectWithMetrics[] {
  const query = filters.searchQuery.trim().toLowerCase();

  const filtered = items.filter(({ subject }) => {
    if (filters.categoryFilter !== 'all') {
      if (filters.categoryFilter === 'custom') {
        if (subject.category !== 'custom' && subject.category !== 'personal') {
          return false;
        }
      } else if (subject.category !== filters.categoryFilter) {
        return false;
      }
    }

    if (filters.priorityFilter !== 'all' && subject.priority !== filters.priorityFilter) {
      return false;
    }

    if (filters.statusFilter === 'active' && !subject.isActive) {
      return false;
    }
    if (filters.statusFilter === 'inactive' && subject.isActive) {
      return false;
    }

    if (query.length > 0) {
      const matchesName = subject.name.toLowerCase().includes(query);
      const matchesDesc = (subject.description ?? '').toLowerCase().includes(query);
      const matchesExamTag = subject.examIds.some((tag) =>
        tag.toLowerCase().includes(query),
      );
      if (!matchesName && !matchesDesc && !matchesExamTag) {
        return false;
      }
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (filters.sortBy) {
      case 'name':
        return a.subject.name.localeCompare(b.subject.name);
      case 'priority': {
        const diff = PRIORITY_WEIGHT[b.subject.priority] - PRIORITY_WEIGHT[a.subject.priority];
        return diff !== 0 ? diff : a.subject.name.localeCompare(b.subject.name);
      }
      case 'progress': {
        const diff = b.storyProgressPercentage - a.storyProgressPercentage;
        return diff !== 0 ? diff : a.subject.name.localeCompare(a.subject.name);
      }
      case 'updatedAt':
      default:
        return b.subject.updatedAt.localeCompare(a.subject.updatedAt);
    }
  });
}

interface SubjectStoreState {
  status: SubjectStoreStatus;
  subjectsWithMetrics: SubjectWithMetrics[];
  searchQuery: string;
  categoryFilter: SubjectCategoryKey | 'all';
  priorityFilter: SubjectPriority | 'all';
  statusFilter: SubjectStatusFilter;
  sortBy: SubjectSortField;
  viewMode: SubjectViewMode;
  error: string | null;

  loadSubjects: (referenceDate?: Date) => Promise<void>;
  saveSubject: (input: SubjectUpsertInput, referenceDate?: Date) => Promise<SubjectRecord>;
  activateCuratedSubject: (optionIdOrKey: string, referenceDate?: Date) => Promise<SubjectRecord>;
  deleteSubject: (subjectId: string, referenceDate?: Date) => Promise<void>;
  getSubjectDeletionImpact: (subjectId: string) => Promise<SubjectDeletionImpact>;
  migrateLegacySubjects: (
    options?: { ensureAllCoreSubjects?: boolean },
    referenceDate?: Date,
  ) => Promise<SubjectMigrationResult>;
  saveTopic: (input: TopicUpsertInput, referenceDate?: Date) => Promise<TopicRecord>;
  deleteTopic: (topicId: string, referenceDate?: Date) => Promise<void>;
  reorderTopics: (
    subjectId: string,
    orderedTopicIds: string[],
    referenceDate?: Date,
  ) => Promise<TopicRecord[]>;
  updateTopicStatus: (
    topicId: string,
    status: TopicStatus,
    referenceDate?: Date,
  ) => Promise<TopicRecord | null>;

  setSearchQuery: (query: string) => void;
  setCategoryFilter: (category: SubjectCategoryKey | 'all') => void;
  setPriorityFilter: (priority: SubjectPriority | 'all') => void;
  setStatusFilter: (status: SubjectStatusFilter) => void;
  setSortBy: (sortBy: SubjectSortField) => void;
  setViewMode: (viewMode: SubjectViewMode) => void;
  clearFilters: () => void;
  resetStoreForTests: () => void;
}

async function syncOnboardingAndDashboardInMemory(
  subjectsWithMetrics: SubjectWithMetrics[],
  referenceDate?: Date,
) {
  const onboardingState = useOnboardingStore.getState();
  const mappedSubjects = subjectsWithMetrics.map((m) =>
    subjectRecordToStudentSubject(m.subject),
  );

  // Keep onboarding store in-memory state aligned with subject repository
  useOnboardingStore.setState((prev) => ({
    profile: {
      ...prev.profile,
      subjects: mappedSubjects,
    },
    savedCompletedProfile: prev.savedCompletedProfile
      ? {
          ...prev.savedCompletedProfile,
          subjects: mappedSubjects,
        }
      : null,
  }));

  if (onboardingState.status !== 'idle' && useDashboardStore.getState().status !== 'idle') {
    await useDashboardStore.getState().loadDashboard(referenceDate);
  }
  if (useConsistencyStore.getState().status !== 'idle') {
    await useConsistencyStore.getState().refreshConsistencyModule(true);
  }
}

export const useSubjectStore = create<SubjectStoreState>()((set) => ({
  status: 'idle',
  subjectsWithMetrics: [],
  searchQuery: '',
  categoryFilter: 'all',
  priorityFilter: 'all',
  statusFilter: 'all',
  sortBy: 'priority',
  viewMode: 'grid',
  error: null,

  async loadSubjects(referenceDate = new Date()) {
    set({ status: 'loading', error: null });
    try {
      const onboardingState = useOnboardingStore.getState();
      if (onboardingState.status === 'idle') {
        await onboardingState.load();
      }

      const currentSubjects = await subjectRepository.getSubjects(DEMO_USER_ID);
      const profileSubjects = useOnboardingStore.getState().profile.subjects;

      if (currentSubjects.length === 0 && profileSubjects.length > 0) {
        const profile = useOnboardingStore.getState().profile;
        const dailyTarget = resolveAuthoritativeStudyTargets({
          profile,
        }).dailyTargetMinutes;
        const defaultTarget = Math.max(
          30,
          Math.round(dailyTarget / Math.max(1, profileSubjects.length)),
        );
        const syncedSubjects = await subjectRepository.syncFromOnboardingSubjects(
          DEMO_USER_ID,
          profileSubjects,
          defaultTarget,
        );
        for (const subj of syncedSubjects) {
          try {
            await syncEngine.trackMutation(
              'subject',
              subj.id,
              'CREATE',
              subj as unknown as Record<string, unknown>,
            );
          } catch {
            // Non-fatal offline sync queue enqueue
          }
        }
      }

      const subjectsWithMetrics = await subjectRepository.getSubjectsWithMetrics(
        DEMO_USER_ID,
        referenceDate,
      );
      set({ subjectsWithMetrics, status: 'ready', error: null });
    } catch {
      set({ status: 'error', error: 'errors.storage' });
    }
  },

  async saveSubject(input, referenceDate = new Date()) {
    const isUpdate = Boolean(input.id);
    const saved = await subjectRepository.saveSubject(input, DEMO_USER_ID);
    try {
      await syncEngine.trackMutation(
        'subject',
        saved.id,
        isUpdate ? 'UPDATE' : 'CREATE',
        saved as unknown as Record<string, unknown>,
      );
    } catch {
      // Non-fatal local sync outbox tracking
    }
    const subjectsWithMetrics = await subjectRepository.getSubjectsWithMetrics(
      DEMO_USER_ID,
      referenceDate,
    );
    set({ subjectsWithMetrics, status: 'ready', error: null });
    await syncOnboardingAndDashboardInMemory(subjectsWithMetrics, referenceDate);
    return saved;
  },

  async activateCuratedSubject(optionIdOrKey, referenceDate = new Date()) {
    const examIds = useOnboardingStore
      .getState()
      .profile.examinations.map((e) => e.id);
    const saved = await subjectRepository.activateCuratedSubject(
      optionIdOrKey,
      DEMO_USER_ID,
      examIds,
    );
    try {
      await syncEngine.trackMutation(
        'subject',
        saved.id,
        'CREATE',
        saved as unknown as Record<string, unknown>,
      );
    } catch {
      // Non-fatal local sync outbox tracking
    }
    const subjectsWithMetrics = await subjectRepository.getSubjectsWithMetrics(
      DEMO_USER_ID,
      referenceDate,
    );
    set({ subjectsWithMetrics, status: 'ready', error: null });
    await syncOnboardingAndDashboardInMemory(subjectsWithMetrics, referenceDate);
    return saved;
  },

  async deleteSubject(subjectId, referenceDate = new Date()) {
    await subjectRepository.deleteSubject(subjectId, DEMO_USER_ID);
    try {
      await syncEngine.trackMutation('subject', subjectId, 'DELETE', null);
    } catch {
      // Non-fatal local sync outbox tracking
    }
    const subjectsWithMetrics = await subjectRepository.getSubjectsWithMetrics(
      DEMO_USER_ID,
      referenceDate,
    );
    set({ subjectsWithMetrics, status: 'ready', error: null });
    await syncOnboardingAndDashboardInMemory(subjectsWithMetrics, referenceDate);
  },

  async getSubjectDeletionImpact(subjectId) {
    return subjectRepository.getSubjectDeletionImpact(subjectId, DEMO_USER_ID);
  },

  async migrateLegacySubjects(
    options = { ensureAllCoreSubjects: true },
    referenceDate = new Date(),
  ) {
    const result = await subjectRepository.migrateLegacySubjects(
      DEMO_USER_ID,
      options,
    );
    const subjectsWithMetrics = await subjectRepository.getSubjectsWithMetrics(
      DEMO_USER_ID,
      referenceDate,
    );
    set({ subjectsWithMetrics, status: 'ready', error: null });
    await syncOnboardingAndDashboardInMemory(subjectsWithMetrics, referenceDate);
    return result;
  },

  async saveTopic(input, referenceDate = new Date()) {
    const saved = await subjectRepository.saveTopic(input, DEMO_USER_ID);
    const subjectsWithMetrics = await subjectRepository.getSubjectsWithMetrics(
      DEMO_USER_ID,
      referenceDate,
    );
    set({ subjectsWithMetrics, status: 'ready', error: null });
    if (useConsistencyStore.getState().status !== 'idle') {
      await useConsistencyStore.getState().refreshConsistencyModule(true);
    }
    void useGamificationStore.getState().hydrateAndSync({ emitNotifications: true });
    return saved;
  },

  async deleteTopic(topicId, referenceDate = new Date()) {
    await subjectRepository.deleteTopic(topicId);
    const subjectsWithMetrics = await subjectRepository.getSubjectsWithMetrics(
      DEMO_USER_ID,
      referenceDate,
    );
    set({ subjectsWithMetrics, status: 'ready', error: null });
    if (useConsistencyStore.getState().status !== 'idle') {
      await useConsistencyStore.getState().refreshConsistencyModule(true);
    }
  },

  async reorderTopics(subjectId, orderedTopicIds, referenceDate = new Date()) {
    const reordered = await subjectRepository.reorderTopics(subjectId, orderedTopicIds);
    const subjectsWithMetrics = await subjectRepository.getSubjectsWithMetrics(
      DEMO_USER_ID,
      referenceDate,
    );
    set({ subjectsWithMetrics, status: 'ready', error: null });
    return reordered;
  },

  async updateTopicStatus(topicId, status, referenceDate = new Date()) {
    const updated = await subjectRepository.updateTopicStatus(topicId, status);
    const subjectsWithMetrics = await subjectRepository.getSubjectsWithMetrics(
      DEMO_USER_ID,
      referenceDate,
    );
    set({ subjectsWithMetrics, status: 'ready', error: null });
    if (useConsistencyStore.getState().status !== 'idle') {
      await useConsistencyStore.getState().refreshConsistencyModule(true);
    }
    void useGamificationStore.getState().hydrateAndSync({ emitNotifications: true });
    return updated;
  },

  setSearchQuery(searchQuery) {
    set({ searchQuery });
  },

  setCategoryFilter(categoryFilter) {
    set({ categoryFilter });
  },

  setPriorityFilter(priorityFilter) {
    set({ priorityFilter });
  },

  setStatusFilter(statusFilter) {
    set({ statusFilter });
  },

  setSortBy(sortBy) {
    set({ sortBy });
  },

  setViewMode(viewMode) {
    set({ viewMode });
  },

  clearFilters() {
    set({
      searchQuery: '',
      categoryFilter: 'all',
      priorityFilter: 'all',
      statusFilter: 'all',
    });
  },

  resetStoreForTests() {
    set({
      status: 'idle',
      subjectsWithMetrics: [],
      searchQuery: '',
      categoryFilter: 'all',
      priorityFilter: 'all',
      statusFilter: 'all',
      sortBy: 'priority',
      viewMode: 'grid',
      error: null,
    });
  },
}));
