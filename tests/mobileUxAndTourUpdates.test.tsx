import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ZustudyLeagueView } from '@/features/practice/components/league/ZustudyLeagueView';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { SpeedMathConfigControls } from '@/features/progress/components/SpeedMathConfigControls';
import { SpeedMathSprintView } from '@/features/progress/components/SpeedMathSprintView';
import { ProgressDashboardPage } from '@/features/progress/pages/ProgressDashboardPage';
import { getIqArenaCopy } from '@/features/progress/components/iqArenaCopy';
import {
  getAvailableTourModules,
  isTourDisabledRoute,
  resolveRouteTourKey,
} from '@/features/tour/tourSteps';
import { ALL_MAIN_SPEED_MATH_TOPIC_IDS } from '@/services/iq-arena/engine/topicRegistry';
import { useIqArenaStore } from '@/store/useIqArenaStore';
import { useLeagueStore } from '@/store/useLeagueStore';
import { useTourStore } from '@/store/useTourStore';
import type { SpeedMathMainTopicId } from '@/types/iqArena';

describe('Mobile UX, Achievement Tour Removal & IQ Arena Speed Math Controls', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('Achievement page website tour removal', () => {
    const achievementRoutes = [
      '/app/gamification',
      '/app/gamification/achievements',
      '/app/gamification/badges',
      '/app/gamification/rewards',
      '/app/gamification/avatar',
      '/app/gamification/environments',
      '/app/achievements',
    ];

    it('marks all achievement routes as tour-disabled and returns null from resolveRouteTourKey', () => {
      for (const route of achievementRoutes) {
        expect(isTourDisabledRoute(route)).toBe(true);
        expect(resolveRouteTourKey(route, true, false)).toBeNull();
        expect(resolveRouteTourKey(route, true, true)).toBeNull();
      }
    });

    it('excludes achievement and gamification hub modules from available tour modules', () => {
      const moduleKeys = getAvailableTourModules(true).map((m) => m.tourKey);
      expect(moduleKeys).not.toContain('gamification_hub');
      expect(moduleKeys).not.toContain('achievements_badges');
      expect(moduleKeys).not.toContain('rewards_vault');
      expect(moduleKeys).not.toContain('avatar_studio');
    });

    it('never auto-triggers a first-visit tour on any achievement route', () => {
      const store = useTourStore.getState();
      store.resetAllTourState();

      for (const route of achievementRoutes) {
        const triggered = useTourStore.getState().maybeTriggerFirstVisitTour(route, {
          isAdmin: true,
          isDeferred: false,
        });
        expect(triggered).toBe(false);
        expect(useTourStore.getState().isOverlayOpen).toBe(false);
      }
    });
  });

  describe('IQ Arena Speed Math Sprint — Answer Format above Topics & Mobile Multiselect Dropdown', () => {
    it('renders Answer Format above Topics and toggles multiple topics via mobile multiselect dropdown', () => {
      let selectedTopics: SpeedMathMainTopicId[] = [...ALL_MAIN_SPEED_MATH_TOPIC_IDS];
      const onChangeFormat = vi.fn();
      const onToggleTopic = vi.fn((topicId: SpeedMathMainTopicId) => {
        selectedTopics = selectedTopics.includes(topicId)
          ? selectedTopics.filter((id) => id !== topicId)
          : [...selectedTopics, topicId];
      });
      const onResetTopics = vi.fn();

      const { rerender } = render(
        <SpeedMathConfigControls
          language="en"
          copy={getIqArenaCopy('en')}
          selectedAnswerFormat="numeric"
          onChangeAnswerFormat={onChangeFormat}
          selectedMainTopics={selectedTopics}
          onToggleMainTopic={onToggleTopic}
          onResetMainTopics={onResetTopics}
        />,
      );

      const formatSection = screen.getByTestId('speed-math-answer-format-section');
      const topicsSection = screen.getByTestId('speed-math-topics-section');
      // DOCUMENT_POSITION_FOLLOWING (4) confirms topicsSection follows formatSection
      expect(
        formatSection.compareDocumentPosition(topicsSection) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();

      const trigger = screen.getByTestId('speed-math-topics-dropdown-trigger');
      expect(trigger).toHaveAttribute('aria-expanded', 'false');

      fireEvent.click(trigger);
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getByTestId('speed-math-topics-dropdown-menu')).toBeInTheDocument();

      // Toggle two topics inside multiselect dropdown
      fireEvent.click(screen.getByTestId('speed-math-dropdown-topic-addition'));
      fireEvent.click(screen.getByTestId('speed-math-dropdown-topic-division'));
      expect(onToggleTopic).toHaveBeenCalledWith('addition');
      expect(onToggleTopic).toHaveBeenCalledWith('division');

      rerender(
        <SpeedMathConfigControls
          language="en"
          copy={getIqArenaCopy('en')}
          selectedAnswerFormat="mcq"
          onChangeAnswerFormat={onChangeFormat}
          selectedMainTopics={selectedTopics}
          onToggleMainTopic={onToggleTopic}
          onResetMainTopics={onResetTopics}
        />,
      );

      expect(screen.getByTestId('speed-math-dropdown-topic-addition')).toHaveAttribute(
        'aria-selected',
        'false',
      );
      expect(screen.getByTestId('speed-math-dropdown-topic-division')).toHaveAttribute(
        'aria-selected',
        'false',
      );
      expect(
        screen.getByTestId('speed-math-dropdown-topic-multiplication'),
      ).toHaveAttribute('aria-selected', 'true');
    });
  });

  describe('Live Season Leaderboard mobile responsiveness', () => {
    it('removes the Refresh button completely, renames Player to Name, and displays Top 3 podium with prize amounts', () => {
      const prevSeasons = useLeagueStore.getState().seasons;
      const now = Date.now();
      useLeagueStore.setState({
        seasons: [
          {
            id: 'weekly-season-test-47',
            timezone: 'UTC',
            difficultyDistribution: { easy: 0, medium: 0, hard: 0 },
            isLocked: true,
            createdBy: 'test-admin',
            type: 'weekly',
            seasonNumber: 47,
            title: 'Weekly League — Season 47',
            startAt: new Date(now - 86_400_000).toISOString(),
            endAt: new Date(now + 6 * 86_400_000).toISOString(),
            status: 'active',
            questionIds: [],
            questionSnapshots: [],
            createdAt: new Date(now - 86_400_000).toISOString(),
            updatedAt: new Date(now - 86_400_000).toISOString(),
          },
        ],
      });

      try {
        render(
          <MemoryRouter>
            <ZustudyLeagueView />
          </MemoryRouter>,
        );

        expect(screen.queryByTestId('leaderboard-refresh-btn')).not.toBeInTheDocument();

        const historyLink = screen.getByTestId('league-practice-history-link');
        expect(historyLink).toHaveAttribute('href', '/app/revision?tab=knockout');
        expect(historyLink.textContent).toContain('Mistakes');
        expect(historyLink.textContent).toContain('Revise Mistakes');
        expect(historyLink.textContent).not.toContain('History');

        const weeklyTab = screen.getByTestId('leaderboard-tab-weekly');
        const biweeklyTab = screen.getByTestId('leaderboard-tab-biweekly');
        expect(weeklyTab.textContent).toMatch(/Weekly\(\d+\)/);
        expect(biweeklyTab.textContent).toMatch(/Biweekly\(\d+\)/);

        // Column heading changed from Player to Name
        const columnHeaders = screen.getAllByRole('columnheader').map((th) => th.textContent?.trim());
        expect(columnHeaders).toContain('Name');
        expect(columnHeaders).not.toContain('Player');

        // Top 3 podium displays 1st, 2nd, 3rd ranking students with winning prize amounts
        expect(screen.getByTestId('leaderboard-top-three-podium')).toBeInTheDocument();
        expect(screen.getByTestId('leaderboard-podium-rank-1')).toBeInTheDocument();
        expect(screen.getByTestId('leaderboard-podium-rank-2')).toBeInTheDocument();
        expect(screen.getByTestId('leaderboard-podium-rank-3')).toBeInTheDocument();
        expect(screen.getByTestId('leaderboard-podium-prize-1').textContent).toContain('700 Z-Coins');
        expect(screen.getByTestId('leaderboard-podium-prize-2').textContent).toContain('300 Z-Coins');
        expect(screen.getByTestId('leaderboard-podium-prize-3').textContent).toContain('100 Z-Coins');

        // Top 3 rows also show winning prize amounts
        expect(screen.getByTestId('leaderboard-row-prize-1').textContent).toContain('700 Z-Coins');
        expect(screen.getByTestId('leaderboard-row-prize-2').textContent).toContain('300 Z-Coins');
        expect(screen.getByTestId('leaderboard-row-prize-3').textContent).toContain('100 Z-Coins');
      } finally {
        useLeagueStore.setState({ seasons: prevSeasons });
      }
    });
  });

  describe('IQ Arena Answer Format radios & sequential numeric keypad', () => {
    it('renders Numeric Input and Multiple Choice radio buttons directly below both Speed Math start buttons and syncs selection without launching', () => {
      useIqArenaStore.getState().setActiveActivity('hub');
      useIqArenaStore.getState().setSelectedAnswerFormat('numeric');
      render(
        <MemoryRouter>
          <ProgressDashboardPage />
        </MemoryRouter>,
      );

      const timeAttackBtn = screen.getByTestId('start-time-attack-btn');
      const timeAttackMcq = screen.getByTestId('time-attack-format-mcq');
      const timeAttackNumeric = screen.getByTestId('time-attack-format-numeric');
      const endlessBtn = screen.getByTestId('start-endless-survival-btn');
      const endlessMcq = screen.getByTestId('endless-survival-format-mcq');
      const endlessNumeric = screen.getByTestId('endless-survival-format-numeric');

      // Radio groups sit directly below each start button
      expect(
        timeAttackBtn.compareDocumentPosition(timeAttackNumeric) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      expect(
        endlessBtn.compareDocumentPosition(endlessNumeric) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();

      // Config panel below does not duplicate Answer Format
      expect(screen.queryByTestId('speed-math-answer-format-section')).not.toBeInTheDocument();

      // Clicking Multiple Choice radio syncs both cards without starting the game
      const timeAttackMcqRadio = timeAttackMcq.querySelector('input[type="radio"]') as HTMLInputElement;
      const endlessMcqRadio = endlessMcq.querySelector('input[type="radio"]') as HTMLInputElement;
      expect(timeAttackMcqRadio.checked).toBe(false);

      fireEvent.click(timeAttackMcqRadio);
      expect(timeAttackMcqRadio.checked).toBe(true);
      expect(endlessMcqRadio.checked).toBe(true);
      // Still on hub page (did not accidentally trigger panel click)
      expect(screen.getByTestId('start-time-attack-btn')).toBeInTheDocument();
    });

    it('displays digits sequentially (1, 2, 3, ..., 9, 0) on both mobile and desktop numeric keypads', () => {
      useIqArenaStore.getState().resetMainTopics();
      useIqArenaStore.getState().setSelectedSpeedMathMode('time_attack');
      useIqArenaStore.getState().setSelectedAnswerFormat('numeric');
      render(
        <MemoryRouter>
          <SpeedMathSprintView
            language="en"
            onBackToArena={vi.fn()}
          />
        </MemoryRouter>,
      );

      const mobileKeypad = screen.getByTestId('speed-math-mobile-keypad');
      const mobileDigits = Array.from(mobileKeypad.querySelectorAll('button'))
        .map((btn) => btn.textContent?.trim() ?? '')
        .filter((txt) => /^[0-9]$/.test(txt));
      expect(mobileDigits).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9', '0']);

      const desktopKeypad = screen.getByTestId('speed-math-desktop-keypad');
      const desktopDigits = Array.from(desktopKeypad.querySelectorAll('button'))
        .map((btn) => btn.textContent?.trim() ?? '')
        .filter((txt) => /^[0-9]$/.test(txt));
      expect(desktopDigits).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9', '0']);
    });
  });

  describe('Demo login removal', () => {
    it('never renders Explore ZUSTUDY demo or any demo login option on LoginPage', () => {
      render(
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>,
      );

      expect(screen.queryByText(/Explore ZUSTUDY demo/i)).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /demo/i })).not.toBeInTheDocument();
    });
  });
});
