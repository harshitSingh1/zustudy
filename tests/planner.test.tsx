import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { DEMO_USER_ID } from '@/lib/constants/app';
import { createDefaultOnboardingProfile } from '@/features/onboarding/constants/onboardingCatalog';
import {
  dashboardRepository,
  onboardingRepository,
  plannerRepository,
  preferenceRepository,
  subjectRepository,
  timetableRepository,
} from '@/services/repositories';
import {
  calculateDailyAvailability,
  calculateRangeAvailability,
} from '@/services/planner/availabilityCalculator';
import {
  computeMissedSessionRecoveryOverview,
  generateBulkRecoveryPreview,
  proposeRecoveryForCandidate,
} from '@/services/planner/missedSessionRecovery';
import { generateStudyPlan } from '@/services/planner/scheduleGenerator';
import { analyzeAndOptimizeSchedule } from '@/services/planner/scheduleOptimizer';
import { scoreSubjectsForPlanning } from '@/services/planner/subjectPriorityScorer';
import { buildDefaultPlannerPreferences } from '@/services/repositories/local/localPlannerRepository';
import {
  addDaysToDateKey,
  expandBlocksForDateRange,
  formatLocalDateKey,
  timeToMinutes,
} from '@/services/timetable/recurrenceEngine';
import { useDashboardStore } from '@/store/useDashboardStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { usePlannerStore } from '@/store/usePlannerStore';
import { usePreferenceStore } from '@/store/usePreferenceStore';
import { useSubjectStore } from '@/store/useSubjectStore';
import { useTimetableStore } from '@/store/useTimetableStore';
import type {
  PlanningRequest,
  ProposedStudySession,
  StudentOnboardingProfile,
  TimetableSessionBlock,
} from '@/types/domain';
import { renderRoute } from './renderRoute';

describe('Prompt 11: Intelligent Study Planner & Automated Schedule Optimization', () => {
  let baseProfile: StudentOnboardingProfile;
  const todayKey = formatLocalDateKey(new Date());

  beforeEach(async () => {
    window.localStorage.clear();

    const defaultProfile = createDefaultOnboardingProfile(DEMO_USER_ID);
    baseProfile = {
      ...defaultProfile,
      fullName: 'Riya Verma',
      displayName: 'Riya',
      onboardingCompleted: true,
      onboardingCompletedAt: '2026-04-01T08:00:00.000Z',
      examinations: [
        {
          id: 'jee_main',
          examKey: 'jee_main',
          name: 'JEE Main',
          category: 'other',
          targetYear: 2027,
          expectedMonth: 1,
          preparationStage: 'foundation',
          isCustom: false,
        },
        {
          id: 'bitsat',
          examKey: 'bitsat',
          name: 'BITSAT',
          category: 'other',
          targetYear: 2027,
          expectedMonth: 5,
          preparationStage: 'beginner',
          isCustom: false,
        },
      ],
      availability: {
        ...defaultProfile.availability,
        wakeUpTime: '06:00',
        sleepTime: '22:00',
        preferredPeriods: ['morning', 'evening'],
        dailyAvailableMinutes: 240,
        availableDays: [1, 2, 3, 4, 5, 6, 7],
        fixedCommitments: [
          {
            id: 'comm-coaching',
            title: 'Coaching Classes',
            category: 'coaching',
            startTime: '10:00',
            endTime: '13:00',
            days: [1, 2, 3, 4, 5, 6, 7],
            crossesMidnight: false,
          },
        ],
      },
      preferences: {
        ...defaultProfile.preferences,
        sessionDurationMinutes: 60,
        breakDurationMinutes: 15,
      },
      goals: {
        ...defaultProfile.goals,
        dailyStudyMinutes: 240,
        weeklyStudyMinutes: 1440,
      },
      subjects: [
        {
          id: 'subj-physics',
          subjectKey: 'physics',
          name: 'Physics',
          category: 'competitive',
          iconKey: 'atom',
          colorKey: 'sky',
          priority: 'high',
          difficulty: 'hard',
          dailyTargetMinutes: 120,
          isActive: true,
          examIds: ['jee_main'],
          isCustom: false,
        },
        {
          id: 'subj-maths',
          subjectKey: 'mathematics',
          name: 'Mathematics',
          category: 'competitive',
          iconKey: 'calculator',
          colorKey: 'violet',
          priority: 'medium',
          difficulty: 'medium',
          dailyTargetMinutes: 90,
          isActive: true,
          examIds: ['bitsat'],
          isCustom: false,
        },
        {
          id: 'subj-english',
          subjectKey: 'english',
          name: 'English Proficiency',
          category: 'competitive',
          iconKey: 'book-open',
          colorKey: 'mint',
          priority: 'low',
          difficulty: 'easy',
          dailyTargetMinutes: 45,
          isActive: true,
          examIds: [],
          isCustom: false,
        },
      ],
    };

    await onboardingRepository.saveProfile(baseProfile);
    await subjectRepository.syncFromOnboardingSubjects(
      DEMO_USER_ID,
      baseProfile.subjects,
    );
    await dashboardRepository.saveTimetableBlocks(DEMO_USER_ID, []);

    // Add topics to Physics and Mathematics
    await subjectRepository.saveTopic({
      subjectId: 'subj-physics',
      name: 'Rotational Mechanics',
      status: 'needs_revision',
      priority: 'high',
      difficulty: 'hard',
      estimatedMinutes: 60,
    });
    await subjectRepository.saveTopic({
      subjectId: 'subj-physics',
      name: 'Electrostatics',
      status: 'in_progress',
      priority: 'high',
      difficulty: 'medium',
      estimatedMinutes: 60,
    });
    await subjectRepository.saveTopic({
      subjectId: 'subj-physics',
      name: 'Kinematics Completed',
      status: 'completed',
      priority: 'medium',
      difficulty: 'easy',
      estimatedMinutes: 45,
    });
    await subjectRepository.saveTopic({
      subjectId: 'subj-maths',
      name: 'Differential Calculus',
      status: 'not_started',
      priority: 'high',
      difficulty: 'medium',
      estimatedMinutes: 60,
    });

    await useOnboardingStore.getState().load();
    await useSubjectStore.getState().loadSubjects();
    await useTimetableStore.getState().loadTimetable();
    await usePlannerStore.getState().loadPlanner();
    await useDashboardStore.getState().loadDashboard();
  });

  describe('1. Availability Calculation Engine', () => {
    it('subtracts fixed commitments, protected sessions, and respects unavailable days and overnight windows', () => {
      const protectedSession: TimetableSessionBlock = {
        id: 'manual-1',
        userId: DEMO_USER_ID,
        subjectId: 'subj-physics',
        subjectName: 'Physics',
        title: 'Manual Lab Review',
        sessionType: 'study',
        iconKey: 'atom',
        colorKey: 'sky',
        date: todayKey,
        startTime: '07:00',
        endTime: '08:00',
        plannedMinutes: 60,
        status: 'planned',
        source: 'user',
        generationSource: 'manual',
        createdAt: `${todayKey}T06:00:00.000Z`,
        updatedAt: `${todayKey}T06:00:00.000Z`,
      };

      const occurrences = expandBlocksForDateRange(
        [protectedSession],
        todayKey,
        todayKey,
      );

      const daily = calculateDailyAvailability(
        todayKey,
        baseProfile,
        occurrences,
        {
          todayKey,
          minimumGapMinutes: 10,
          replaceExistingGenerated: true,
          protectManualSessions: true,
        },
      );

      expect(daily.isAvailableDay).toBe(true);
      expect(daily.protectedSessionMinutes).toBe(60);

      // Ensure no free slot overlaps 10:00-13:00 (coaching) or 07:00-08:00 (manual session)
      for (const slot of daily.freeSlots) {
        const overlapsCoaching =
          slot.startMinutes < 13 * 60 && slot.endMinutes > 10 * 60;
        const overlapsManual =
          slot.startMinutes < 8 * 60 && slot.endMinutes > 7 * 60;
        expect(overlapsCoaching).toBe(false);
        expect(overlapsManual).toBe(false);
      }

      // Preferred slots should be identified in morning (07:00-12:00) and evening (17:00-21:00)
      const preferredSlots = daily.freeSlots.filter((s) => s.isPreferredPeriod);
      expect(preferredSlots.length).toBeGreaterThan(0);

      // Unavailable day returns 0 free slots
      const noDaysProfile: StudentOnboardingProfile = {
        ...baseProfile,
        availability: {
          ...baseProfile.availability,
          availableDays: [1], // Only Monday
        },
      };
      // Pick a date that is not Monday or test with non-matching isoDay
      const twoDays = calculateRangeAvailability(
        todayKey,
        addDaysToDateKey(todayKey, 1),
        noDaysProfile,
        [],
      );
      const unavailableDay = twoDays.find((d) => !d.isAvailableDay);
      expect(unavailableDay).toBeDefined();
      expect(unavailableDay?.freeSlots).toHaveLength(0);

      // Overnight wake/sleep schedule (e.g. wake 08:00, sleep 01:00)
      const overnightProfile: StudentOnboardingProfile = {
        ...baseProfile,
        availability: {
          ...baseProfile.availability,
          wakeUpTime: '08:00',
          sleepTime: '01:00',
          fixedCommitments: [],
        },
      };
      const overnightRange = calculateRangeAvailability(
        todayKey,
        todayKey,
        overnightProfile,
        [],
      );
      expect(overnightRange[0].freeStudyMinutes).toBeGreaterThan(900);
    });
  });

  describe('2. Deterministic Subject Priority Scoring', () => {
    it('ranks primary-exam high-priority subjects with revision & incomplete topics above secondary/low-priority subjects', () => {
      const subjectsWithMetrics = useSubjectStore.getState().subjectsWithMetrics;

      const scores = scoreSubjectsForPlanning(
        subjectsWithMetrics,
        baseProfile,
        [],
        7,
        todayKey,
      );

      expect(scores).toHaveLength(3);
      // Physics (Primary exam + High priority + Hard + Needs Revision topic + 120m daily target) -> rank 1
      expect(scores[0].subjectId).toBe('subj-physics');
      // Mathematics (Secondary exam + Medium priority + 90m target) -> rank 2
      expect(scores[1].subjectId).toBe('subj-maths');
      // English (No exam + Low priority + Easy + 45m target) -> rank 3
      expect(scores[2].subjectId).toBe('subj-english');

      expect(scores[0].totalScore).toBeGreaterThan(scores[1].totalScore);
      expect(scores[1].totalScore).toBeGreaterThan(scores[2].totalScore);
      expect(scores[0].reasons.length).toBeGreaterThan(0);
    });
  });

  describe('3. Schedule Generation, Topic Allocation & Preview Workflow', () => {
    it('generates conflict-free sessions with breaks, allocates incomplete/revision topics (never completed ones), and preserves manual sessions on save', async () => {
      const manualBlock: TimetableSessionBlock = {
        id: 'manual-keep-1',
        userId: DEMO_USER_ID,
        subjectId: 'subj-maths',
        subjectName: 'Mathematics',
        title: 'Manual Doubt Clearing',
        sessionType: 'practice',
        iconKey: 'calculator',
        colorKey: 'violet',
        date: todayKey,
        startTime: '08:00',
        endTime: '09:00',
        plannedMinutes: 60,
        status: 'planned',
        source: 'user',
        generationSource: 'manual',
        createdAt: `${todayKey}T06:00:00.000Z`,
        updatedAt: `${todayKey}T06:00:00.000Z`,
      };
      const completedBlock: TimetableSessionBlock = {
        id: 'completed-keep-1',
        userId: DEMO_USER_ID,
        subjectId: 'subj-english',
        subjectName: 'English Proficiency',
        title: 'Completed Reading Session',
        sessionType: 'study',
        iconKey: 'book-open',
        colorKey: 'mint',
        date: todayKey,
        startTime: '06:15',
        endTime: '07:00',
        plannedMinutes: 45,
        status: 'completed',
        source: 'user',
        generationSource: 'generated',
        createdAt: `${todayKey}T06:00:00.000Z`,
        updatedAt: `${todayKey}T07:00:00.000Z`,
      };

      await dashboardRepository.saveTimetableBlocks(DEMO_USER_ID, [
        manualBlock,
        completedBlock,
      ]);
      await useTimetableStore.getState().loadTimetable();

      const subjectsWithMetrics = useSubjectStore.getState().subjectsWithMetrics;
      const masterBlocks = useTimetableStore.getState().masterBlocks;

      const request: PlanningRequest = {
        horizonPreset: 'custom',
        startDate: todayKey,
        endDate: addDaysToDateKey(todayKey, 2),
        includedSubjectIds: ['subj-physics', 'subj-maths', 'subj-english'],
        includeRevisionSessions: true,
        includeNeedsRevisionTopics: true,
        dailyStudyTargetMinutes: 180,
        preferredSessionDurationMinutes: 45,
        breakDurationMinutes: 15,
        minimumGapMinutes: 10,
        maxConsecutiveStudyMinutes: 90,
        preferredPeriods: ['morning', 'evening'],
        maxSubjectsPerDay: 3,
        revisionFrequency: 'balanced',
        replaceExistingGenerated: true,
        protectManualSessions: true,
      };

      const plan = generateStudyPlan({
        request,
        profile: baseProfile,
        subjectsWithMetrics,
        masterBlocks,
      });

      expect(plan.proposedSessions.length).toBeGreaterThan(0);
      expect(plan.keptExistingOccurrences.length).toBeGreaterThanOrEqual(2);

      // Verify no completed topic ("Kinematics Completed") was ever scheduled
      const scheduledTopics = plan.proposedSessions.map(
        (s: ProposedStudySession) => s.topicTitle,
      );
      expect(scheduledTopics).not.toContain('Kinematics Completed');
      expect(scheduledTopics).toContain('Rotational Mechanics');

      // Verify balanced distribution (not 100% Physics)
      const distinctSubjects = new Set(
        plan.proposedSessions.map((s: ProposedStudySession) => s.subjectId),
      );
      expect(distinctSubjects.size).toBeGreaterThan(1);

      // Verify no overlapping proposed sessions on the same day
      const byDate = new Map<string, ProposedStudySession[]>();
      for (const s of plan.proposedSessions) {
        const list = byDate.get(s.date) ?? [];
        list.push(s);
        byDate.set(s.date, list);
      }
      for (const [, daySessions] of byDate.entries()) {
        const sorted = [...daySessions].sort(
          (a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime),
        );
        for (let i = 1; i < sorted.length; i += 1) {
          expect(timeToMinutes(sorted[i].startTime)).toBeGreaterThanOrEqual(
            timeToMinutes(sorted[i - 1].endTime),
          );
        }
      }

      // Verify every session has an explanation
      expect(
        plan.proposedSessions.every(
          (s: ProposedStudySession) => s.explanation.trim().length > 10,
        ),
      ).toBe(true);

      // Save plan via plannerRepository and confirm manual + completed blocks are preserved
      await plannerRepository.applyProposedPlan(plan, todayKey, DEMO_USER_ID);
      const savedBlocks = await timetableRepository.getMasterBlocks(DEMO_USER_ID);
      expect(savedBlocks.some((b: TimetableSessionBlock) => b.id === 'manual-keep-1')).toBe(
        true,
      );
      expect(
        savedBlocks.some((b: TimetableSessionBlock) => b.id === 'completed-keep-1'),
      ).toBe(true);
      expect(
        savedBlocks.filter(
          (b: TimetableSessionBlock) => b.generationSource === 'generated',
        ).length,
      ).toBeGreaterThan(0);
    });
  });

  describe('4. Smart Schedule Optimization & Safeguards', () => {
    it('detects conflicts and outside-preferred-window sessions while safeguarding completed, manual, and locked sessions', async () => {
      const conflictingGenerated: TimetableSessionBlock = {
        id: 'gen-conflict-1',
        userId: DEMO_USER_ID,
        subjectId: 'subj-maths',
        subjectName: 'Mathematics',
        title: 'Mathematics: Differential Calculus',
        topicId: 't-calc',
        topicTitle: 'Differential Calculus',
        sessionType: 'study',
        iconKey: 'calculator',
        colorKey: 'violet',
        date: todayKey,
        startTime: '10:30',
        endTime: '11:30',
        plannedMinutes: 60,
        status: 'planned',
        source: 'user',
        generationSource: 'generated',
        isLocked: false,
        createdAt: `${todayKey}T06:00:00.000Z`,
        updatedAt: `${todayKey}T06:00:00.000Z`,
      };

      const lockedGenerated: TimetableSessionBlock = {
        id: 'gen-locked-1',
        userId: DEMO_USER_ID,
        subjectId: 'subj-english',
        subjectName: 'English Proficiency',
        title: 'Locked English Session',
        sessionType: 'study',
        iconKey: 'book-open',
        colorKey: 'mint',
        date: todayKey,
        startTime: '14:00',
        endTime: '15:00',
        plannedMinutes: 60,
        status: 'planned',
        source: 'user',
        generationSource: 'generated',
        isLocked: true,
        createdAt: `${todayKey}T06:00:00.000Z`,
        updatedAt: `${todayKey}T06:00:00.000Z`,
      };

      await dashboardRepository.saveTimetableBlocks(DEMO_USER_ID, [
        conflictingGenerated,
        lockedGenerated,
      ]);

      const subjectsWithMetrics = useSubjectStore.getState().subjectsWithMetrics;
      const preferences = buildDefaultPlannerPreferences(DEMO_USER_ID, baseProfile);

      const preview = analyzeAndOptimizeSchedule({
        startDate: todayKey,
        endDate: addDaysToDateKey(todayKey, 2),
        profile: baseProfile,
        subjectsWithMetrics,
        masterBlocks: [conflictingGenerated, lockedGenerated],
        preferences,
        protectManualSessionsOverride: true,
      });

      expect(preview.preservedLockedCount).toBe(1);
      expect(preview.issuesDetected.length).toBeGreaterThan(0);
      expect(preview.proposedChanges.length).toBeGreaterThan(0);

      // Locked session must never be in proposedChanges for moving
      const movesLocked = preview.proposedChanges.some(
        (c) => c.originalOccurrence?.id === 'gen-locked-1',
      );
      expect(movesLocked).toBe(false);

      // Conflicting session should have a move_session proposal
      const conflictMove = preview.proposedChanges.find(
        (c) => c.originalOccurrence?.id === 'gen-conflict-1',
      );
      expect(conflictMove).toBeDefined();
      expect(conflictMove?.proposedSessions[0]?.startTime).not.toBe('10:30');

      // Apply optimization changes and verify update
      await plannerRepository.applyOptimizationResult(preview, DEMO_USER_ID);
      const updatedBlocks = await timetableRepository.getMasterBlocks(DEMO_USER_ID);
      const movedBlock = updatedBlocks.find(
        (b: TimetableSessionBlock) => b.id === `opt-move-gen-conflict-1`,
      );
      expect(movedBlock?.generationSource).toBe('optimized');
      expect(movedBlock?.startTime).toBe(
        conflictMove?.proposedSessions[0]?.startTime,
      );
    });
  });

  describe('5. Missed Session Recovery Engine', () => {
    it('identifies overdue planned sessions, excludes completed/skipped/future sessions, generates conflict-free recovery slots, and links history without duplicates', async () => {
      const yesterdayKey = addDaysToDateKey(todayKey, -1);
      const twoDaysAgoKey = addDaysToDateKey(todayKey, -2);
      const tomorrowKey = addDaysToDateKey(todayKey, 1);

      const overduePlanned: TimetableSessionBlock = {
        id: 'overdue-1',
        userId: DEMO_USER_ID,
        subjectId: 'subj-physics',
        subjectName: 'Physics',
        title: 'Physics: Rotational Mechanics',
        topicTitle: 'Rotational Mechanics',
        sessionType: 'study',
        iconKey: 'atom',
        colorKey: 'sky',
        date: yesterdayKey,
        startTime: '17:00',
        endTime: '18:30',
        plannedMinutes: 90,
        status: 'planned',
        source: 'user',
        createdAt: `${yesterdayKey}T08:00:00.000Z`,
        updatedAt: `${yesterdayKey}T08:00:00.000Z`,
      };

      const pastCompleted: TimetableSessionBlock = {
        id: 'past-completed-1',
        userId: DEMO_USER_ID,
        subjectId: 'subj-maths',
        subjectName: 'Mathematics',
        title: 'Completed Past Session',
        sessionType: 'study',
        iconKey: 'calculator',
        colorKey: 'violet',
        date: twoDaysAgoKey,
        startTime: '08:00',
        endTime: '09:00',
        plannedMinutes: 60,
        status: 'completed',
        source: 'user',
        createdAt: `${twoDaysAgoKey}T07:00:00.000Z`,
        updatedAt: `${twoDaysAgoKey}T09:00:00.000Z`,
      };

      const pastSkipped: TimetableSessionBlock = {
        id: 'past-skipped-1',
        userId: DEMO_USER_ID,
        subjectId: 'subj-english',
        subjectName: 'English Proficiency',
        title: 'Intentionally Skipped',
        sessionType: 'study',
        iconKey: 'book-open',
        colorKey: 'mint',
        date: yesterdayKey,
        startTime: '19:00',
        endTime: '19:45',
        plannedMinutes: 45,
        status: 'skipped',
        source: 'user',
        createdAt: `${yesterdayKey}T07:00:00.000Z`,
        updatedAt: `${yesterdayKey}T19:00:00.000Z`,
      };

      const futurePlanned: TimetableSessionBlock = {
        id: 'future-1',
        userId: DEMO_USER_ID,
        subjectId: 'subj-maths',
        subjectName: 'Mathematics',
        title: 'Future Session',
        sessionType: 'study',
        iconKey: 'calculator',
        colorKey: 'violet',
        date: tomorrowKey,
        startTime: '08:00',
        endTime: '09:00',
        plannedMinutes: 60,
        status: 'planned',
        source: 'user',
        createdAt: `${todayKey}T07:00:00.000Z`,
        updatedAt: `${todayKey}T07:00:00.000Z`,
      };

      const blocks = [overduePlanned, pastCompleted, pastSkipped, futurePlanned];
      await dashboardRepository.saveTimetableBlocks(DEMO_USER_ID, blocks);

      const subjectsWithMetrics = useSubjectStore.getState().subjectsWithMetrics;
      const preferences = buildDefaultPlannerPreferences(DEMO_USER_ID, baseProfile);

      const overview = computeMissedSessionRecoveryOverview(
        blocks,
        subjectsWithMetrics,
        baseProfile,
        todayKey,
      );

      // Only overduePlanned should be detected
      expect(overview.overdueCandidates).toHaveLength(1);
      expect(overview.overdueCandidates[0].occurrence.id).toBe('overdue-1');
      expect(overview.totalOutstandingMinutes).toBe(90);
      expect(overview.highPriorityOverdueCount).toBe(1);

      // Test single recovery proposal (next_available)
      const singleProposal = proposeRecoveryForCandidate({
        candidate: overview.overdueCandidates[0],
        strategy: 'next_available',
        profile: baseProfile,
        masterBlocks: blocks,
        preferences,
        todayKey,
      });
      expect(singleProposal).not.toBeNull();
      expect(singleProposal?.proposedSessions).toHaveLength(1);
      expect(singleProposal?.proposedSessions[0].generationSource).toBe('recovered');
      expect(singleProposal?.proposedSessions[0].recoveredFromSessionId).toBe(
        'overdue-1',
      );

      // Test split_sessions strategy (90m -> two 45m sessions)
      const splitProposal = proposeRecoveryForCandidate({
        candidate: overview.overdueCandidates[0],
        strategy: 'split_sessions',
        profile: baseProfile,
        masterBlocks: blocks,
        preferences,
        todayKey,
      });
      expect(splitProposal?.proposedSessions).toHaveLength(2);
      expect(splitProposal?.proposedSessions[0].plannedMinutes).toBe(45);
      expect(splitProposal?.proposedSessions[1].plannedMinutes).toBe(45);

      // Apply single recovery proposal and verify historical preservation + duplicate prevention
      if (singleProposal) {
        await plannerRepository.applyRecoveryProposals(
          [singleProposal],
          DEMO_USER_ID,
        );
      }

      const afterRecoveryBlocks =
        await timetableRepository.getMasterBlocks(DEMO_USER_ID);
      const originalStillThere = afterRecoveryBlocks.find(
        (b: TimetableSessionBlock) => b.id === 'overdue-1',
      );
      expect(originalStillThere).toBeDefined();
      expect(originalStillThere?.date).toBe(yesterdayKey);
      expect(originalStillThere?.recoveryResolvedBySessionId).toBeTruthy();

      const recoveredBlock = afterRecoveryBlocks.find(
        (b: TimetableSessionBlock) => b.recoveredFromSessionId === 'overdue-1',
      );
      expect(recoveredBlock).toBeDefined();
      expect(recoveredBlock?.generationSource).toBe('recovered');

      // Recompute overview -> isAlreadyRecovered should be true, preventing duplicate bulk recovery
      const updatedOverview = computeMissedSessionRecoveryOverview(
        afterRecoveryBlocks,
        subjectsWithMetrics,
        baseProfile,
        todayKey,
      );
      expect(updatedOverview.overdueCandidates[0].isAlreadyRecovered).toBe(true);
      const bulkAfter = generateBulkRecoveryPreview(
        updatedOverview.actionableCandidates,
        baseProfile,
        afterRecoveryBlocks,
        preferences,
        todayKey,
      );
      expect(bulkAfter).toHaveLength(0);
    });
  });

  describe('6. UI Flows: StudyPlannerPage, Dashboard & Subject Workspace Integration, Localization & Themes', () => {
    it('renders /app/planner, generates a preview plan, and saves to timetable', async () => {
      renderRoute('/app/planner');

      await waitFor(() => {
        expect(screen.getByTestId('planner-overview-header')).toBeInTheDocument();
      });

      expect(
        screen.getByText('Ready to plan your study routine, Riya?'),
      ).toBeInTheDocument();
      expect(
        screen.getByTestId('planner-weekly-empty-state'),
      ).toBeInTheDocument();

      // Click Create My Study Plan
      const generateBtn = screen.getByTestId('planner-primary-generate-btn');
      fireEvent.click(generateBtn);

      await waitFor(() => {
        expect(screen.getByTestId('planner-proposed-preview')).toBeInTheDocument();
      });

      // Accept & Save to Timetable
      const acceptBtn = screen.getByTestId('accept-proposed-plan-button');
      fireEvent.click(acceptBtn);

      await waitFor(async () => {
        const blocks = await timetableRepository.getMasterBlocks(DEMO_USER_ID);
        expect(blocks.length).toBeGreaterThan(0);
      });

      await waitFor(() => {
        expect(
          screen.getByTestId('planner-save-success-banner'),
        ).toBeInTheDocument();
      });
    });

    it('supports switching tabs on /app/planner (Optimize, Missed Recovery, Settings) and Hindi + Light theme', async () => {
      await preferenceRepository.save({
        userId: DEMO_USER_ID,
        interfaceLanguage: 'hi',
        practiceLanguage: 'hi',
        theme: 'light',
        reducedMotion: 'system',
        sidebarCollapsed: false,
        updatedAt: new Date().toISOString(),
      });
      await usePreferenceStore.getState().load();

      renderRoute('/app/planner');

      await waitFor(() => {
        expect(screen.getByTestId('planner-overview-header')).toBeInTheDocument();
      });

      expect(document.documentElement.dataset.theme).toBe('light');
      expect(screen.getByTestId('planner-heading-badge')).toHaveTextContent(
        'स्टडी प्लानर',
      );

      // Switch to Recovery tab
      fireEvent.click(screen.getByTestId('planner-tab-recovery'));
      await waitFor(() => {
        expect(screen.getByTestId('planner-recovery-section')).toBeInTheDocument();
      });

      // Switch to Settings tab
      fireEvent.click(screen.getByTestId('planner-tab-settings'));
      await waitFor(() => {
        expect(screen.getByTestId('planner-settings-section')).toBeInTheDocument();
      });
    });

    it('integrates Study Planner insights into DashboardPage (/app/dashboard) and SubjectWorkspacePage (/app/subjects/:subjectId)', async () => {
      await preferenceRepository.save({
        userId: DEMO_USER_ID,
        interfaceLanguage: 'en',
        practiceLanguage: 'en',
        theme: 'dark',
        reducedMotion: 'system',
        sidebarCollapsed: false,
        updatedAt: new Date().toISOString(),
      });
      await usePreferenceStore.getState().load();

      const { unmount } = renderRoute('/app/dashboard');

      await waitFor(() => {
        expect(
          screen.getByTestId('dashboard-planner-overview'),
        ).toBeInTheDocument();
      });

      expect(
        screen.getByTestId('dashboard-generate-plan-cta'),
      ).toBeInTheDocument();

      unmount();

      // Now render SubjectWorkspacePage for Physics
      renderRoute('/app/subjects/subj-physics');

      await waitFor(() => {
        expect(
          screen.getByTestId('workspace-recommended-next-topic'),
        ).toBeInTheDocument();
      });

      // Recommended next topic should prioritize Rotational Mechanics (needs_revision) inside Your Learning Path
      expect(
        screen.getByTestId('workspace-recommended-next-topic'),
      ).toHaveTextContent('Rotational Mechanics (60m)');

      // Open Subject Options menu and toggle subject inclusion in next plan
      fireEvent.click(screen.getByTestId('workspace-more-actions-trigger'));
      const toggleBtn = await screen.findByTestId('workspace-toggle-planner-inclusion');
      expect(toggleBtn).toHaveTextContent('Included in Study Plan');
      fireEvent.click(toggleBtn);

      await waitFor(() => {
        expect(
          screen.getByTestId('workspace-toggle-planner-inclusion'),
        ).toHaveTextContent('Paused in Study Plan');
      });
    });
  });
});
