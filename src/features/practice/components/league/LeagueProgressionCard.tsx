import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Swords, TrendingUp, Trophy } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ROUTES } from '@/lib/constants/routes';
import { getLeagueTierProgress } from '@/services/league/leagueRatingEngine';
import { useLeagueStore } from '@/store/useLeagueStore';
import { LeagueTierCrest3D } from './LeagueArtwork3D';

export function LeagueProgressionCard({
  compact = false,
  className = '',
}: {
  compact?: boolean;
  className?: string;
}) {
  const isHydrated = useLeagueStore((s) => s.isHydrated);
  const hydrateLeagueHub = useLeagueStore((s) => s.hydrateLeagueHub);
  const profile = useLeagueStore((s) => s.profile);
  const participations = useLeagueStore((s) => s.participations);

  const [graphFilter, setGraphFilter] = useState<'all' | 'weekly' | 'biweekly'>(
    'all',
  );

  useEffect(() => {
    if (!isHydrated) {
      void hydrateLeagueHub();
    }
  }, [isHydrated, hydrateLeagueHub]);

  if (!profile) {
    return null;
  }

  const tierProgress = getLeagueTierProgress(profile.rating);
  const totalMatchesPlayed = profile.wins + profile.losses + profile.draws;

  const submittedWeekly = participations
    .filter(
      (p) =>
        p.userId === profile.userId &&
        p.seasonType === 'weekly' &&
        p.attemptStatus === 'submitted',
    )
    .slice()
    .sort((a, b) =>
      (a.submittedAt ?? a.startedAt).localeCompare(b.submittedAt ?? b.startedAt),
    );
  const submittedBiweekly = participations
    .filter(
      (p) =>
        p.userId === profile.userId &&
        p.seasonType === 'biweekly' &&
        p.attemptStatus === 'submitted',
    )
    .slice()
    .sort((a, b) =>
      (a.submittedAt ?? a.startedAt).localeCompare(b.submittedAt ?? b.startedAt),
    );

  const weeklyTotalPoints = submittedWeekly.reduce(
    (acc, p) => acc + p.score,
    0,
  );
  const biweeklyTotalPoints = submittedBiweekly.reduce(
    (acc, p) => acc + p.score,
    0,
  );

  const hasLeagueGraphHistory =
    submittedWeekly.length > 0 || submittedBiweekly.length > 0;

  const weeklySeries = submittedWeekly.map((p, i) => ({
    label: `W${i + 1}`,
    value: p.score,
    type: 'weekly' as const,
    timestamp: p.submittedAt ?? p.startedAt,
  }));

  const biweeklySeries = submittedBiweekly.map((p, i) => ({
    label: `BW${i + 1}`,
    value: p.score,
    type: 'biweekly' as const,
    timestamp: p.submittedAt ?? p.startedAt,
  }));

  const activeSeries =
    graphFilter === 'weekly'
      ? weeklySeries
      : graphFilter === 'biweekly'
        ? biweeklySeries
        : [...weeklySeries, ...biweeklySeries].sort((a, b) =>
            a.timestamp.localeCompare(b.timestamp),
          );

  const minVal =
    activeSeries.length > 0
      ? Math.min(...activeSeries.map((d) => d.value), 0)
      : 0;
  const maxVal =
    activeSeries.length > 0
      ? Math.max(...activeSeries.map((d) => d.value), 100)
      : 100;
  const valRange = Math.max(20, maxVal - minVal);

  return (
    <Card
      className={`overflow-hidden border border-border bg-surface p-5 sm:p-6 shadow-sm space-y-5 ${className}`}
      data-testid="league-progression-card"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <LeagueTierCrest3D tier={profile.tier} size={46} />
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base sm:text-lg font-black tracking-tight text-text-primary">
                LEAGUE & COMPETITIVE STANDING
              </h3>
              <Badge
                variant="primary"
                data-testid="league-progression-tier-badge"
              >
                {profile.tier}
              </Badge>
            </div>
            <p className="text-xs text-text-secondary">
              Student ID:{' '}
              <strong
                className="font-mono text-text-primary"
                data-testid="league-progression-student-id"
              >
                {profile.studentId}
              </strong>{' '}
              • Separate competitive rating from XP
            </p>
          </div>
        </div>

        <Link to={ROUTES.practice}>
          <Button variant="outline" size="sm" className="gap-1.5 font-bold">
            <Swords className="h-3.5 w-3.5 text-primary" />
            Enter League
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </Link>
      </div>

      {/* 4 Key Metrics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-border bg-surface-muted/40 p-3.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
            League Rating
          </p>
          <p
            className="mt-1 font-mono text-2xl font-black text-primary"
            data-testid="league-progression-rating"
          >
            {profile.rating}
          </p>
          <p className="text-[11px] text-text-secondary">
            Current Tier: {profile.tier}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface-muted/40 p-3.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
            1v1 Knockout Record
          </p>
          <p className="mt-1 font-mono text-xl font-black text-text-primary">
            <span className="text-emerald-600 dark:text-emerald-400">
              {profile.wins}W
            </span>{' '}
            /{' '}
            <span className="text-rose-600 dark:text-rose-400">
              {profile.losses}L
            </span>{' '}
            /{' '}
            <span className="text-amber-600 dark:text-amber-400">
              {profile.draws}D
            </span>
          </p>
          <p className="text-[11px] text-text-secondary">
            {totalMatchesPlayed} matches played
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface-muted/40 p-3.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
            Weekly League Points
          </p>
          <p
            className="mt-1 font-mono text-2xl font-black text-emerald-600 dark:text-emerald-400"
            data-testid="league-progression-weekly-points"
          >
            {weeklyTotalPoints}
          </p>
          <p className="text-[11px] text-text-secondary">
            {submittedWeekly.length}{' '}
            {submittedWeekly.length === 1 ? 'season' : 'seasons'} completed
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface-muted/40 p-3.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
            Biweekly League Points
          </p>
          <p
            className="mt-1 font-mono text-2xl font-black text-violet-600 dark:text-violet-400"
            data-testid="league-progression-biweekly-points"
          >
            {biweeklyTotalPoints}
          </p>
          <p className="text-[11px] text-text-secondary">
            {submittedBiweekly.length}{' '}
            {submittedBiweekly.length === 1 ? 'season' : 'seasons'} completed
          </p>
        </div>
      </div>

      {/* Tier Progress Bar */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs font-semibold text-text-secondary">
          <span>Current Tier: {tierProgress.currentTier.tier}</span>
          <span>
            {tierProgress.nextTier
              ? `${tierProgress.pointsNeededForNextTier} rating pts to ${tierProgress.nextTier.tier}`
              : 'Elite Tier Achieved'}
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-border/60">
          <div
            className="h-full rounded-full bg-gradient-to-r from-sky-500 via-indigo-500 to-amber-500 transition-all duration-500"
            style={{ width: `${tierProgress.progressPercentage}%` }}
          />
        </div>
      </div>

      {/* Weekly & Biweekly Progression Graph */}
      {!compact && (
        <div
          className="rounded-2xl border border-border bg-surface-muted/30 p-4 space-y-3"
          data-testid="league-progression-graph"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              <h4 className="text-xs font-black uppercase tracking-wider text-text-primary">
                Weekly & Biweekly League Graph
              </h4>
            </div>

            <div className="inline-flex max-w-full flex-wrap rounded-lg border border-border bg-surface p-0.5 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setGraphFilter('all')}
                data-testid="league-graph-filter-all"
                className={`rounded-md px-2.5 py-1 transition-all ${
                  graphFilter === 'all'
                    ? 'bg-primary text-white'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                Weekly & Biweekly
              </button>
              <button
                type="button"
                onClick={() => setGraphFilter('weekly')}
                data-testid="league-graph-filter-weekly"
                className={`rounded-md px-2.5 py-1 transition-all ${
                  graphFilter === 'weekly'
                    ? 'bg-primary text-white'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                Weekly
              </button>
              <button
                type="button"
                onClick={() => setGraphFilter('biweekly')}
                data-testid="league-graph-filter-biweekly"
                className={`rounded-md px-2.5 py-1 transition-all ${
                  graphFilter === 'biweekly'
                    ? 'bg-primary text-white'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                Biweekly
              </button>
            </div>
          </div>

          {!hasLeagueGraphHistory ? (
            <div
              className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface/60 py-8 px-4 text-center space-y-2"
              data-testid="league-progression-empty-state"
            >
              <Trophy className="h-8 w-8 text-amber-500" />
              <p className="text-sm font-bold text-text-primary">
                Weekly & Biweekly League Points Trajectory
              </p>
              <p className="max-w-md text-xs text-text-secondary">
                Submit a Weekly or Biweekly League quiz to unlock your league
                points progression graph.
              </p>
            </div>
          ) : activeSeries.length === 0 ? (
            <div className="py-6 text-center text-xs text-text-secondary">
              No{' '}
              {graphFilter === 'weekly'
                ? 'Weekly League'
                : graphFilter === 'biweekly'
                  ? 'Biweekly League'
                  : 'Weekly or Biweekly League'}{' '}
              entries recorded yet.
            </div>
          ) : (
            <div className="pt-2">
              <svg
                viewBox="0 0 500 140"
                className="h-36 w-full overflow-visible"
                role="img"
                aria-label="Weekly and Biweekly League Progression Chart"
              >
                {/* Horizontal grid lines */}
                {[0.2, 0.5, 0.8].map((ratio, idx) => (
                  <line
                    key={idx}
                    x1="32"
                    y1={120 * ratio}
                    x2="480"
                    y2={120 * ratio}
                    stroke="currentColor"
                    className="text-border"
                    strokeDasharray="4 4"
                    strokeWidth="1"
                  />
                ))}

                {/* Line path */}
                {activeSeries.length > 1 && (
                  <polyline
                    fill="none"
                    stroke={
                      graphFilter === 'biweekly'
                        ? '#8b5cf6'
                        : graphFilter === 'weekly'
                          ? '#10b981'
                          : '#6366f1'
                    }
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={activeSeries
                      .map((pt, i) => {
                        const x =
                          40 +
                          (i / Math.max(1, activeSeries.length - 1)) * 420;
                        const y = 112 - ((pt.value - minVal) / valRange) * 90;
                        return `${x},${y}`;
                      })
                      .join(' ')}
                  />
                )}

                {/* Points */}
                {activeSeries.map((pt, i) => {
                  const x =
                    activeSeries.length === 1
                      ? 250
                      : 40 + (i / Math.max(1, activeSeries.length - 1)) * 420;
                  const y = 112 - ((pt.value - minVal) / valRange) * 90;
                  const pointFill =
                    pt.type === 'biweekly' ? '#7c3aed' : '#059669';
                  return (
                    <g key={`${pt.label}-${i}`}>
                      <circle
                        cx={x}
                        cy={y}
                        r="5"
                        fill={pointFill}
                        stroke="#ffffff"
                        strokeWidth="2"
                      />
                      <text
                        x={x}
                        y={y - 10}
                        textAnchor="middle"
                        className="fill-current text-text-primary text-[10px] font-bold"
                      >
                        {pt.value}
                      </text>
                      <text
                        x={x}
                        y={132}
                        textAnchor="middle"
                        className="fill-current text-text-muted text-[9px] font-mono"
                      >
                        {pt.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
