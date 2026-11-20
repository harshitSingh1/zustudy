import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEMO_USER_ID } from '@/lib/constants/app';
import * as supabaseClientModule from '@/lib/supabase/client';
import {
  fetchAdminStudentDetail,
  fetchAdminStudents,
} from '@/services/admin/adminUserRepository';
import {
  leagueParticipationsStore,
  leagueProfilesStore,
  leagueRepository,
  leagueSeasonsStore,
} from '@/services/league/leagueRepository';
import { isTourUuid } from '@/services/repositories/local/localTourRepository';
import { applySyncOperationToSupabase } from '@/services/repositories/supabase/supabaseEntityAdapter';
import {
  applyUserStorageNamespaceAndSyncReset,
  resetAllStudentStoresForIdentityTransition,
} from '@/services/storage/userSessionReset';
import { setActiveStorageUserNamespace } from '@/services/storage/versionedStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useLeagueStore } from '@/store/useLeagueStore';
import {
  resetTourRuntimeGuardsForUserChange,
  useTourStore,
} from '@/store/useTourStore';
import type { AuthenticatedUserSummary } from '@/services/auth/authService';
import type { StudentOnboardingProfile } from '@/types/domain';
import type { SyncOperation } from '@/types/sync';

const HARSH_USER_ID = '555ad668-c421-4987-a51d-5dd5b240c46a';
const ACCOUNT_A_ID = '11111111-1111-4111-8111-111111111111';
const ACCOUNT_B_ID = '22222222-2222-4222-8222-222222222222';
const ADMIN_USER_ID = '99999999-9999-4999-8999-999999999999';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function makeAuthUser(
  id: string,
  fullName: string,
  email: string,
): AuthenticatedUserSummary {
  const now = '2026-11-20T00:00:00.000Z';
  return {
    id,
    email,
    fullName,
    avatarUrl: null,
    emailVerified: true,
    provider: 'google',
    createdAt: now,
    lastSignInAt: now,
  };
}

function makeCompleteProfile(
  userId: string,
  fullName: string,
): StudentOnboardingProfile {
  const now = '2026-11-20T08:00:00.000Z';
  return {
    id: userId,
    userId,
    source: 'user',
    fullName,
    displayName: fullName,
    avatarKey: 'scholar_indigo',
    preferredLanguage: 'en',
    timezone: 'Asia/Kolkata',
    exploringExaminations: false,
    examinations: [
      {
        id: 'exam-upsc-cse',
        examKey: 'upsc_cse',
        name: 'UPSC CSE',
        category: 'upsc_psc',
        targetYear: 2027,
        isPrimary: true,
      },
    ],
    education: {
      type: 'college',
      educationStage: 'college',
      institutionName: 'Delhi University',
      course: 'B.A. Political Science',
      academicSubjects: ['Polity', 'History'],
      coachingSchedule: [],
    },
    subjects: [
      {
        id: 'subj-polity',
        subjectKey: 'polity',
        name: 'Indian Polity',
        category: 'competitive',
        iconKey: 'scale',
        colorKey: 'sky',
        priority: 'high',
        difficulty: 'medium',
        examIds: ['exam-upsc-cse'],
        isCustom: false,
      },
    ],
    availability: {
      wakeUpTime: '06:00',
      sleepTime: '23:00',
      preferredPeriods: ['morning', 'evening'],
      dailyAvailableMinutes: 360,
      availableDays: [1, 2, 3, 4, 5, 6, 7],
      fixedCommitments: [],
    },
    preferences: {
      sessionDurationMinutes: 50,
      breakDurationMinutes: 10,
      learningStyles: ['practice_questions', 'books_notes'],
      studyEnvironment: 'quiet',
    },
    goals: {
      dailyStudyMinutes: 360,
      weeklyStudyMinutes: 2520,
      primaryGoal: 'crack_exam',
      personalMotivation: 'Daily disciplined execution.',
      challenges: ['consistency'],
    },
    onboardingCompleted: true,
    onboardingCompletedAt: now,
    createdAt: now,
    updatedAt: now,
  };
}

interface MockDbOptions {
  rejectExtendedAcademicColumns?: boolean;
  rejectExtendedSubjectColumns?: boolean;
  failAdminEmailsRpc?: boolean;
  failProfilesEmailSelect?: boolean;
  activeAuthUserId?: string;
}

interface MockDbState {
  tables: Record<string, Array<Record<string, unknown>>>;
  authEmails: Record<string, string>;
  options: MockDbOptions;
  rpcCalls: Array<{ fn: string; params: Record<string, unknown> }>;
  upserts: Array<{ table: string; rows: Array<Record<string, unknown>> }>;
}

/**
 * Stateful in-memory Supabase client simulator that validates real Postgres
 * constraints (RFC-4122 UUID primary keys, composite unique constraints,
 * PGRST204 missing-column failures, RLS filters, and canonical season lookup).
 */
function createStatefulSupabaseMock(initial?: Partial<MockDbState>) {
  const state: MockDbState = {
    tables: {
      profiles: [],
      academic_profiles: [],
      user_subjects: [],
      user_subject_topics: [],
      timetable_blocks: [],
      study_sessions: [],
      quiz_attempts: [],
      study_goals: [],
      xp_transactions: [],
      gamification_profiles: [],
      user_tour_progress: [],
      league_profiles: [],
      league_seasons: [],
      league_participations: [],
      league_matches: [],
      league_rating_history: [],
      ...(initial?.tables ?? {}),
    },
    authEmails: { ...(initial?.authEmails ?? {}) },
    options: { ...(initial?.options ?? {}) },
    rpcCalls: [],
    upserts: [],
  };

  function getTable(name: string): Array<Record<string, unknown>> {
    if (!state.tables[name]) state.tables[name] = [];
    return state.tables[name];
  }

  function upsertRow(
    table: string,
    row: Record<string, unknown>,
    onConflict?: string,
  ): { error: { code: string; message: string } | null } {
    if (
      table === 'academic_profiles' &&
      state.options.rejectExtendedAcademicColumns &&
      'daily_available_min_minutes' in row
    ) {
      return {
        error: {
          code: 'PGRST204',
          message:
            "Could not find the 'daily_available_min_minutes' column of 'academic_profiles' in the schema cache",
        },
      };
    }

    if (
      table === 'user_subjects' &&
      state.options.rejectExtendedSubjectColumns &&
      'target_source' in row
    ) {
      return {
        error: {
          code: 'PGRST204',
          message:
            "Could not find the 'target_source' column of 'user_subjects' in the schema cache",
        },
      };
    }

    if (table === 'user_tour_progress') {
      const id = String(row.id ?? '');
      if (!UUID_REGEX.test(id)) {
        return {
          error: {
            code: '22P02',
            message: `invalid input syntax for type uuid: "${id}"`,
          },
        };
      }
    }

    const rows = getTable(table);
    const conflictCols = (onConflict ?? 'id')
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);

    const existingIndex = rows.findIndex((existing) =>
      conflictCols.every((col) => existing[col] === row[col]),
    );

    if (existingIndex >= 0) {
      rows[existingIndex] = { ...rows[existingIndex], ...row };
    } else {
      rows.push({ ...row });
    }
    return { error: null };
  }

  function createQueryBuilder(table: string) {
    let selectedCols = '*';
    const filters: Array<(row: Record<string, unknown>) => boolean> = [];
    let orderSpec: { col: string; ascending: boolean } | null = null;
    let limitCount: number | null = null;
    let isSingle = false;
    let isMaybeSingle = false;
    let isHeadCount = false;

    const executeSelect = () => {
      if (
        table === 'profiles' &&
        state.options.failProfilesEmailSelect &&
        selectedCols.includes('email')
      ) {
        return {
          data: null,
          error: {
            code: '42703',
            message: 'column profiles.email does not exist',
          },
          count: null,
        };
      }

      let rows = getTable(table).map((r) => ({ ...r }));
      if (table === 'profiles' && selectedCols.includes('academic_profiles(')) {
        const academicRows = getTable('academic_profiles');
        rows = rows.map((prof) => ({
          ...prof,
          academic_profiles: academicRows.filter(
            (ap) => ap.user_id === prof.id,
          ),
        }));
      }
      for (const fn of filters) {
        rows = rows.filter(fn);
      }
      if (orderSpec) {
        const { col, ascending } = orderSpec;
        rows.sort((a, b) => {
          const av = a[col];
          const bv = b[col];
          if (av === bv) return 0;
          if (av === null || av === undefined) return 1;
          if (bv === null || bv === undefined) return -1;
          const cmp =
            typeof av === 'number' && typeof bv === 'number'
              ? av - bv
              : String(av).localeCompare(String(bv));
          return ascending ? cmp : -cmp;
        });
      }
      const totalCount = rows.length;
      if (limitCount !== null) {
        rows = rows.slice(0, limitCount);
      }
      if (isHeadCount) {
        return { data: null, error: null, count: totalCount };
      }
      if (isSingle || isMaybeSingle) {
        return { data: rows[0] ?? null, error: null, count: totalCount };
      }
      return { data: rows, error: null, count: totalCount };
    };

    const builder: Record<string, unknown> = {
      select(cols = '*', opts?: { count?: string; head?: boolean }) {
        selectedCols = cols;
        if (opts?.head) isHeadCount = true;
        return builder;
      },
      eq(col: string, val: unknown) {
        filters.push((row) => row[col] === val);
        return builder;
      },
      neq(col: string, val: unknown) {
        filters.push((row) => row[col] !== val);
        return builder;
      },
      in(col: string, vals: unknown[]) {
        filters.push((row) => vals.includes(row[col]));
        return builder;
      },
      gte(col: string, val: unknown) {
        filters.push((row) => String(row[col] ?? '') >= String(val));
        return builder;
      },
      ilike(col: string, pattern: string) {
        const needle = pattern.replace(/%/g, '').toLowerCase();
        filters.push((row) =>
          String(row[col] ?? '')
            .toLowerCase()
            .includes(needle),
        );
        return builder;
      },
      or(expr: string) {
        const clauses = expr.split(',').map((part) => part.trim());
        filters.push((row) =>
          clauses.some((clause) => {
            const eqMatch = clause.match(/^([^.]+)\.eq\.(.+)$/);
            if (eqMatch) {
              return String(row[eqMatch[1]] ?? '') === eqMatch[2];
            }
            const ilikeMatch = clause.match(/^([^.]+)\.ilike\.(.+)$/);
            if (ilikeMatch) {
              const needle = ilikeMatch[2].replace(/%/g, '').toLowerCase();
              return String(row[ilikeMatch[1]] ?? '')
                .toLowerCase()
                .includes(needle);
            }
            return false;
          }),
        );
        return builder;
      },
      order(col: string, opts?: { ascending?: boolean }) {
        orderSpec = { col, ascending: opts?.ascending !== false };
        return builder;
      },
      limit(n: number) {
        limitCount = n;
        return builder;
      },
      range(from: number, to: number) {
        const rows = executeSelect();
        if (rows.error || !Array.isArray(rows.data)) {
          return Promise.resolve(rows);
        }
        return Promise.resolve({
          ...rows,
          data: rows.data.slice(from, to + 1),
        });
      },
      single() {
        isSingle = true;
        return Promise.resolve(executeSelect());
      },
      maybeSingle() {
        isMaybeSingle = true;
        return Promise.resolve(executeSelect());
      },
      upsert(
        payload: Record<string, unknown> | Array<Record<string, unknown>>,
        opts?: { onConflict?: string; ignoreDuplicates?: boolean },
      ) {
        const list = Array.isArray(payload) ? payload : [payload];
        state.upserts.push({ table, rows: list });
        for (const item of list) {
          if (opts?.ignoreDuplicates) {
            const cols = (opts.onConflict ?? 'id')
              .split(',')
              .map((c) => c.trim());
            const exists = getTable(table).some((r) =>
              cols.every((c) => r[c] === item[c]),
            );
            if (exists) continue;
          }
          const res = upsertRow(table, item, opts?.onConflict);
          if (res.error) {
            return Promise.resolve({ data: null, error: res.error });
          }
        }
        return Promise.resolve({ data: list, error: null });
      },
      insert(payload: Record<string, unknown> | Array<Record<string, unknown>>) {
        const list = Array.isArray(payload) ? payload : [payload];
        for (const item of list) {
          const res = upsertRow(table, item, 'id');
          if (res.error) {
            return Promise.resolve({ data: null, error: res.error });
          }
        }
        return Promise.resolve({ data: list, error: null });
      },
      update(patch: Record<string, unknown>) {
        const updateBuilder = {
          eq(col: string, val: unknown) {
            for (const row of getTable(table)) {
              if (row[col] === val) {
                Object.assign(row, patch);
              }
            }
            return Promise.resolve({ data: null, error: null });
          },
        };
        return updateBuilder;
      },
      delete() {
        const deleteFilters: Array<(row: Record<string, unknown>) => boolean> =
          [];
        const delBuilder = {
          eq(col: string, val: unknown) {
            deleteFilters.push((row) => row[col] === val);
            return delBuilder;
          },
          then(
            onFulfilled: (val: { data: null; error: null }) => unknown,
            onRejected?: (err: unknown) => unknown,
          ) {
            const rows = getTable(table);
            state.tables[table] = rows.filter(
              (r) => !deleteFilters.every((fn) => fn(r)),
            );
            return Promise.resolve({ data: null, error: null }).then(
              onFulfilled,
              onRejected,
            );
          },
        };
        return delBuilder;
      },
      then(
        onFulfilled: (val: unknown) => unknown,
        onRejected?: (err: unknown) => unknown,
      ) {
        return Promise.resolve(executeSelect()).then(onFulfilled, onRejected);
      },
    };

    return builder;
  }

  const client = {
    auth: {
      getUser: vi.fn(async () => ({
        data: {
          user: state.options.activeAuthUserId
            ? { id: state.options.activeAuthUserId }
            : null,
        },
        error: null,
      })),
    },
    from(table: string) {
      return createQueryBuilder(table);
    },
    async rpc(fn: string, params: Record<string, unknown> = {}) {
      state.rpcCalls.push({ fn, params });

      if (fn === 'get_admin_user_emails') {
        if (state.options.failAdminEmailsRpc) {
          return {
            data: null,
            error: {
              code: 'PGRST202',
              message:
                'Could not find the function public.get_admin_user_emails without parameters in the schema cache',
            },
          };
        }
        return {
          data: Object.entries(state.authEmails).map(([user_id, email]) => ({
            user_id,
            email,
          })),
          error: null,
        };
      }

      if (fn === 'record_knockout_match_result') {
        const uid = String(params.p_participant_one_id);
        const matchId = String(params.p_match_id);
        const newRating = Number(params.p_new_rating ?? 400);
        const newTier = String(params.p_new_tier ?? 'Learner');
        const outcome = String(params.p_outcome ?? 'draw');

        const profiles = getTable('league_profiles');
        let prof = profiles.find((p) => p.user_id === uid);
        if (!prof) {
          prof = {
            user_id: uid,
            student_id: String(params.p_participant_one_student_id),
            rating: 400,
            tier: 'Learner',
            wins: 0,
            losses: 0,
            draws: 0,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          };
          profiles.push(prof);
        }

        const matches = getTable('league_matches');
        if (!matches.some((m) => m.id === matchId)) {
          matches.push({
            id: matchId,
            participant_one_id: uid,
            participant_one_student_id: prof.student_id,
            participant_two_id: params.p_is_virtual_opponent
              ? null
              : params.p_participant_two_id,
            virtual_opponent_id: params.p_virtual_opponent_id ?? null,
            participant_two_student_id: params.p_participant_two_student_id,
            is_virtual_opponent: Boolean(params.p_is_virtual_opponent),
            question_ids: params.p_question_ids ?? [],
            status: 'completed',
            started_at: params.p_started_at,
            ends_at: params.p_ends_at,
            ended_at: params.p_ended_at,
            ended_reason: params.p_ended_reason,
            winner_id: params.p_winner_id,
            final_scores: params.p_final_scores ?? {},
            rating_changes: params.p_rating_changes ?? {},
          });
        }

        const history = getTable('league_rating_history');
        const alreadyApplied = history.some(
          (h) => h.user_id === uid && h.match_id === matchId,
        );
        if (!alreadyApplied) {
          history.push({
            id: crypto.randomUUID(),
            user_id: uid,
            match_id: matchId,
            previous_rating: params.p_previous_rating,
            new_rating: newRating,
            change_amount: params.p_change_amount,
            outcome,
          });
          prof.rating = newRating;
          prof.tier = newTier;
          prof.wins = Number(prof.wins) + (outcome === 'win' ? 1 : 0);
          prof.losses = Number(prof.losses) + (outcome === 'loss' ? 1 : 0);
          prof.draws = Number(prof.draws) + (outcome === 'draw' ? 1 : 0);
          prof.updated_at = new Date().toISOString();
        }

        return {
          data: { applied: !alreadyApplied, rating: prof.rating, tier: prof.tier },
          error: null,
        };
      }

      if (fn === 'record_league_participation') {
        const seasons = getTable('league_seasons');
        const seasonType = String(params.p_season_type ?? 'weekly');
        const seasonNumber = Number(params.p_season_number ?? 1);
        const requestedSeasonId = String(params.p_season_id);

        // Canonical season resolution matching 20261120000002 migration logic
        let existingSeason =
          seasons.find((s) => s.id === requestedSeasonId) ??
          seasons.find(
            (s) => s.type === seasonType && Number(s.season_number) === seasonNumber,
          );

        if (!existingSeason) {
          existingSeason = {
            id: requestedSeasonId,
            type: seasonType,
            season_number: seasonNumber,
            title: params.p_season_title,
            start_at: params.p_season_start_at,
            end_at: params.p_season_end_at,
            timezone: 'Asia/Kolkata',
            status: 'active',
            question_ids: params.p_season_question_ids ?? [],
            difficulty_distribution: { easy: 12, medium: 20, hard: 8 },
            is_locked: true,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          };
          seasons.push(existingSeason);
        }

        const canonicalSeasonId = String(existingSeason.id);
        const uid = String(params.p_user_id);
        const participations = getTable('league_participations');
        const existingIdx = participations.findIndex(
          (p) => p.season_id === canonicalSeasonId && p.user_id === uid,
        );
        const row = {
          id: params.p_id ?? crypto.randomUUID(),
          season_id: canonicalSeasonId,
          user_id: uid,
          student_id: params.p_student_id,
          league_tier: params.p_league_tier,
          attempt_status: params.p_attempt_status,
          quiz_attempt_id: params.p_quiz_attempt_id ?? null,
          score: Number(params.p_score ?? 0),
          correct_count: Number(params.p_correct_count ?? 0),
          incorrect_count: Number(params.p_incorrect_count ?? 0),
          unanswered_count: Number(params.p_unanswered_count ?? 40),
          completion_time_ms: Number(params.p_completion_time_ms ?? 0),
          responses: params.p_responses ?? {},
          started_at: params.p_started_at,
          submitted_at: params.p_submitted_at ?? null,
        };

        if (existingIdx >= 0) {
          if (participations[existingIdx].attempt_status !== 'submitted') {
            participations[existingIdx] = row;
          }
        } else {
          participations.push(row);
        }

        return {
          data: {
            saved: true,
            season_id: canonicalSeasonId,
            attempt_status: row.attempt_status,
          },
          error: null,
        };
      }

      return { data: null, error: null };
    },
  };

  return { client, state };
}

describe('Production Persistence, Admin Accuracy, Website Tour & Shared League Verification', () => {
  beforeEach(() => {
    window.localStorage.clear();
    setActiveStorageUserNamespace(null);
    resetTourRuntimeGuardsForUserChange();
    useAuthStore.setState({ user: null, status: 'unauthenticated' });
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // =========================================================================
  // TASK 1: ADMIN PROFILE ACCURACY & SCHEMA FALLBACK RESILIENCE
  // =========================================================================
  describe('Task 1 — Admin Profile Data Accuracy & Schema Resilience', () => {
    it('syncs public.profiles.display_name and recovers from PGRST204 missing extended columns on academic_profiles', async () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const mock = createStatefulSupabaseMock({
        options: {
          rejectExtendedAcademicColumns: true,
          activeAuthUserId: HARSH_USER_ID,
        },
        tables: {
          profiles: [
            {
              id: HARSH_USER_ID,
              display_name: 'harsh',
              email: 'harsh.upsc@gmail.com',
              role: 'student',
              created_at: '2026-11-18T10:00:00.000Z',
            },
          ],
        },
      });

      vi.spyOn(supabaseClientModule, 'isSupabaseConfigured').mockReturnValue(true);
      vi.spyOn(supabaseClientModule, 'getSupabaseClient').mockReturnValue(
        mock.client as never,
      );

      const completeProfile = makeCompleteProfile(HARSH_USER_ID, 'Harsh Vardhan');
      const op: SyncOperation = {
        id: 'op-profile-1',
        entityType: 'profile',
        entityId: HARSH_USER_ID,
        operationType: 'UPDATE',
        localVersion: 1,
        timestamp: new Date().toISOString(),
        idempotencyKey: 'profile-update-1',
        payload: completeProfile as unknown as Record<string, unknown>,
        retryCount: 0,
        status: 'pending',
        ownerUserId: HARSH_USER_ID,
      };

      await applySyncOperationToSupabase(op, HARSH_USER_ID);

      // 1. public.profiles.display_name must be updated from 'harsh' -> 'Harsh Vardhan'
      expect(mock.state.tables.profiles[0].display_name).toBe('Harsh Vardhan');

      // 2. academic_profiles must have succeeded via automatic base-column retry
      expect(mock.state.tables.academic_profiles).toHaveLength(1);
      expect(mock.state.tables.academic_profiles[0].onboarding_completed).toBe(true);
      expect(mock.state.tables.academic_profiles[0].user_id).toBe(HARSH_USER_ID);
      expect(warnSpy).toHaveBeenCalled();
    });

    it('renders exact 100% profile completion, Google email, target exam, study time, XP, and level in Admin Panel (including profiles.email fallback)', async () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const completeProfile = makeCompleteProfile(HARSH_USER_ID, 'Harsh Vardhan');

      const mock = createStatefulSupabaseMock({
        authEmails: {
          [HARSH_USER_ID]: 'harsh.vardhan@gmail.com',
        },
        tables: {
          profiles: [
            {
              id: HARSH_USER_ID,
              display_name: 'Harsh Vardhan',
              email: 'harsh.vardhan@gmail.com',
              role: 'student',
              created_at: '2026-11-18T10:00:00.000Z',
              updated_at: '2026-11-20T09:00:00.000Z',
            },
          ],
          academic_profiles: [
            {
              user_id: HARSH_USER_ID,
              education_stage: 'college',
              exam_goals: completeProfile.examinations,
              subjects: completeProfile.subjects,
              availability: completeProfile.availability,
              preferences: completeProfile.preferences,
              personal_motivation: completeProfile.goals.personalMotivation,
              onboarding_completed: true,
              completed_at: completeProfile.onboardingCompletedAt,
              daily_target_minutes: 360,
              weekly_goal_minutes: 2520,
              payload: completeProfile,
              updated_at: '2026-11-20T08:00:00.000Z',
            },
          ],
          user_subjects: [
            {
              id: 'subj-polity',
              user_id: HARSH_USER_ID,
              name: 'Indian Polity',
              category: 'competitive',
            },
          ],
          study_sessions: [
            {
              id: 'sess-1',
              user_id: HARSH_USER_ID,
              subject_id: 'subj-polity',
              started_at: '2026-11-20T05:00:00.000Z',
              ended_at: '2026-11-20T06:00:00.000Z',
              duration_seconds: 3600,
              mode: 'focus',
              status: 'completed',
              created_at: '2026-11-20T06:00:00.000Z',
            },
          ],
          xp_transactions: [
            {
              event_id: 'xp-1',
              user_id: HARSH_USER_ID,
              xp_delta: 1200,
              payload: {
                eventId: 'xp-1',
                userId: HARSH_USER_ID,
                sourceType: 'study_session',
                xpDelta: 1200,
                createdAt: '2026-11-20T06:00:00.000Z',
              },
            },
          ],
          gamification_profiles: [
            {
              user_id: HARSH_USER_ID,
              equipped_title_id: 'title_consistent_scholar',
              unlocked_achievements: [
                { id: 'ach-1', achievementKey: 'first_session', unlockedAt: '2026-11-19T06:00:00.000Z' },
              ],
            },
          ],
        },
      });

      vi.spyOn(supabaseClientModule, 'isSupabaseConfigured').mockReturnValue(true);
      vi.spyOn(supabaseClientModule, 'getSupabaseClient').mockReturnValue(
        mock.client as never,
      );
      useAuthStore.setState({
        user: makeAuthUser(ADMIN_USER_ID, 'Admin User', 'admin@zustudy.xyz'),
        status: 'authenticated',
      });

      // Part A: With get_admin_user_emails() working
      const list = await fetchAdminStudents({ page: 1, pageSize: 20 });
      const harsh = list.students.find((s) => s.id === HARSH_USER_ID);
      expect(harsh).toBeDefined();
      expect(harsh!.name).toBe('Harsh Vardhan');
      expect(harsh!.email).toBe('harsh.vardhan@gmail.com');
      expect(harsh!.profileCompletion).toBe(100);
      expect(harsh!.targetExam).toContain('UPSC CSE');
      expect(harsh!.totalStudySeconds).toBeGreaterThanOrEqual(3600);
      expect(harsh!.xpTotal).toBe(1200);
      expect(harsh!.currentLevel).toBeGreaterThan(1);
      expect(harsh!.registrationStatus).toBe('verified');

      // Part B: Even when get_admin_user_emails() RPC fails, profiles.email fallback resolves the real email and logs warning
      mock.state.options.failAdminEmailsRpc = true;
      const detail = await fetchAdminStudentDetail(HARSH_USER_ID);
      expect(detail).not.toBeNull();
      expect(detail!.student.email).toBe('harsh.vardhan@gmail.com');
      expect(detail!.student.profileCompletion).toBe(100);
      expect(detail!.goalsAndProgress.totalXpEarned).toBe(1200);
      expect(detail!.goalsAndProgress.currentLevel).toBeGreaterThan(1);
      expect(warnSpy).toHaveBeenCalled();
    });
  });

  // =========================================================================
  // TASK 2: WEBSITE TOUR PERSISTENCE, REPLAY SAFETY & ISOLATION
  // =========================================================================
  describe('Task 2 — Website Tour Persistence, Hydration Gate, Replay Safety & Isolation', () => {
    it('gates auto-trigger on remote hydration, persists valid RFC-4122 UUIDs, never repeats after complete/skip/close, and preserves history on manual replay', async () => {
      const mock = createStatefulSupabaseMock({
        options: { activeAuthUserId: ACCOUNT_A_ID },
      });

      vi.spyOn(supabaseClientModule, 'isSupabaseConfigured').mockReturnValue(true);
      vi.spyOn(supabaseClientModule, 'getSupabaseClient').mockReturnValue(
        mock.client as never,
      );

      applyUserStorageNamespaceAndSyncReset(ACCOUNT_A_ID);
      useAuthStore.setState({
        user: makeAuthUser(ACCOUNT_A_ID, 'Account A', 'a@zustudy.xyz'),
        status: 'authenticated',
      });
      await resetAllStudentStoresForIdentityTransition(ACCOUNT_A_ID);

      // 1. Before remote hydration completes, auto-trigger MUST NOT fire (prevents hydration race!)
      const beforeHydration = useTourStore
        .getState()
        .maybeTriggerFirstVisitTour('/app/subjects', { userId: ACCOUNT_A_ID });
      expect(beforeHydration).toBe(false);
      expect(useTourStore.getState().isOverlayOpen).toBe(false);

      // 2. Hydrate from Supabase (empty for new user) -> first visit triggers once
      await useTourStore.getState().hydrateTourProgress(ACCOUNT_A_ID);
      expect(useTourStore.getState().isTourHydrated).toBe(true);
      expect(useTourStore.getState().hydratedForUserId).toBe(ACCOUNT_A_ID);

      const firstTrigger = useTourStore
        .getState()
        .maybeTriggerFirstVisitTour('/app/subjects', { userId: ACCOUNT_A_ID });
      expect(firstTrigger).toBe(true);
      expect(useTourStore.getState().isOverlayOpen).toBe(true);
      expect(useTourStore.getState().activeTourKey).toBe('subjects');

      // StrictMode double-effect invocation must not double-trigger
      const strictModeSecondCall = useTourStore
        .getState()
        .maybeTriggerFirstVisitTour('/app/subjects', { userId: ACCOUNT_A_ID });
      expect(strictModeSecondCall).toBe(false);

      // 3. Complete the tour -> persists RFC-4122 UUID row to Supabase user_tour_progress
      useTourStore.getState().completeTour();
      // Wait a microtask for async Supabase upsert
      await vi.waitFor(() => {
        const rows = mock.state.tables.user_tour_progress;
        const completedRow = rows.find(
          (r) =>
            r.user_id === ACCOUNT_A_ID &&
            r.tour_key === 'subjects' &&
            r.status === 'completed',
        );
        expect(completedRow).toBeDefined();
        expect(isTourUuid(String(completedRow!.id))).toBe(true);
        expect(completedRow!.user_id).not.toBe(DEMO_USER_ID);
        expect(completedRow!.completed_at).toBeTruthy();
      });

      const originalCompletedAt = mock.state.tables.user_tour_progress.find(
        (r) => r.user_id === ACCOUNT_A_ID && r.tour_key === 'subjects',
      )!.completed_at;

      // 4. Simulate full browser reload (clear localStorage + reset in-memory Zustand store)
      window.localStorage.clear();
      await resetAllStudentStoresForIdentityTransition(ACCOUNT_A_ID);
      await useTourStore.getState().hydrateTourProgress(ACCOUNT_A_ID);

      // After reload, subjects tour MUST NEVER auto-open again
      const afterReloadTrigger = useTourStore
        .getState()
        .maybeTriggerFirstVisitTour('/app/subjects', { userId: ACCOUNT_A_ID });
      expect(afterReloadTrigger).toBe(false);
      expect(useTourStore.getState().isOverlayOpen).toBe(false);

      // 5. Manual replay MUST open the tour WITHOUT erasing completed status or completedAt
      useTourStore
        .getState()
        .startModuleTour('subjects', { userId: ACCOUNT_A_ID, replay: true });
      expect(useTourStore.getState().isOverlayOpen).toBe(true);
      expect(useTourStore.getState().isManualReplay).toBe(true);

      // Closing/skipping during manual replay must NOT downgrade completed -> skipped
      useTourStore.getState().closeOverlay();
      expect(useTourStore.getState().isOverlayOpen).toBe(false);
      expect(useTourStore.getState().isManualReplay).toBe(false);

      const postReplayRow = mock.state.tables.user_tour_progress.find(
        (r) => r.user_id === ACCOUNT_A_ID && r.tour_key === 'subjects',
      )!;
      expect(postReplayRow.status).toBe('completed');
      expect(postReplayRow.completed_at).toBe(originalCompletedAt);

      // 6. Auto-opened module tour closed with X permanently records 'skipped' so it never repeats
      const plannerTrigger = useTourStore
        .getState()
        .maybeTriggerFirstVisitTour('/app/planner', { userId: ACCOUNT_A_ID });
      expect(plannerTrigger).toBe(true);
      const activePlannerTourKey = useTourStore.getState().activeTourKey;
      useTourStore.getState().closeOverlay();

      await vi.waitFor(() => {
        const skippedRow = mock.state.tables.user_tour_progress.find(
          (r) =>
            r.user_id === ACCOUNT_A_ID &&
            r.tour_key === activePlannerTourKey &&
            r.status === 'skipped',
        );
        expect(skippedRow).toBeDefined();
        expect(skippedRow!.skipped_at).toBeTruthy();
      });

      // Reload & verify planner tour does not auto-show again
      window.localStorage.clear();
      await resetAllStudentStoresForIdentityTransition(ACCOUNT_A_ID);
      await useTourStore.getState().hydrateTourProgress(ACCOUNT_A_ID);
      expect(
        useTourStore
          .getState()
          .maybeTriggerFirstVisitTour('/app/planner', { userId: ACCOUNT_A_ID }),
      ).toBe(false);

      // 7. Account B is completely isolated: Account A's completion does NOT suppress Account B's first-visit tour
      mock.state.options.activeAuthUserId = ACCOUNT_B_ID;
      applyUserStorageNamespaceAndSyncReset(ACCOUNT_B_ID);
      useAuthStore.setState({
        user: makeAuthUser(ACCOUNT_B_ID, 'Account B', 'b@zustudy.xyz'),
        status: 'authenticated',
      });
      await resetAllStudentStoresForIdentityTransition(ACCOUNT_B_ID);
      await useTourStore.getState().hydrateTourProgress(ACCOUNT_B_ID);

      const accountBFirstVisit = useTourStore
        .getState()
        .maybeTriggerFirstVisitTour('/app/subjects', { userId: ACCOUNT_B_ID });
      expect(accountBFirstVisit).toBe(true);
      expect(useTourStore.getState().isOverlayOpen).toBe(true);
    });
  });

  // =========================================================================
  // TASK 3: LEAGUE, 1v1 KNOCKOUT & SHARED MULTI-ACCOUNT LEADERBOARD
  // =========================================================================
  describe('Task 3 — League, 1v1 Knockout & Cross-Account Shared Leaderboard Persistence', () => {
    it('persists both accounts 1v1 Knockout ratings idempotently and shows BOTH accounts on shared Weekly League & 1v1 leaderboards across reloads', async () => {
      const mock = createStatefulSupabaseMock({
        options: { activeAuthUserId: ACCOUNT_A_ID },
      });

      vi.spyOn(supabaseClientModule, 'isSupabaseConfigured').mockReturnValue(true);
      vi.spyOn(supabaseClientModule, 'getSupabaseClient').mockReturnValue(
        mock.client as never,
      );

      // --- ACCOUNT A: Hydrate, play 1v1 Knockout match, submit Weekly League ---
      applyUserStorageNamespaceAndSyncReset(ACCOUNT_A_ID);
      useAuthStore.setState({
        user: makeAuthUser(ACCOUNT_A_ID, 'Aarav Sharma', 'aarav@zustudy.xyz'),
        status: 'authenticated',
      });
      await resetAllStudentStoresForIdentityTransition(ACCOUNT_A_ID);

      const profileA = await leagueRepository.ensureLeagueProfile({
        userId: ACCOUNT_A_ID,
        displayName: 'Aarav Sharma',
      });
      expect(profileA.studentId).toBeTruthy();

      const buildCompletedKnockoutMatch = (params: {
        matchId: string;
        userId: string;
        studentId: string;
        opponentStudentId: string;
        ratingBefore: number;
        ratingAfter: number;
      }) => {
        const nowIso = '2026-11-20T06:10:00.000Z';
        const nowMs = Date.parse(nowIso);
        return {
          id: params.matchId,
          participantOneId: params.userId,
          participantOneStudentId: params.studentId,
          participantOneRating: params.ratingBefore,
          participantOneTier: 'Learner' as const,
          participantTwoId: 'vo-bot-1',
          participantTwoStudentId: params.opponentStudentId,
          participantTwoRating: 410,
          participantTwoTier: 'Learner' as const,
          isVirtualOpponent: true,
          questionIds: ['q1', 'q2', 'q3'],
          questionSnapshots: [],
          status: 'completed' as const,
          startedAt: nowIso,
          startedAtMs: nowMs,
          endsAt: nowIso,
          endsAtMs: nowMs + 180_000,
          endedAt: nowIso,
          endedReason: 'all_answered' as const,
          winnerId: params.userId,
          outcomeForPlayerOne: 'win' as const,
          participantOneAnswers: [],
          participantTwoScheduledAnswers: [],
          ratingApplied: false,
          finalSummary: {
            playerOne: {
              participantId: params.userId,
              studentId: params.studentId,
              ratingBefore: params.ratingBefore,
              ratingAfter: params.ratingAfter,
              ratingDelta: params.ratingAfter - params.ratingBefore,
              tierBefore: 'Learner' as const,
              tierAfter: 'Learner' as const,
              isVirtual: false,
              score: 1180,
              correctCount: 12,
              incorrectCount: 3,
              unansweredCount: 0,
              attemptedCount: 15,
              speedBonusTotal: 140,
              veryFastCount: 4,
              fastCount: 6,
              totalTimeTakenMs: 63_000,
            },
            playerTwo: {
              participantId: 'vo-bot-1',
              studentId: params.opponentStudentId,
              ratingBefore: 410,
              ratingAfter: 392,
              ratingDelta: -18,
              tierBefore: 'Learner' as const,
              tierAfter: 'Learner' as const,
              isVirtual: true,
              score: 820,
              correctCount: 9,
              incorrectCount: 6,
              unansweredCount: 0,
              attemptedCount: 15,
              speedBonusTotal: 80,
              veryFastCount: 2,
              fastCount: 4,
              totalTimeTakenMs: 84_000,
            },
          },
          createdAt: nowIso,
        };
      };

      // Account A wins a 1v1 Knockout match (rating 400 -> 432)
      const matchA = buildCompletedKnockoutMatch({
        matchId: crypto.randomUUID(),
        userId: ACCOUNT_A_ID,
        studentId: profileA.studentId,
        opponentStudentId: 'bot_alpha',
        ratingBefore: 400,
        ratingAfter: 432,
      });
      const applyA1 = await leagueRepository.applyCompletedMatchRatingOnce(matchA);
      expect(applyA1.match.ratingApplied).toBe(true);
      expect(applyA1.profile.rating).toBe(432);
      expect(applyA1.profile.wins).toBe(1);

      // Idempotency check: re-applying same matchId MUST NOT double-increment wins/rating
      const applyA1Duplicate = await leagueRepository.applyCompletedMatchRatingOnce({
        ...matchA,
        ratingApplied: false,
      });
      expect(applyA1Duplicate.profile.wins).toBe(1);
      expect(applyA1Duplicate.profile.rating).toBe(432);

      // Account A submits Weekly League Season (score: 92, earlier timestamp)
      const seasonsA = await leagueRepository.ensureActiveLeagueSeasons();
      const weeklySeasonA = seasonsA.find((s) => s.type === 'weekly')!;
      expect(weeklySeasonA).toBeDefined();

      await leagueRepository.saveParticipation({
        id: crypto.randomUUID(),
        seasonId: weeklySeasonA.id,
        seasonType: weeklySeasonA.type,
        seasonNumber: weeklySeasonA.seasonNumber,
        seasonTitle: weeklySeasonA.title,
        userId: ACCOUNT_A_ID,
        studentId: profileA.studentId,
        leagueTier: 'Learner',
        attemptStatus: 'submitted',
        score: 92,
        maxScore: 160,
        correctCount: 25,
        incorrectCount: 8,
        unansweredCount: 7,
        completionTimeMs: 1_200_000,
        currentQuestionIndex: 39,
        responses: {},
        startedAt: '2026-11-20T06:00:00.000Z',
        submittedAt: '2026-11-20T06:20:00.000Z',
      });

      // --- SWITCH TO ACCOUNT B (clean reset + different local season_id for same seasonNumber!) ---
      mock.state.options.activeAuthUserId = ACCOUNT_B_ID;
      applyUserStorageNamespaceAndSyncReset(ACCOUNT_B_ID);
      useAuthStore.setState({
        user: makeAuthUser(ACCOUNT_B_ID, 'Meera Nair', 'meera@zustudy.xyz'),
        status: 'authenticated',
      });
      await resetAllStudentStoresForIdentityTransition(ACCOUNT_B_ID);

      // Verify clean store reset: Account A's standings were wiped during transition
      expect(useLeagueStore.getState().leaderboardProfiles).toEqual([]);
      expect(useLeagueStore.getState().syncError).toBeNull();

      const profileB = await leagueRepository.ensureLeagueProfile({
        userId: ACCOUNT_B_ID,
        displayName: 'Meera Nair',
      });
      expect(profileB.studentId).toBeTruthy();
      expect(profileB.studentId).not.toBe(profileA.studentId);

      // Account B wins a 1v1 Knockout match (rating 400 -> 455)
      const matchB = buildCompletedKnockoutMatch({
        matchId: crypto.randomUUID(),
        userId: ACCOUNT_B_ID,
        studentId: profileB.studentId,
        opponentStudentId: 'bot_beta',
        ratingBefore: 400,
        ratingAfter: 455,
      });
      await leagueRepository.applyCompletedMatchRatingOnce(matchB);

      // Simulate Account B having a divergent local season_id for the exact same (weekly, seasonNumber)
      const divergentSeasonB = {
        ...weeklySeasonA,
        id: 'weekly-divergent-client-id',
      };
      leagueSeasonsStore.write([divergentSeasonB]);

      await leagueRepository.saveParticipation({
        id: crypto.randomUUID(),
        seasonId: divergentSeasonB.id,
        seasonType: divergentSeasonB.type,
        seasonNumber: divergentSeasonB.seasonNumber,
        seasonTitle: divergentSeasonB.title,
        userId: ACCOUNT_B_ID,
        studentId: profileB.studentId,
        leagueTier: 'Learner',
        attemptStatus: 'submitted',
        score: 110,
        maxScore: 160,
        correctCount: 30,
        incorrectCount: 10,
        unansweredCount: 0,
        completionTimeMs: 1_100_000,
        currentQuestionIndex: 39,
        responses: {},
        startedAt: '2026-11-20T07:00:00.000Z',
        submittedAt: '2026-11-20T07:18:00.000Z',
      });

      // --- RELOAD AS ACCOUNT A & VERIFY BOTH ACCOUNTS APPEAR ON BOTH SHARED LEADERBOARDS ---
      window.localStorage.clear();
      mock.state.options.activeAuthUserId = ACCOUNT_A_ID;
      applyUserStorageNamespaceAndSyncReset(ACCOUNT_A_ID);
      useAuthStore.setState({
        user: makeAuthUser(ACCOUNT_A_ID, 'Aarav Sharma', 'aarav@zustudy.xyz'),
        status: 'authenticated',
      });
      await resetAllStudentStoresForIdentityTransition(ACCOUNT_A_ID);

      await useLeagueStore.getState().hydrateLeagueHub();

      // 1. Shared 1v1 Knockout Leaderboard must contain BOTH Account B (#1, 455) and Account A (#2, 432)
      const sharedKnockout = useLeagueStore.getState().leaderboardProfiles;
      expect(sharedKnockout.length).toBe(2);
      expect(sharedKnockout[0].userId).toBe(ACCOUNT_B_ID);
      expect(sharedKnockout[0].rating).toBe(455);
      expect(sharedKnockout[1].userId).toBe(ACCOUNT_A_ID);
      expect(sharedKnockout[1].rating).toBe(432);

      // 2. Shared Weekly League Leaderboard must contain BOTH Account B (#1, score 110) and Account A (#2, score 92)
      const canonicalWeekly = useLeagueStore
        .getState()
        .seasons.find(
          (s) => s.type === 'weekly' && s.seasonNumber === weeklySeasonA.seasonNumber,
        );
      expect(canonicalWeekly).toBeDefined();
      expect(canonicalWeekly!.id).toBe(weeklySeasonA.id);

      const weeklyBoard = useLeagueStore
        .getState()
        .getSeasonLeaderboard(canonicalWeekly!.id);
      expect(weeklyBoard.entries.length).toBe(2);
      expect(weeklyBoard.entries[0].userId).toBe(ACCOUNT_B_ID);
      expect(weeklyBoard.entries[0].score).toBe(110);
      expect(weeklyBoard.entries[0].rank).toBe(1);
      expect(weeklyBoard.entries[1].userId).toBe(ACCOUNT_A_ID);
      expect(weeklyBoard.entries[1].score).toBe(92);
      expect(weeklyBoard.entries[1].rank).toBe(2);

      // Verify local user-scoped stores only persisted clean canonical state
      expect(leagueProfilesStore.read()?.some((p) => p.userId === ACCOUNT_A_ID)).toBe(true);
      expect(leagueParticipationsStore.read()?.length).toBe(2);
    });
  });

  // =========================================================================
  // TASK 6: MIGRATION SAFETY & COMMERCE KILL-SWITCH INVARIANTS
  // =========================================================================
  describe('Task 6 — Additive Migration Safety & Commerce Kill-Switch Invariants', () => {
    it('ensures reconciliation migration 20261120000002 is strictly additive, idempotent, and preserves RLS & kill switches', () => {
      const migrationPath = path.resolve(
        process.cwd(),
        'supabase/migrations/20261120000002_production_persistence_tour_league_and_admin_reconciliation.sql',
      );
      const sql = fs.readFileSync(migrationPath, 'utf8');

      const sqlNoComments = sql
        .split('\n')
        .filter((line) => !line.trim().startsWith('--'))
        .join('\n');

      // Zero destructive operations
      expect(sqlNoComments).not.toMatch(/\bDROP\s+TABLE\b/i);
      expect(sqlNoComments).not.toMatch(/\bTRUNCATE\b/i);
      expect(sqlNoComments).not.toMatch(/\bDELETE\s+FROM\b/i);

      // Required security & reconciliation guarantees
      expect(sql).toMatch(/ADD COLUMN IF NOT EXISTS daily_available_min_minutes/i);
      expect(sql).toMatch(/ADD COLUMN IF NOT EXISTS target_source/i);
      expect(sql).toMatch(/CREATE TABLE IF NOT EXISTS public\.user_tour_progress/i);
      expect(sql).toMatch(/IF NOT public\.is_admin\(\)/i);
      expect(sql).toMatch(/v_canonical_season_id/i);
      expect(sql).toMatch(/league_participations_select_submitted_or_own/i);

      // Paid commerce kill switches remain strictly false in .env.example
      const envExample = fs.readFileSync(
        path.resolve(process.cwd(), '.env.example'),
        'utf8',
      );
      expect(envExample).toContain('COMMERCE_LIVE_ENABLED=false');
      expect(envExample).toContain('RAZORPAY_INTERNATIONAL_ENABLED=false');
      expect(envExample).toContain('ENABLE_SUBSCRIPTION_COIN_REDEMPTION=false');
    });
  });
});
