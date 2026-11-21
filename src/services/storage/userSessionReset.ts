import { DEMO_USER_ID } from '@/lib/constants/app';
import { setActiveStorageUserNamespace } from '@/services/storage/versionedStore';

export type UserSessionResetHandler = (nextUserId: string | null) => void;

const syncResetHandlers = new Map<string, UserSessionResetHandler>();

/**
 * Registers a synchronous in-memory reset handler for a store or repository
 * without creating circular static module imports.
 */
export function registerUserSessionResetHandler(
  id: string,
  handler: UserSessionResetHandler,
): () => void {
  syncResetHandlers.set(id, handler);
  return () => {
    syncResetHandlers.delete(id);
  };
}

/**
 * Switches the active localStorage namespace and synchronously resets every
 * registered in-memory user store/repository so zero previous-account state
 * can render or bleed across login/logout/account-switch transitions.
 */
export function applyUserStorageNamespaceAndSyncReset(
  nextUserId: string | null,
): void {
  setActiveStorageUserNamespace(nextUserId);

  for (const handler of syncResetHandlers.values()) {
    try {
      handler(nextUserId);
    } catch {
      // Never allow one store reset failure to block isolating other stores
    }
  }
}

/**
 * Resets all student-scoped Zustand stores and in-memory repositories back to
 * a clean initial state for the incoming user identity.
 */
export async function resetAllStudentStoresForIdentityTransition(
  nextUserId: string | null,
): Promise<void> {
  applyUserStorageNamespaceAndSyncReset(nextUserId);
  const effectiveUserId = nextUserId ?? DEMO_USER_ID;

  const [
    onboardingMod,
    gamificationMod,
    subjectMod,
    timetableMod,
    focusMod,
    dashboardMod,
    progressMod,
    consistencyMod,
    plannerMod,
    practiceMod,
    revisionMod,
    leagueMod,
    iqArenaMod,
    dailyStoryMod,
    notificationMod,
    tourMod,
    membershipMod,
    commerceMod,
    communityMod,
    syncMod,
    adminMod,
    onboardingCatalogMod,
    rewardEngineMod,
    levelEngineMod,
    leagueRatingMod,
  ] = await Promise.all([
    import('@/store/useOnboardingStore'),
    import('@/store/useGamificationStore'),
    import('@/store/useSubjectStore'),
    import('@/store/useTimetableStore'),
    import('@/store/useFocusStore'),
    import('@/store/useDashboardStore'),
    import('@/store/useProgressStore'),
    import('@/store/useConsistencyStore'),
    import('@/store/usePlannerStore'),
    import('@/store/usePracticeStore'),
    import('@/store/useRevisionStore'),
    import('@/store/useLeagueStore'),
    import('@/store/useIqArenaStore'),
    import('@/store/useDailyStoryStore'),
    import('@/store/useNotificationStore'),
    import('@/store/useTourStore'),
    import('@/store/useMembershipStore'),
    import('@/store/useCommerceStore'),
    import('@/features/community/stores/useCommunityStore'),
    import('@/store/useSyncStore'),
    import('@/store/useAdminStore'),
    import('@/features/onboarding/constants/onboardingCatalog'),
    import('@/services/gamification/rewardEngine'),
    import('@/services/gamification/levelEngine'),
    import('@/services/league/leagueRatingEngine'),
  ]);

  // 1. Onboarding profile
  onboardingMod.useOnboardingStore.setState({
    status: 'idle',
    currentStepIndex: 0,
    completedSteps: [],
    profile: onboardingCatalogMod.createDefaultOnboardingProfile(effectiveUserId),
    savedCompletedProfile: null,
    isEditingCompleted: false,
    lastSavedAt: null,
    error: null,
  });

  // 2. Gamification (XP, level, achievements, rewards, avatar)
  const freshGamProfile = rewardEngineMod.createDefaultPersonalizationProfile('Student');
  freshGamProfile.userId = effectiveUserId;
  gamificationMod.useGamificationStore.setState({
    status: 'idle',
    ledger: [],
    unlockedAchievements: [],
    evaluatedAchievements: [],
    unlockedRewards: [],
    evaluatedRewards: [],
    levelSnapshot: levelEngineMod.computeLevelProgressionSnapshot(0),
    profile: freshGamProfile,
    pendingLevelUpCelebration: null,
    analyticsSummary: null,
    error: null,
  });

  // 3. Subjects & Topics
  subjectMod.useSubjectStore.setState({
    status: 'idle',
    subjectsWithMetrics: [],
    error: null,
  });

  // 4. Timetable
  timetableMod.useTimetableStore.setState({
    status: 'idle',
    masterBlocks: [],
    error: null,
  });

  // 5. Focus sessions & active timer
  focusMod.useFocusStore.setState({
    status: 'idle',
    activeTimer: null,
    sessions: [],
    filteredSessions: [],
    historySummary: null,
    lastCompletedSession: null,
  });

  // 6. Dashboard
  dashboardMod.useDashboardStore.setState({
    status: 'idle',
    snapshot: null,
    error: null,
  });

  // 7. Progress analytics
  progressMod.useProgressStore.setState({
    status: 'idle',
    rawSessions: [],
    rawActivityRecords: [],
    rawMasterBlocks: [],
    rawSubjects: [],
    rawTopics: [],
    rawProfile: null,
    rawGoals: [],
    snapshot: null,
  });

  // 8. Consistency, goals, missions, streaks
  consistencyMod.useConsistencyStore.setState({
    status: 'idle',
    goals: [],
    evaluatedGoals: [],
    dailyMissions: [],
    weeklyMissions: [],
    allMissions: [],
    streakSummary: null,
    comebackState: null,
    calendarDays: [],
  });

  // 9. Planner
  plannerMod.usePlannerStore.setState({
    status: 'idle',
    proposedPlan: null,
    optimizationResult: null,
    recoveryProposalsPreview: null,
    error: null,
  });

  // 10. Practice attempts
  practiceMod.usePracticeStore.setState({
    isHydrated: false,
    isLoading: false,
    attempts: [],
    activeAttempt: null,
    error: null,
  });

  // 11. Revision & mistake notebook
  revisionMod.useRevisionStore.setState({
    isHydrated: false,
    isLoading: false,
    notebookEntries: [],
    savedQuestions: [],
    schedules: [],
    error: null,
  });

  // 12. League & 1v1 Knockout
  leagueMod.useLeagueStore.setState({
    isHydrated: false,
    isLoading: false,
    isRefreshingLeaderboard: false,
    error: null,
    syncError: null,
    profile: {
      userId: effectiveUserId,
      studentId: '',
      rating: leagueRatingMod.INITIAL_LEAGUE_RATING,
      tier: leagueRatingMod.INITIAL_LEAGUE_TIER,
      wins: 0,
      losses: 0,
      draws: 0,
      createdAt: new Date(0).toISOString(),
      updatedAt: new Date(0).toISOString(),
    },
    leaderboardProfiles: [],
    tierProgress: leagueRatingMod.getLeagueTierProgress(
      leagueRatingMod.INITIAL_LEAGUE_RATING,
    ),
    recentMatches: [],
    matchLifecycleState: 'idle',
    isStartingMatchmaking: false,
    isSubmittingAnswer: false,
    isProcessingResult: false,
    activeQueueEntry: null,
    activeMatch: null,
    completedMatchForResult: null,
    participations: [],
    activeLeagueParticipation: null,
    activeLeagueSeason: null,
  });

  // 13. IQ Arena
  iqArenaMod.useIqArenaStore.setState({
    status: 'idle',
    activeActivity: 'hub',
    personalBests: [],
  });

  // 14. Daily Subject Stories
  dailyStoryMod.useDailyStoryStore.setState({
    storiesBySubjectKey: {},
    questionsByStoryId: {},
    hasBankBySubjectKey: {},
    loadingBySubjectKey: {},
    submittingBySubjectKey: {},
    addedToRevisionBySubjectKey: {},
    errorBySubjectKey: {},
  });

  // 15. Notifications
  notificationMod.useNotificationStore.setState({
    notifications: [],
    reminders: [],
    dailyDigests: [],
    weeklyDigests: [],
    activeDailyDigest: null,
    isDailyDigestModalOpen: false,
    isLoading: false,
  });

  // 16. Tour state
  tourMod.resetTourRuntimeGuardsForUserChange();
  tourMod.useTourStore.setState({
    isOverlayOpen: false,
    isTourOverlayOpen: false,
    isManualReplay: false,
    isTourHydrated: false,
    hydratedForUserId: null,
    tourStarted: false,
    tourCompleted: false,
    tourSkipped: false,
    firstRunPromptDismissed: false,
    completedStepIds: [],
    currentStepIndex: 0,
    activeTourKey: 'platform_overview',
    tourProgressMap: {},
    scheduleWorkflow: {
      active: false,
      startedAt: null,
      previewGenerated: false,
      scheduleSavedToTimetable: false,
      savedBlockCount: 0,
      celebrationDismissed: false,
    },
  });

  // 17. Membership & Commerce
  membershipMod.useMembershipStore.getState().resetMembershipToGuest();

  commerceMod.useCommerceStore.setState({
    isHydrated: false,
    isLoading: false,
    activeUserId: effectiveUserId,
    coinLedger: [],
    orders: [],
    payments: [],
    membershipPeriods: [],
  });

  // 18. Community & Study Rooms
  communityMod.useCommunityStore.setState({
    currentUserId: effectiveUserId,
    myProfile: null,
    discoverableProfiles: [],
    friends: [],
    incomingFriendRequests: [],
    outgoingFriendRequests: [],
    blockedUsers: [],
    myCircles: [],
    discoverableCircles: [],
    circleInvitations: [],
    rooms: [],
    discoverRooms: [],
    myCreatedRooms: [],
    myJoinedRooms: [],
    publicCreatedCount: 0,
    privateCreatedCount: 0,
    roomInvitationsReceived: [],
    roomInvitationsSent: [],
    myReports: [],
    errorMessage: null,
  });

  // 19. Sync status indicator
  syncMod.useSyncStore.setState({
    pendingCount: 0,
    failedCount: 0,
    lastError: null,
    connectionStatus: nextUserId ? 'syncing' : 'local_only',
  });

  // 20. Admin authorization & cached admin views (CRITICAL: prevents privilege bleed on account switch)
  adminMod.useAdminStore.getState().resetAdminAuth();
}
