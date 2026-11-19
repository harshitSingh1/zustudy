import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { ProFeatureDialog } from '@/components/membership/ProFeatureDialog';
import { communityRepository } from '@/features/community/repositories/communityRepository';
import { AvatarStudioPage } from '@/features/gamification/pages/AvatarStudioPage';
import { SettingsPage } from '@/features/gamification/pages/SettingsPage';
import { PlanGenerationSection } from '@/features/planner/components/PlanGenerationSection';
import { AdvancedProgressAnalyticsSection } from '@/features/timetable/components/AdvancedProgressAnalyticsSection';
import {
  evaluatePlannerHorizonAccess,
  evaluateStudyRoomCreationAccess,
  resolveEffectiveTierFromRecord,
  selectEntitledTopicQuestions,
} from '@/services/membership/entitlementService';
import {
  createDefaultAvatarConfig,
  hasProAvatarCosmeticsInConfig,
  isProAvatarCosmeticOption,
} from '@/services/gamification/rewardEngine';
import { useGamificationStore } from '@/store/useGamificationStore';
import { useIqArenaStore } from '@/store/useIqArenaStore';
import { useMembershipStore } from '@/store/useMembershipStore';
import { usePlannerStore } from '@/store/usePlannerStore';
interface MockTopicQuestion {
  id: string;
  subjectKey: string;
  topicKey: string;
  subjectId: string;
  topicId: string;
  questionNumber: number;
  difficulty: 'easy' | 'medium' | 'hard';
  status: string;
  version: number;
  stem: { en: string; hi: string; hinglish: string };
  options: Array<{ id: string; text: { en: string; hi: string; hinglish: string } }>;
  correctOptionId: string;
  explanation: { en: string; hi: string; hinglish: string };
  conceptTag: string;
  numericHighlight: boolean;
  createdAt: string;
  updatedAt: string;
}

function createFiftyMockTopicQuestions(
  topicId = 'topic-electrostatics',
): MockTopicQuestion[] {
  const difficulties: Array<'easy' | 'medium' | 'hard'> = [
    ...Array<'easy'>(15).fill('easy'),
    ...Array<'medium'>(20).fill('medium'),
    ...Array<'hard'>(15).fill('hard'),
  ];

  return difficulties.map((difficulty, idx) => {
    const num = idx + 1;
    return {
      id: `${topicId}-q-${String(num).padStart(2, '0')}`,
      subjectKey: 'physics',
      topicKey: 'Electrostatics',
      subjectId: 'subj-physics',
      topicId,
      questionNumber: num,
      difficulty,
      status: 'published',
      version: 1,
      stem: {
        en: `Question ${num} stem`,
        hi: `प्रश्न ${num}`,
        hinglish: `Question ${num} stem`,
      },
      options: [
        { id: 'A', text: { en: 'Option A', hi: 'विकल्प A', hinglish: 'Option A' } },
        { id: 'B', text: { en: 'Option B', hi: 'विकल्प B', hinglish: 'Option B' } },
        { id: 'C', text: { en: 'Option C', hi: 'विकल्प C', hinglish: 'Option C' } },
        { id: 'D', text: { en: 'Option D', hi: 'विकल्प D', hinglish: 'Option D' } },
      ],
      correctOptionId: 'A',
      explanation: {
        en: `Explanation ${num}`,
        hi: `व्याख्या ${num}`,
        hinglish: `Explanation ${num}`,
      },
      conceptTag: 'Coulomb Law',
      numericHighlight: false,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
  });
}

describe('ZUSTUDY 2.0 Part 1 - Free vs Pro Membership Architecture & Access Controls', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useMembershipStore.getState().setDevOverrideTier(null);
    useMembershipStore.getState().resetMembershipToGuest();
    useMembershipStore.getState().closeProFeatureDialog();
  });

  describe('1. Centralized Membership & Entitlement Resolution', () => {
    it('defaults to Free tier when no membership record exists', () => {
      const resolved = resolveEffectiveTierFromRecord(null);
      expect(resolved).toBe('free');
    });

    it('resolves Pro tier for active or grace_period Pro record with future expiry', () => {
      const futureIso = new Date(Date.now() + 7 * 86_400_000).toISOString();
      const resolved = resolveEffectiveTierFromRecord(
        {
          userId: 'user-1',
          tier: 'pro',
          status: 'active',
          startedAt: '2026-01-01T00:00:00.000Z',
          expiresAt: futureIso,
          source: 'manual_grant',
        },
        Date.now(),
      );
      expect(resolved).toBe('pro');
    });

    it('safely downgrades to Free when a Pro record is expired or cancelled', () => {
      const pastIso = new Date(Date.now() - 86_400_000).toISOString();
      const resolved = resolveEffectiveTierFromRecord(
        {
          userId: 'user-1',
          tier: 'pro',
          status: 'active',
          startedAt: '2025-01-01T00:00:00.000Z',
          expiresAt: pastIso,
          source: 'manual_grant',
        },
        Date.now(),
      );
      expect(resolved).toBe('free');
    });

    it('supports development tier switching in useMembershipStore', () => {
      expect(useMembershipStore.getState().isPro()).toBe(false);
      useMembershipStore.getState().setDevOverrideTier('pro');
      expect(useMembershipStore.getState().isPro()).toBe(true);
      expect(
        useMembershipStore.getState().entitlements.policy.maxQuestionsPerTopic,
      ).toBe(50);

      useMembershipStore.getState().setDevOverrideTier('free');
      expect(useMembershipStore.getState().isPro()).toBe(false);
      expect(
        useMembershipStore.getState().entitlements.policy.maxQuestionsPerTopic,
      ).toBe(25);
    });
  });

  describe('2. Question Bank & Topic Quizzes (25 Free vs 50 Pro)', () => {
    it('selects an exact, deterministic, difficulty-balanced 25-question subset for Free users and all 50 for Pro users', () => {
      const all50 = createFiftyMockTopicQuestions();

      const freeSetA = selectEntitledTopicQuestions(all50, 'free');
      const freeSetB = selectEntitledTopicQuestions(
        [...all50].reverse(),
        'free',
      );
      const proSet = selectEntitledTopicQuestions(all50, 'pro');

      expect(freeSetA).toHaveLength(25);
      expect(proSet).toHaveLength(50);

      // Deterministic across reloads and input ordering
      expect(freeSetA.map((q) => q.id)).toEqual(freeSetB.map((q) => q.id));

      // Difficulty balance across Easy, Medium, Hard
      const counts = freeSetA.reduce(
        (acc, q) => {
          acc[q.difficulty] += 1;
          return acc;
        },
        { easy: 0, medium: 0, hard: 0 },
      );
      expect(counts.easy).toBeGreaterThanOrEqual(7);
      expect(counts.medium).toBeGreaterThanOrEqual(9);
      expect(counts.hard).toBeGreaterThanOrEqual(7);
      expect(counts.easy + counts.medium + counts.hard).toBe(25);
    });
  });

  describe('3. Study Planner Horizons (Free: Today/Tomorrow/7d; Pro: 14d/1m/Custom)', () => {
    it('enforces horizon access rules in evaluatePlannerHorizonAccess and usePlannerStore', () => {
      expect(
        evaluatePlannerHorizonAccess({ horizon: 'today', tier: 'free' }).allowed,
      ).toBe(true);
      expect(
        evaluatePlannerHorizonAccess({ horizon: 'tomorrow', tier: 'free' })
          .allowed,
      ).toBe(true);
      expect(
        evaluatePlannerHorizonAccess({ horizon: 'next_7_days', tier: 'free' })
          .allowed,
      ).toBe(true);

      expect(
        evaluatePlannerHorizonAccess({ horizon: 'next_14_days', tier: 'free' })
          .allowed,
      ).toBe(false);
      expect(
        evaluatePlannerHorizonAccess({ horizon: 'one_month', tier: 'free' })
          .allowed,
      ).toBe(false);
      expect(
        evaluatePlannerHorizonAccess({ horizon: 'custom', tier: 'free' })
          .allowed,
      ).toBe(false);

      expect(
        evaluatePlannerHorizonAccess({ horizon: 'next_14_days', tier: 'pro' })
          .allowed,
      ).toBe(true);
      expect(
        evaluatePlannerHorizonAccess({ horizon: 'one_month', tier: 'pro' })
          .allowed,
      ).toBe(true);
      expect(
        evaluatePlannerHorizonAccess({ horizon: 'custom', tier: 'pro' }).allowed,
      ).toBe(true);

      // Attempting to select a Pro horizon as a Free user opens ProFeatureDialog and keeps preset unchanged
      useMembershipStore.getState().setDevOverrideTier('free');
      usePlannerStore.getState().setHorizonPreset('today');
      usePlannerStore.getState().setHorizonPreset('next_14_days');

      expect(usePlannerStore.getState().requestDraft.horizonPreset).toBe(
        'today',
      );
      expect(useMembershipStore.getState().activeDialogFeature).toBe(
        'extended_study_planner',
      );

      // Switching to Pro allows 14-day and 1-month presets
      useMembershipStore.getState().closeProFeatureDialog();
      useMembershipStore.getState().setDevOverrideTier('pro');
      usePlannerStore.getState().setHorizonPreset('next_14_days');
      expect(usePlannerStore.getState().requestDraft.horizonPreset).toBe(
        'next_14_days',
      );
    });

    it('renders all 6 horizon presets in PlanGenerationSection with Pro badges for Free users', () => {
      useMembershipStore.getState().setDevOverrideTier('free');
      const state = usePlannerStore.getState();
      render(
        <MemoryRouter>
          <PlanGenerationSection
            requestDraft={state.requestDraft}
            subjectsWithMetrics={[]}
            priorityBreakdowns={[]}
            savedOccurrences={[]}
            proposedPlan={null}
            onUpdateDraft={state.updateRequestDraft}
            onSelectHorizonPreset={state.setHorizonPreset}
            onGeneratePreview={state.generatePreviewPlan}
            onToggleSessionSelection={state.toggleProposedSessionSelection}
            onRemoveSession={state.removeProposedSession}
            onToggleSessionLock={state.toggleProposedSessionLock}
            onUpdateSessionTime={state.updateProposedSessionTime}
            onExcludeSubjectFromPreview={() => {}}
            onAcceptPlan={async () => {}}
            onRejectPlan={state.rejectProposedPlan}
          />
        </MemoryRouter>,
      );

      expect(screen.getByTestId('horizon-preset-today')).toBeInTheDocument();
      expect(screen.getByTestId('horizon-preset-tomorrow')).toBeInTheDocument();
      expect(
        screen.getByTestId('horizon-preset-next_7_days'),
      ).toBeInTheDocument();
      expect(
        screen.getByTestId('horizon-preset-next_14_days'),
      ).toBeInTheDocument();
      expect(
        screen.getByTestId('horizon-preset-one_month'),
      ).toBeInTheDocument();
      expect(screen.getByTestId('horizon-preset-custom')).toBeInTheDocument();

      fireEvent.click(screen.getByTestId('horizon-preset-next_14_days'));
      expect(useMembershipStore.getState().activeDialogFeature).toBe(
        'extended_study_planner',
      );
    });
  });

  describe('4. Speed Math Sprint Endless Survival (Pro-only)', () => {
    it('blocks Endless Survival for Free users and opens ProFeatureDialog while keeping Time Attack free', () => {
      useMembershipStore.getState().setDevOverrideTier('free');
      useIqArenaStore.setState({
        selectedSpeedMathMode: 'time_attack',
        activeActivity: undefined,
      });

      useIqArenaStore.getState().setSelectedSpeedMathMode('endless_survival');
      expect(useIqArenaStore.getState().selectedSpeedMathMode).toBe(
        'time_attack',
      );
      expect(useMembershipStore.getState().activeDialogFeature).toBe(
        'endless_survival',
      );

      // Pro users can select Endless Survival
      useMembershipStore.getState().closeProFeatureDialog();
      useMembershipStore.getState().setDevOverrideTier('pro');
      useIqArenaStore.getState().setSelectedSpeedMathMode('endless_survival');
      expect(useIqArenaStore.getState().selectedSpeedMathMode).toBe(
        'endless_survival',
      );
    });
  });

  describe('5. Study Rooms (Free: 1 Public Room + Grandfathered Private Rooms; Pro: up to 5 Rooms)', () => {
    it('enforces Free 1-public-room quota, blocks Free private room creation, and allows Pro up to 5 public/private rooms', () => {
      const ownerId = 'student-room-tester';

      // Unit-level quota evaluation
      expect(
        evaluateStudyRoomCreationAccess({
          tier: 'free',
          requestedPrivacy: 'private',
          existingOwnedRooms: [],
        }).allowed,
      ).toBe(false);

      expect(
        evaluateStudyRoomCreationAccess({
          tier: 'free',
          requestedPrivacy: 'public',
          existingOwnedRooms: [],
        }).allowed,
      ).toBe(true);

      // Grandfathering: Free user with 1 legacy private room and 0 public rooms can still create their 1 public room
      expect(
        evaluateStudyRoomCreationAccess({
          tier: 'free',
          requestedPrivacy: 'public',
          existingOwnedRooms: [{ id: 'legacy-1', privacy: 'private' }],
        }).allowed,
      ).toBe(true);

      // Repository enforcement: Pro user creates a private room
      useMembershipStore.getState().setDevOverrideTier('pro');
      const { room: legacyPrivateRoom } = communityRepository.createRoom(
        ownerId,
        {
          name: 'Grandfathered Private Room',
          description: 'Private study room created while on Pro',
          subjectOrExam: 'Physics',
          roomType: 'private',
          visibility: 'private',
          accessPolicy: 'invite_only',
          maxParticipants: 8,
          sessionDurationMinutes: 60,
          focusDurationMinutes: 25,
          breakDurationMinutes: 5,
          chatEnabled: true,
        },
      );
      expect(legacyPrivateRoom.visibility).toBe('private');

      // Downgrade user to Free: existing private room remains accessible and editable!
      useMembershipStore.getState().setDevOverrideTier('free');
      const updatedLegacy = communityRepository.updateRoom(
        ownerId,
        legacyPrivateRoom.id,
        {
          name: 'Grandfathered Private Room Updated',
          description: 'Still accessible after downgrade',
          visibility: 'private',
        },
      );
      expect(updatedLegacy.visibility).toBe('private');
      expect(updatedLegacy.name).toBe('Grandfathered Private Room Updated');

      // Free user cannot create a new private room
      expect(() =>
        communityRepository.createRoom(ownerId, {
          name: 'Blocked Free Private Room',
          description: 'Should be blocked on Free plan',
          subjectOrExam: 'Chemistry',
          roomType: 'private',
          visibility: 'private',
          accessPolicy: 'invite_only',
          maxParticipants: 8,
          sessionDurationMinutes: 60,
          focusDurationMinutes: 25,
          breakDurationMinutes: 5,
          chatEnabled: true,
        }),
      ).toThrow(/Private Study Rooms/i);

      // Free user CAN create their 1 public room even while owning the grandfathered private room
      const { room: freePublicRoom } = communityRepository.createRoom(ownerId, {
        name: 'My 1 Free Public Room',
        description: 'Allowed 1 public room on Free plan',
        subjectOrExam: 'Mathematics',
        roomType: 'public',
        visibility: 'public',
        accessPolicy: 'open',
        maxParticipants: 12,
        sessionDurationMinutes: 60,
        focusDurationMinutes: 25,
        breakDurationMinutes: 5,
        chatEnabled: true,
      });
      expect(freePublicRoom.visibility).toBe('public');

      // Free user is blocked from creating a 2nd public room
      expect(() =>
        communityRepository.createRoom(ownerId, {
          name: 'Blocked 2nd Free Public Room',
          description: 'Should be blocked on Free plan',
          subjectOrExam: 'Biology',
          roomType: 'public',
          visibility: 'public',
          accessPolicy: 'open',
          maxParticipants: 12,
          sessionDurationMinutes: 60,
          focusDurationMinutes: 25,
          breakDurationMinutes: 5,
          chatEnabled: true,
        }),
      ).toThrow(/Free limit of 1 active Public Study Room/i);
    });
  });

  describe('6. Advanced Progress Analytics Section', () => {
    it('renders ProFeatureCard for Free users and full analytics cards for Pro users', () => {
      useMembershipStore.getState().setDevOverrideTier('free');
      const { unmount } = render(
        <AdvancedProgressAnalyticsSection
          occurrences={[]}
          subjects={[]}
          twelveMonthSummary={null}
        />,
      );
      expect(
        screen.getByTestId('advanced-analytics-locked-section'),
      ).toBeInTheDocument();
      unmount();

      useMembershipStore.getState().setDevOverrideTier('pro');
      render(
        <AdvancedProgressAnalyticsSection
          occurrences={[]}
          subjects={[]}
          twelveMonthSummary={null}
        />,
      );
      expect(
        screen.getByTestId('advanced-analytics-pro-section'),
      ).toBeInTheDocument();
    });
  });

  describe('7. Avatar Studio Pro Cosmetics & Settings Membership Switcher', () => {
    it('identifies Pro Collection avatar options and blocks Free users from saving Pro items while allowing live preview', async () => {
      const defaultAvatar = createDefaultAvatarConfig();
      expect(hasProAvatarCosmeticsInConfig(defaultAvatar)).toBe(false);
      expect(isProAvatarCosmeticOption('frameId', 'frame_cosmic_nebula')).toBe(
        true,
      );

      useMembershipStore.getState().setDevOverrideTier('free');
      const proAvatar = {
        ...defaultAvatar,
        frameId: 'frame_cosmic_nebula' as const,
      };
      expect(hasProAvatarCosmeticsInConfig(proAvatar)).toBe(true);

      const freeSaveResult =
        await useGamificationStore.getState().saveAvatarCustomization(proAvatar);
      expect(freeSaveResult.ok).toBe(false);
      expect(useMembershipStore.getState().activeDialogFeature).toBe(
        'pro_cosmetics',
      );

      // Pro users can save Pro Collection cosmetics
      useMembershipStore.getState().closeProFeatureDialog();
      useMembershipStore.getState().setDevOverrideTier('pro');
      const proSaveResult =
        await useGamificationStore.getState().saveAvatarCustomization(proAvatar);
      expect(proSaveResult.ok).toBe(true);
    });

    it('allows Free users to preview Pro cosmetics in AvatarStudioPage and displays the Pro preview banner', async () => {
      useMembershipStore.getState().setDevOverrideTier('free');
      render(
        <MemoryRouter>
          <AvatarStudioPage />
          <ProFeatureDialog />
        </MemoryRouter>,
      );

      // Open Appearance group and click a Pro hairstyle to preview
      fireEvent.click(screen.getByTestId('avatar-group-trigger-appearance'));
      const proHairBtn = await waitFor(() =>
        screen.getByTestId('avatar-opt-hairStyle-pro_cyber_fade'),
      );
      fireEvent.click(proHairBtn);

      expect(
        screen.getByTestId('avatar-pro-preview-banner'),
      ).toBeInTheDocument();

      // Clicking Save Avatar while previewing a Pro item opens the ProFeatureDialog
      fireEvent.click(screen.getByTestId('avatar-save-button'));
      await waitFor(() => {
        expect(screen.getByTestId('pro-feature-dialog')).toBeInTheDocument();
      });
    });

    it('renders Membership card and dev switcher in SettingsPage', () => {
      render(
        <MemoryRouter>
          <SettingsPage />
          <ProFeatureDialog />
        </MemoryRouter>,
      );

      expect(screen.getByTestId('settings-membership-card')).toBeInTheDocument();
      expect(
        screen.getByTestId('settings-current-plan-value'),
      ).toHaveTextContent(/ZUSTUDY Free/i);

      fireEvent.click(screen.getByTestId('dev-tier-override-pro'));
      expect(
        screen.getByTestId('settings-current-plan-value'),
      ).toHaveTextContent(/ZUSTUDY Pro/i);
    });
  });
});
