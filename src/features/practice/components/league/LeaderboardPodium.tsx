import { Award, Coins, Crown, Medal } from 'lucide-react';
import type { RankedLeagueStandingRow } from '@/services/league/leaguePracticeCompetitors';

export interface TopThreePrizeMap {
  1: number;
  2: number;
  3: number;
}

interface LeaderboardPodiumProps {
  entries: RankedLeagueStandingRow[];
  rewards: TopThreePrizeMap;
  language: 'en' | 'hi' | 'hinglish';
}

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'ST';
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function getPodiumCopy(language: 'en' | 'hi' | 'hinglish') {
  if (language === 'hi') {
    return {
      heading: 'शीर्ष 3 विजेता',
      ranks: { 1: 'प्रथम स्थान', 2: 'द्वितीय स्थान', 3: 'तृतीय स्थान' } as const,
      prizeLabel: 'पुरस्कार',
      scoreLabel: 'स्कोर',
      coinsUnit: 'Z-Coins',
      you: 'आप',
    };
  }
  return {
    heading: 'Top 3 Podium',
    ranks: { 1: '1st Place', 2: '2nd Place', 3: '3rd Place' } as const,
    prizeLabel: 'Prize',
    scoreLabel: 'Score',
    coinsUnit: 'Z-Coins',
    you: 'You',
  };
}

const RANK_THEME = {
  1: {
    gridPosition: 'col-span-2 order-1 sm:col-span-1 sm:order-2',
    cardSurface:
      'border-amber-400/55 dark:border-amber-400/40 bg-gradient-to-b from-amber-400/[0.16] via-amber-500/[0.05] to-surface dark:from-amber-400/[0.14] dark:via-amber-500/[0.04] dark:to-surface shadow-md shadow-amber-500/10',
    topBar: 'from-amber-300 via-yellow-400 to-amber-500',
    avatarBg: 'from-amber-400 via-amber-500 to-yellow-600',
    avatarRing: 'ring-2 ring-amber-400/80 ring-offset-2 ring-offset-surface',
    rankBadge: 'bg-amber-500 text-slate-950 shadow-sm',
    rankText: 'text-amber-700 dark:text-amber-300',
    prizeText: 'text-amber-700 dark:text-amber-300',
    divider: 'border-amber-500/20 dark:border-amber-400/20',
    iconColor: 'text-amber-500 dark:text-amber-300',
    desktopPadding: 'p-3.5 sm:px-5 sm:pt-6 sm:pb-5',
  },
  2: {
    gridPosition: 'col-span-1 order-2 sm:col-span-1 sm:order-1',
    cardSurface:
      'border-slate-300/80 dark:border-slate-500/45 bg-gradient-to-b from-slate-300/[0.22] via-slate-400/[0.06] to-surface dark:from-slate-300/[0.13] dark:via-slate-400/[0.04] dark:to-surface shadow-sm',
    topBar: 'from-slate-300 via-slate-200 to-slate-400 dark:from-slate-400 dark:via-slate-200 dark:to-slate-500',
    avatarBg: 'from-slate-400 via-slate-500 to-slate-600',
    avatarRing: 'ring-2 ring-slate-400/75 ring-offset-2 ring-offset-surface',
    rankBadge: 'bg-slate-600 text-white dark:bg-slate-200 dark:text-slate-950 shadow-sm',
    rankText: 'text-slate-700 dark:text-slate-200',
    prizeText: 'text-slate-700 dark:text-slate-200',
    divider: 'border-slate-400/25 dark:border-slate-500/25',
    iconColor: 'text-slate-500 dark:text-slate-300',
    desktopPadding: 'p-3 sm:px-4 sm:pt-5 sm:pb-4',
  },
  3: {
    gridPosition: 'col-span-1 order-3 sm:col-span-1 sm:order-3',
    cardSurface:
      'border-orange-400/50 dark:border-orange-400/35 bg-gradient-to-b from-orange-400/[0.15] via-orange-500/[0.05] to-surface dark:from-orange-400/[0.13] dark:via-orange-500/[0.04] dark:to-surface shadow-sm',
    topBar: 'from-orange-300 via-amber-600 to-orange-500',
    avatarBg: 'from-orange-400 via-amber-600 to-orange-700',
    avatarRing: 'ring-2 ring-orange-400/75 ring-offset-2 ring-offset-surface',
    rankBadge: 'bg-orange-600 text-white shadow-sm',
    rankText: 'text-orange-700 dark:text-orange-300',
    prizeText: 'text-orange-700 dark:text-orange-300',
    divider: 'border-orange-500/20 dark:border-orange-400/20',
    iconColor: 'text-orange-600 dark:text-orange-300',
    desktopPadding: 'p-3 sm:px-4 sm:pt-4 sm:pb-4',
  },
} as const;

export function LeaderboardPodium({
  entries,
  rewards,
  language,
}: LeaderboardPodiumProps) {
  const podiumEntries = entries.filter(
    (entry): entry is RankedLeagueStandingRow & { rank: 1 | 2 | 3 } =>
      entry.rank === 1 || entry.rank === 2 || entry.rank === 3,
  );

  if (podiumEntries.length === 0) return null;

  const copy = getPodiumCopy(language);

  return (
    <section
      aria-label={copy.heading}
      data-testid="leaderboard-top-three-podium"
      className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:items-end sm:gap-4"
    >
      {podiumEntries.map((entry) => {
        const rank = entry.rank;
        const theme = RANK_THEME[rank];
        const prizeAmount = rewards[rank];
        const isFirst = rank === 1;
        const RankIcon = rank === 1 ? Crown : rank === 2 ? Medal : Award;

        return (
          <article
            key={entry.userId}
            data-testid={`leaderboard-podium-rank-${rank}`}
            className={`relative overflow-hidden rounded-2xl border transition-transform duration-200 hover:-translate-y-0.5 motion-reduce:hover:translate-y-0 ${theme.gridPosition} ${theme.cardSurface} ${theme.desktopPadding}`}
          >
            {/* Subtle metallic top accent hairline */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r ${theme.topBar}`}
            />

            {isFirst ? (
              /* 1st Place: sleek horizontal card on mobile, elevated centered crown podium on sm+ */
              <div className="flex flex-col gap-3 sm:items-center sm:text-center">
                <div className="flex items-center gap-3.5 sm:flex-col sm:gap-2.5">
                  <div className="relative shrink-0 pt-2.5 sm:pt-3">
                    <Crown
                      aria-hidden="true"
                      className={`absolute left-1/2 top-0 size-4.5 -translate-x-1/2 sm:size-5 ${theme.iconColor}`}
                    />
                    <div
                      aria-hidden="true"
                      className={`grid size-13 sm:size-16 place-items-center rounded-full bg-gradient-to-br ${theme.avatarBg} ${theme.avatarRing} text-sm sm:text-lg font-black text-white`}
                    >
                      {getInitials(entry.name)}
                    </div>
                    <span
                      className={`absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-black leading-none tabular-nums ${theme.rankBadge}`}
                    >
                      #1
                    </span>
                  </div>

                  <div className="min-w-0 flex-1 sm:flex-none sm:pt-1">
                    <div className="flex items-center gap-1.5 sm:justify-center">
                      <span
                        className={`text-[11px] font-bold tracking-wide ${theme.rankText}`}
                      >
                        {copy.ranks[1]}
                      </span>
                      {entry.isCurrentUser && (
                        <>
                          <span aria-hidden="true" className="text-text-muted">
                            ·
                          </span>
                          <span className="text-[11px] font-bold text-primary">
                            {copy.you}
                          </span>
                        </>
                      )}
                    </div>
                    <h4 className="mt-0.5 truncate text-base font-black tracking-tight text-text-primary sm:text-lg">
                      {entry.name}
                    </h4>
                    <p className="truncate font-mono text-[11px] text-text-muted">
                      {entry.studentId}
                    </p>
                  </div>
                </div>

                <div
                  className={`flex items-center justify-between gap-3 border-t pt-2.5 sm:w-full sm:pt-3 ${theme.divider}`}
                >
                  <div className="min-w-0 text-left">
                    <p className="text-[10px] font-semibold text-text-muted">
                      {copy.prizeLabel}
                    </p>
                    <p
                      data-testid="leaderboard-podium-prize-1"
                      className={`mt-0.5 inline-flex items-center gap-1 text-sm sm:text-base font-black tabular-nums ${theme.prizeText}`}
                    >
                      <Coins className="size-3.5 sm:size-4 shrink-0" aria-hidden="true" />
                      <span>
                        {prizeAmount.toLocaleString()} {copy.coinsUnit}
                      </span>
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-[10px] font-semibold text-text-muted">
                      {copy.scoreLabel}
                    </p>
                    <p className="mt-0.5 text-base sm:text-lg font-black tabular-nums text-text-primary">
                      {entry.score}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              /* 2nd & 3rd Place: balanced side-by-side cards on mobile, classic podium flanks on sm+ */
              <div className="flex h-full flex-col items-center text-center">
                <div className="relative pt-1">
                  <div
                    aria-hidden="true"
                    className={`grid size-11 sm:size-13 place-items-center rounded-full bg-gradient-to-br ${theme.avatarBg} ${theme.avatarRing} text-xs sm:text-base font-black text-white`}
                  >
                    {getInitials(entry.name)}
                  </div>
                  <span
                    className={`absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-black leading-none tabular-nums ${theme.rankBadge}`}
                  >
                    #{rank}
                  </span>
                </div>

                <div className="mt-3 w-full min-w-0">
                  <div className="flex items-center justify-center gap-1">
                    <RankIcon
                      aria-hidden="true"
                      className={`size-3.5 shrink-0 ${theme.iconColor}`}
                    />
                    <span
                      className={`text-[11px] font-bold tracking-wide ${theme.rankText}`}
                    >
                      {copy.ranks[rank]}
                    </span>
                    {entry.isCurrentUser && (
                      <>
                        <span aria-hidden="true" className="text-text-muted">
                          ·
                        </span>
                        <span className="text-[11px] font-bold text-primary">
                          {copy.you}
                        </span>
                      </>
                    )}
                  </div>
                  <h4 className="mt-0.5 truncate text-xs sm:text-base font-bold tracking-tight text-text-primary">
                    {entry.name}
                  </h4>
                  <p className="truncate font-mono text-[10px] sm:text-[11px] text-text-muted">
                    {entry.studentId}
                  </p>
                </div>

                <div
                  className={`mt-2.5 flex w-full items-end justify-between gap-2 border-t pt-2.5 ${theme.divider}`}
                >
                  <div className="min-w-0 text-left">
                    <p className="text-[10px] font-semibold text-text-muted">
                      {copy.prizeLabel}
                    </p>
                    <p
                      data-testid={`leaderboard-podium-prize-${rank}`}
                      className={`mt-0.5 inline-flex items-center gap-1 text-xs sm:text-sm font-black tabular-nums whitespace-nowrap ${theme.prizeText}`}
                    >
                      <Coins className="size-3 sm:size-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {prizeAmount.toLocaleString()} {copy.coinsUnit}
                      </span>
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-[10px] font-semibold text-text-muted">
                      {copy.scoreLabel}
                    </p>
                    <p className="mt-0.5 text-sm sm:text-base font-black tabular-nums text-text-primary">
                      {entry.score}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </article>
        );
      })}
    </section>
  );
}
