import { create } from 'zustand';

export type EngagementContextSource =
  | 'subject_engagement'
  | 'practice'
  | 'revision'
  | null;

export interface ActiveEngagementContext {
  route: string;
  sourceType: EngagementContextSource;
  /** Canonical student SubjectRecord.id if already known */
  subjectId: string | null;
  /** Taxonomy subject ID hint when canonical student subjectId isn't directly provided */
  taxonomySubjectId: string | null;
  topicId: string | null;
  questionId: string | null;
  isLoading: boolean;
  isPostSubmitSummary: boolean;
  updatedAt: number;
}

interface EngagementContextStoreState {
  context: ActiveEngagementContext;
  setEngagementContext: (patch: Partial<ActiveEngagementContext>) => void;
  clearEngagementContext: (expectedRoutePrefix?: string) => void;
}

const DEFAULT_CONTEXT: ActiveEngagementContext = {
  route: '',
  sourceType: null,
  subjectId: null,
  taxonomySubjectId: null,
  topicId: null,
  questionId: null,
  isLoading: false,
  isPostSubmitSummary: false,
  updatedAt: 0,
};

export const useEngagementContextStore = create<EngagementContextStoreState>(
  (set, get) => ({
    context: DEFAULT_CONTEXT,

    setEngagementContext: (patch) => {
      const prev = get().context;
      const next: ActiveEngagementContext = {
        ...prev,
        ...patch,
        updatedAt: Date.now(),
      };
      if (
        prev.route === next.route &&
        prev.sourceType === next.sourceType &&
        prev.subjectId === next.subjectId &&
        prev.taxonomySubjectId === next.taxonomySubjectId &&
        prev.topicId === next.topicId &&
        prev.questionId === next.questionId &&
        prev.isLoading === next.isLoading &&
        prev.isPostSubmitSummary === next.isPostSubmitSummary
      ) {
        return;
      }
      set({ context: next });
    },

    clearEngagementContext: (expectedRoutePrefix) => {
      const currentRoute = get().context.route;
      if (
        expectedRoutePrefix &&
        currentRoute &&
        !currentRoute.startsWith(expectedRoutePrefix)
      ) {
        return;
      }
      set({
        context: {
          ...DEFAULT_CONTEXT,
          updatedAt: Date.now(),
        },
      });
    },
  }),
);
