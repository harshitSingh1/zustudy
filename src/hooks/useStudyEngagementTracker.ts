import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { DEMO_USER_ID } from '@/lib/constants/app';
import { resolveCanonicalStudentSubjectId } from '@/services/practice/subjectTaxonomyResolver';
import {
  studyActivityRecordsStore,
  subjectsStore,
} from '@/services/repositories';
import {
  DEFAULT_INACTIVITY_THRESHOLD_MS,
  ENGAGEMENT_LEASE_STORAGE_KEY,
  engagementCoordinator,
  type EngagementLeasePayload,
  type EngagementTrackingInputs,
} from '@/services/studyTracking/engagementCoordinator';
import { syncEngine } from '@/services/sync/syncEngine';
import { useAuthStore } from '@/store/useAuthStore';
import { useDashboardStore } from '@/store/useDashboardStore';
import { useEngagementContextStore } from '@/store/useEngagementContextStore';
import { useFocusStore } from '@/store/useFocusStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { usePlannerStore } from '@/store/usePlannerStore';
import { useProgressStore } from '@/store/useProgressStore';
import { useQuestionBankStore } from '@/store/useQuestionBankStore';
import { useSubjectStore } from '@/store/useSubjectStore';
import type { StudyActivityRecord } from '@/types/domain';

export async function persistEngagementActivityRecords(
  records: StudyActivityRecord[],
): Promise<void> {
  if (records.length === 0) return;
  const existing = studyActivityRecordsStore.read() ?? [];
  const next = [...existing];
  const createdOrUpdated: Array<{
    record: StudyActivityRecord;
    op: 'CREATE' | 'UPDATE';
  }> = [];

  for (const rec of records) {
    const idx = next.findIndex(
      (item) =>
        item.id === rec.id ||
        (item.idempotencyKey && item.idempotencyKey === rec.idempotencyKey),
    );
    if (idx >= 0) {
      const merged: StudyActivityRecord = {
        ...next[idx],
        ...rec,
        id: next[idx].id,
        createdAt: next[idx].createdAt,
      };
      next[idx] = merged;
      createdOrUpdated.push({ record: merged, op: 'UPDATE' });
    } else {
      next.push(rec);
      createdOrUpdated.push({ record: rec, op: 'CREATE' });
    }
  }

  studyActivityRecordsStore.write(next);

  for (const item of createdOrUpdated) {
    try {
      await syncEngine.trackMutation(
        'study_activity_record',
        item.record.id,
        item.op,
        item.record as unknown as Record<string, unknown>,
      );
    } catch {
      // Non-fatal offline queue
    }
  }

  // Refresh dashboard, subjects, planner & progress snapshots in background
  try {
    await Promise.all([
      useDashboardStore.getState().loadDashboard(),
      useSubjectStore.getState().loadSubjects(),
      usePlannerStore.getState().loadPlanner(),
      useProgressStore.getState().refreshAnalytics(),
    ]);
  } catch {
    // Non-blocking refresh
  }
}

/**
 * Flushes any currently open subject/practice/revision engagement segment immediately
 * so navigating directly to Dashboard or Subjects sees the latest study time right away.
 */
export function flushActiveEngagementNow(): void {
  void engagementCoordinator.closeSegment(Date.now());
}

export function useStudyEngagementTracker(): void {
  const location = useLocation();
  const context = useEngagementContextStore((s) => s.context);
  const authUserId = useAuthStore((s) => s.user?.id);
  const profile = useOnboardingStore((s) => s.profile);
  const subjectsWithMetrics = useSubjectStore((s) => s.subjectsWithMetrics);
  const qbTaxonomy = useQuestionBankStore((s) => s.taxonomy);
  const qbQuestions = useQuestionBankStore((s) => s.questions);
  const focusTimerStatus = useFocusStore((s) => s.activeTimer?.status ?? null);

  const windowFocusedRef = useRef<boolean>(true);

  const subjects = useMemo(() => {
    if (subjectsWithMetrics.length > 0) {
      return subjectsWithMetrics.map((m) => m.subject);
    }
    return subjectsStore.read() ?? [];
  }, [subjectsWithMetrics]);

  const userId = authUserId || profile.userId || DEMO_USER_ID;

  const resolvedSubjectId = useMemo(() => {
    if (
      !context.subjectId &&
      !context.taxonomySubjectId &&
      !context.topicId &&
      !context.questionId
    ) {
      return null;
    }
    const resolved = resolveCanonicalStudentSubjectId({
      subjectId: context.subjectId,
      taxonomySubjectId: context.taxonomySubjectId,
      topicId: context.topicId,
      questionId: context.questionId,
      subjects,
      taxonomySubjects: qbTaxonomy.subjects,
      taxonomyTopics: qbTaxonomy.topics,
      questions: qbQuestions,
    });
    if (resolved) {
      return resolved;
    }
    // Preserve direct student subject ID if subjects list hasn't finished hydrating yet
    if (context.subjectId && !context.subjectId.startsWith('sub_')) {
      return context.subjectId;
    }
    return null;
  }, [
    context.subjectId,
    context.taxonomySubjectId,
    context.topicId,
    context.questionId,
    subjects,
    qbTaxonomy.subjects,
    qbTaxonomy.topics,
    qbQuestions,
  ]);

  const buildInputs = useCallback((): EngagementTrackingInputs => {
    const isTabVisible =
      typeof document === 'undefined'
        ? true
        : document.visibilityState === 'visible';
    const isWindowFocused =
      typeof document === 'undefined'
        ? true
        : isTabVisible &&
          (windowFocusedRef.current ||
            (typeof document.hasFocus === 'function' ? document.hasFocus() : true));

    return {
      userId,
      timezone: profile.timezone || undefined,
      route: location.pathname,
      sourceType: context.sourceType,
      subjectId: resolvedSubjectId,
      topicId: context.topicId,
      questionId: context.questionId,
      isLoading: context.isLoading,
      isPostSubmitSummary: context.isPostSubmitSummary,
      isTabVisible,
      isWindowFocused,
      focusTimerStatus,
    };
  }, [
    userId,
    profile.timezone,
    location.pathname,
    context.sourceType,
    resolvedSubjectId,
    context.topicId,
    context.questionId,
    context.isLoading,
    context.isPostSubmitSummary,
    focusTimerStatus,
  ]);

  const latestBuildInputsRef = useRef(buildInputs);
  latestBuildInputsRef.current = buildInputs;

  useEffect(() => {
    engagementCoordinator.setInactivityThresholdMs(DEFAULT_INACTIVITY_THRESHOLD_MS);
    engagementCoordinator.setOnFlushRecords(persistEngagementActivityRecords);
  }, []);

  // Re-evaluate tracking whenever route, subject, focus timer, loading, or summary changes
  useEffect(() => {
    void engagementCoordinator.syncInputs(latestBuildInputsRef.current(), Date.now(), false);
  }, [buildInputs]);

  // Browser interaction, visibility, focus, storage-lease, and periodic heartbeat hooks
  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }

    let lastInteractionThrottleMs = 0;
    const handleInteraction = () => {
      windowFocusedRef.current = true;
      const now = Date.now();
      if (now - lastInteractionThrottleMs < 1000) return;
      lastInteractionThrottleMs = now;
      void engagementCoordinator.recordInteraction(
        latestBuildInputsRef.current(),
        now,
      );
    };

    const handleWindowFocus = () => {
      windowFocusedRef.current = true;
      const now = Date.now();
      const inputs = latestBuildInputsRef.current();
      if (inputs.isTabVisible) {
        void engagementCoordinator.recordInteraction(inputs, now);
      } else {
        void engagementCoordinator.syncInputs(inputs, now, false);
      }
    };

    const handleWindowBlur = () => {
      if (document.visibilityState !== 'visible') {
        windowFocusedRef.current = false;
      }
      const now = Date.now();
      void engagementCoordinator.syncInputs(
        latestBuildInputsRef.current(),
        now,
        false,
      );
    };

    const handleVisibilityChange = () => {
      const isVisible = document.visibilityState === 'visible';
      windowFocusedRef.current = isVisible;
      const now = Date.now();
      const inputs = latestBuildInputsRef.current();
      if (isVisible) {
        void engagementCoordinator.recordInteraction(inputs, now);
      } else {
        void engagementCoordinator.syncInputs(inputs, now, false);
      }
    };

    const handlePageHide = () => {
      void engagementCoordinator.closeSegment(Date.now());
    };

    const handleStorage = (ev: StorageEvent) => {
      if (ev.key !== ENGAGEMENT_LEASE_STORAGE_KEY || !ev.newValue) return;
      try {
        const parsed = JSON.parse(ev.newValue) as EngagementLeasePayload;
        void engagementCoordinator.handleExternalLeaseChange(parsed, Date.now());
      } catch {
        // Ignore malformed payloads
      }
    };

    window.addEventListener('pointerdown', handleInteraction, { passive: true });
    window.addEventListener('mousemove', handleInteraction, { passive: true });
    window.addEventListener('wheel', handleInteraction, { passive: true });
    window.addEventListener('click', handleInteraction, { passive: true });
    window.addEventListener('keydown', handleInteraction, { passive: true });
    window.addEventListener('scroll', handleInteraction, { passive: true });
    window.addEventListener('touchstart', handleInteraction, { passive: true });
    window.addEventListener('focus', handleWindowFocus);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('beforeunload', handlePageHide);
    window.addEventListener('storage', handleStorage);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    const intervalId = window.setInterval(() => {
      void engagementCoordinator.syncInputs(
        latestBuildInputsRef.current(),
        Date.now(),
        false,
      );
    }, 4_000);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('pointerdown', handleInteraction);
      window.removeEventListener('mousemove', handleInteraction);
      window.removeEventListener('wheel', handleInteraction);
      window.removeEventListener('click', handleInteraction);
      window.removeEventListener('keydown', handleInteraction);
      window.removeEventListener('scroll', handleInteraction);
      window.removeEventListener('touchstart', handleInteraction);
      window.removeEventListener('focus', handleWindowFocus);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('beforeunload', handlePageHide);
      window.removeEventListener('storage', handleStorage);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      void engagementCoordinator.closeSegment(Date.now());
    };
  }, []);
}
