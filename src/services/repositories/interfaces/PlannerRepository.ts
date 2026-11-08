import type {
  MissedSessionCandidate,
  PlannerPreferences,
  ProposedSchedulePlan,
  RecoverySessionProposal,
  ScheduleOptimizationResult,
  StudentOnboardingProfile,
  TimetableSessionBlock,
} from '@/types/domain';

export interface PlannerRepository {
  getPreferences(
    userId?: string,
    profile?: StudentOnboardingProfile,
  ): Promise<PlannerPreferences>;

  savePreferences(
    updates: Partial<PlannerPreferences>,
    userId?: string,
    profile?: StudentOnboardingProfile,
  ): Promise<PlannerPreferences>;

  toggleSubjectInclusion(
    subjectId: string,
    included: boolean,
    userId?: string,
    profile?: StudentOnboardingProfile,
  ): Promise<PlannerPreferences>;

  applyProposedPlan(
    plan: ProposedSchedulePlan,
    todayKey: string,
    userId?: string,
  ): Promise<TimetableSessionBlock[]>;

  applyOptimizationResult(
    result: ScheduleOptimizationResult,
    userId?: string,
  ): Promise<TimetableSessionBlock[]>;

  applyRecoveryProposals(
    proposals: RecoverySessionProposal[],
    userId?: string,
  ): Promise<TimetableSessionBlock[]>;

  dismissMissedSession(
    candidate: MissedSessionCandidate,
    userId?: string,
  ): Promise<TimetableSessionBlock[]>;

  skipMissedSessionIntentionally(
    candidate: MissedSessionCandidate,
    userId?: string,
  ): Promise<TimetableSessionBlock[]>;
}
