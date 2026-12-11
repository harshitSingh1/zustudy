import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ZustudyLeagueView } from '@/features/practice/components/league/ZustudyLeagueView';

const { state } = vi.hoisted(() => ({ state: { current: {} as Record<string, unknown> } }));
vi.mock('@/store/useAuthStore', () => ({ useAuthStore: (select: (s: unknown) => unknown) => select({ user: null }) }));
vi.mock('@/services/league/leagueExamSecurity', () => ({ isSecureLeagueAvailable: () => false }));
vi.mock('@/services/commerce/commerceRepository', () => ({ commerceRepository: { getSnapshot: () => ({ leagueRewardSnapshots: {}, coinRewardConfigs: [] }) } }));
vi.mock('@/services/commerce/zcoinEngine', () => ({ buildSeasonRewardSnapshot: () => ({ rank1Coins: 0, rank2Coins: 0, rank3To10Coins: 0 }) }));
vi.mock('@/services/league/leaguePracticeCompetitors', () => ({ mergeLeagueLeaderboardWithCompetitors: ({ realEntries }: { realEntries: unknown[] }) => realEntries }));
vi.mock('@/features/practice/components/league/LeaderboardPodium', () => ({ LeaderboardPodium: () => null }));
vi.mock('@/store/useLeagueStore', () => ({ useLeagueStore: (select: (s: unknown) => unknown) => select(state.current) }));
vi.mock('@/store/usePreferenceStore', () => ({ usePreferenceStore: (select: (s: unknown) => unknown) => select({ preference: { interfaceLanguage: 'en' } }) }));
vi.mock('@/services/questionBank/approvedCurriculum', () => ({ resolveEducationalContentLanguage: () => 'en' }));
vi.mock('@/features/practice/components/league/LeagueArtwork3D', () => ({ LeagueChampionshipTrophy3D: () => null, LeagueTierCrest3D: () => null }));

const entry = (rank: number, isCurrentUser: boolean) => ({ rank, isCurrentUser, isGenerated: false, name: 'Student', userId: isCurrentUser ? 'me' : 'other', studentId: isCurrentUser ? 'my-student-id' : 'other-student', leagueTier: 'Learner', score: 20, correctCount: 20, completionTimeMs: 60000 });

describe('League rank shortcut', () => {
  beforeEach(() => {
    state.current = {
      profile: { userId: 'me' }, leaderboardProfiles: [], participations: [],
      seasons: [{ id: 'weekly', type: 'weekly', status: 'scheduled' }, { id: 'biweekly', type: 'biweekly', status: 'scheduled' }],
      seasonAvailability: {}, refreshSharedLeaderboards: vi.fn(),
      getSeasonLeaderboard: (id: string) => ({ entries: id === 'weekly' ? [entry(1, false), entry(27, true)] : [entry(6, true)] }),
    };
  });

  it('pins the actual rank immediately below the table header and changes with the selected season', () => {
    render(<MemoryRouter><ZustudyLeagueView /></MemoryRouter>);
    const banner = screen.getByTestId('leaderboard-current-user-banner');
    expect(banner).toHaveTextContent('#27');
    const leaderboard = screen.getByTestId('zustudy-league-leaderboard-card');
    expect(leaderboard).toContainElement(banner);
    const table = within(leaderboard).getByRole('table');
    expect(within(table).getAllByRole('row')[1]).toBe(banner);
    expect(banner.parentElement?.tagName).toBe('TBODY');
    expect(screen.getByTestId('zustudy-league-view').firstElementChild).not.toBe(banner);
    expect(banner.compareDocumentPosition(screen.getByTestId('leaderboard-row-my-student-id')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    fireEvent.click(screen.getByTestId('leaderboard-tab-biweekly'));
    expect(banner).toHaveTextContent('#6');
    expect(banner).toHaveTextContent('Your Biweekly League Rank');
  });

  it('does not invent a rank for someone without a submitted season entry', () => {
    state.current.getSeasonLeaderboard = () => ({ entries: [entry(1, false)] });
    render(<MemoryRouter><ZustudyLeagueView /></MemoryRouter>);
    expect(screen.queryByTestId('leaderboard-current-user-banner')).not.toBeInTheDocument();
  });

  it('never pins a generated competitor as the logged-in student', () => {
    state.current.getSeasonLeaderboard = () => ({ entries: [{ ...entry(1, true), isGenerated: true }] });
    render(<MemoryRouter><ZustudyLeagueView /></MemoryRouter>);
    expect(screen.queryByTestId('leaderboard-current-user-banner')).not.toBeInTheDocument();
  });
});
