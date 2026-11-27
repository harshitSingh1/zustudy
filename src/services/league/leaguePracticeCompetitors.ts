import type {
  ZustudyLeagueLeaderboardEntry,
  ZustudyLeagueSeasonRecord,
} from '@/types/league';

export const GENERATED_LEAGUE_COMPETITOR_PREFIX = 'competitor:';

const GENERATED_USER_ID_PREFIXES = [
  'competitor:',
  'practice:',
  'bot_',
  'virtual_',
] as const;

export interface LeaguePracticeCompetitor {
  studentId: string;
  displayName: string;
  score: number;
  completionTimeMs: number;
}

export interface RankedLeagueStandingRow {
  rank: number;
  userId: string;
  studentId: string;
  name: string;
  score: number;
  completionTimeMs: number;
  submittedAt: string | null;
  isCurrentUser: boolean;
  isGenerated: boolean;
}

export function isGeneratedLeagueCompetitorId(userId: string): boolean {
  return GENERATED_USER_ID_PREFIXES.some((prefix) => userId.startsWith(prefix));
}

export function isLeagueRewardEligible(
  entry: {
    userId: string;
    isGenerated?: boolean;
    emailVerified?: boolean;
  },
  options?: {
    requireVerifiedEmail?: boolean;
  },
): boolean {
  if (entry.isGenerated || isGeneratedLeagueCompetitorId(entry.userId)) {
    return false;
  }
  if (entry.emailVerified === false) {
    return false;
  }
  if (options?.requireVerifiedEmail && entry.emailVerified !== true) {
    return false;
  }
  return true;
}

/**
 * Generates 50 deterministic season-specific league competitors who participate
 * in the live season ranking alongside real players.
 * Generated competitors are never eligible for top-rank Z-Coin rewards.
 */
export function buildLeaguePracticeCompetitors(
  season: Pick<ZustudyLeagueSeasonRecord, 'id' | 'type' | 'seasonNumber'>,
): LeaguePracticeCompetitor[] {
  let seed = 2166136261;
  for (const ch of season.id) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619);
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
  const first = [
    'Aarav', 'Riya', 'Sonu', 'Meera', 'Arjun', 'Ananya', 'Kunal', 'Isha', 'Rohan', 'Kavya',
    'Nikhil', 'Neha', 'Aditya', 'Diya', 'Sahil', 'Sanya', 'Vivek', 'Aditi', 'Rahul', 'Priya',
    'Kabir', 'Tara', 'Dev', 'Simran', 'Yash',
  ];
  const last = [
    'Kumar', 'Sharma', 'Patel', 'Singh', 'Verma', 'Gupta', 'Joshi', 'Das', 'Rao', 'Mehta',
    'Jain', 'Yadav', 'Shah', 'Saxena', 'Nair', 'Roy', 'Mishra', 'Saini', 'Bansal', 'Seth',
  ];
  return Array.from({ length: 50 }, (_, i) => {
    const displayName =
      first[Math.floor(random() * first.length)] +
      ' ' +
      last[Math.floor(random() * last.length)];
    const score = 30 + Math.floor(random() * 81) / 2;
    const suffix = String(
      (season.seasonNumber * 2 + (season.type === 'weekly' ? 0 : 1)) * 100 + i + 1,
    );
    return {
      studentId: displayName.toLowerCase().replace(/ /g, '') + suffix,
      displayName,
      score,
      completionTimeMs: 300000 + Math.floor(random() * 1500000),
    };
  }).sort(
    (a, b) =>
      b.score - a.score ||
      a.completionTimeMs - b.completionTimeMs ||
      a.studentId.localeCompare(b.studentId),
  );
}

/**
 * Merges real submitted entries with the 50 generated season competitors into a
 * single unified ranked leaderboard (#1, #2, #3, ...).
 */
export function mergeLeagueLeaderboardWithCompetitors(params: {
  season: Pick<ZustudyLeagueSeasonRecord, 'id' | 'type' | 'seasonNumber' | 'status'> | null;
  realEntries: readonly ZustudyLeagueLeaderboardEntry[];
  displayNames?: Record<string, string>;
  currentUserName?: string | null;
}): RankedLeagueStandingRow[] {
  const { season, realEntries, displayNames = {}, currentUserName } = params;
  const includeGenerated =
    season !== null &&
    (season.status === 'active' || season.status === 'completed');
  const generatedCompetitors = includeGenerated
    ? buildLeaguePracticeCompetitors(season)
    : [];

  const combined: Omit<RankedLeagueStandingRow, 'rank'>[] = [
    ...realEntries.map((entry) => ({
      userId: entry.userId,
      studentId: entry.studentId,
      name:
        displayNames[entry.userId] ||
        (entry.isCurrentUser ? currentUserName : null) ||
        'Student',
      score: entry.score,
      completionTimeMs: entry.completionTimeMs,
      submittedAt: entry.submittedAt,
      isCurrentUser: entry.isCurrentUser,
      isGenerated: false,
    })),
    ...generatedCompetitors.map((comp) => ({
      userId: `${GENERATED_LEAGUE_COMPETITOR_PREFIX}${comp.studentId}`,
      studentId: comp.studentId,
      name: comp.displayName,
      score: comp.score,
      completionTimeMs: comp.completionTimeMs,
      submittedAt: null,
      isCurrentUser: false,
      isGenerated: true,
    })),
  ];

  combined.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.submittedAt && b.submittedAt) {
      const timeDiff = Date.parse(a.submittedAt) - Date.parse(b.submittedAt);
      if (timeDiff !== 0) return timeDiff;
    }
    if (a.completionTimeMs !== b.completionTimeMs) {
      return a.completionTimeMs - b.completionTimeMs;
    }
    return a.studentId.localeCompare(b.studentId);
  });

  return combined.map((row, index) => ({
    ...row,
    rank: index + 1,
  }));
}
