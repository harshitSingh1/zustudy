import { useEffect, useRef } from 'react';
import {
  Link,
  useNavigate,
} from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  History,
  Sparkles,
  Swords,
  Trophy,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { notify } from '@/components/ui/notify';
import { Skeleton } from '@/components/ui/skeleton';
import { KnockoutArenaView } from '@/features/practice/components/league/KnockoutArenaView';
import { ZustudyLeagueView } from '@/features/practice/components/league/ZustudyLeagueView';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils/cn';
import { useLeagueStore } from '@/store/useLeagueStore';
import { usePracticeStore } from '@/store/usePracticeStore';

export function PracticeArenaPage() {
  const { t, language } = useTranslation();
  const navigate = useNavigate();
  const arenaExperienceRef = useRef<HTMLElement>(null);

  // Competitive League Store (Row 1 & Row 2)
  const leagueInitialized = useLeagueStore((s) => s.isHydrated);
  const initializeLeagueHub = useLeagueStore((s) => s.hydrateLeagueHub);
  const refreshSharedLeaderboards = useLeagueStore(
    (s) => s.refreshSharedLeaderboards,
  );
  const activeCompetitiveTab = useLeagueStore((s) => s.modeTab);
  const setActiveCompetitiveTab = useLeagueStore((s) => s.setModeTab);

  // Practice Store
  const isLoading = usePracticeStore((s) => s.isLoading);
  const isHydrated = usePracticeStore((s) => s.isHydrated);
  const overview = usePracticeStore((s) => s.overview);
  const loadPracticeArena = usePracticeStore((s) => s.loadPracticeArena);
  const seedStarterPracticeQuestions = usePracticeStore(
    (s) => s.seedStarterPracticeQuestions,
  );

  useEffect(() => {
    if (!leagueInitialized) {
      void initializeLeagueHub();
    } else {
      void refreshSharedLeaderboards();
    }
    void loadPracticeArena();
  }, [
    leagueInitialized,
    initializeLeagueHub,
    refreshSharedLeaderboards,
    loadPracticeArena,
  ]);

  function handleSelectModeTab(tab: 'knockout' | 'zustudy_league') {
    setActiveCompetitiveTab(tab);
    if (tab === 'zustudy_league') {
      void refreshSharedLeaderboards();
    }
    setTimeout(() => {
      if (typeof arenaExperienceRef.current?.scrollIntoView === 'function') {
        arenaExperienceRef.current.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      }
    }, 60);
  }

  async function handleSeedStarterQuestions() {
    try {
      const added = await seedStarterPracticeQuestions();
      notify.success(
        t('practice.arena.starterLoadedToast').replace(
          '{count}',
          String(added || 24),
        ),
      );
    } catch {
      notify.error(t('errors.storage'));
    }
  }

  if (isLoading && !isHydrated) {
    return (
      <PageContainer className="flex flex-col gap-6">
        <Skeleton className="h-20 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Skeleton className="h-36 w-full rounded-2xl" />
          <Skeleton className="h-36 w-full rounded-2xl" />
          <Skeleton className="h-36 w-full rounded-2xl" />
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer
      data-testid="practice-arena-page"
      className="flex flex-col gap-8"
    >
      {/* Accessible route heading */}
      <h1 className="sr-only">ZUSTUDY League Competitive Learning & Practice Hub</h1>

      {/* Honest Empty State if Question Bank has 0 Published Questions */}
      {overview.totalPublishedQuestions === 0 ? (
        <div data-testid="practice-empty-no-published">
          <EmptyState
            icon={<BookOpen className="size-6" />}
            title={t('practice.discovery.noPublishedTitle')}
            description={t('practice.discovery.noPublishedDesc')}
            primaryAction={
              <Button
                type="button"
                size="sm"
                data-testid="practice-seed-starter-button"
                leadingIcon={<Sparkles className="size-4" />}
                onClick={() => void handleSeedStarterQuestions()}
              >
                {t('practice.arena.loadStarterQuestions')}
              </Button>
            }
            secondaryAction={
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => navigate(ROUTES.adminQuestionBank)}
              >
                {t('practice.arena.openAdminBank')}
              </Button>
            }
          />
        </div>
      ) : null}

      {/* =====================================================================
          ROW 1: COMPETITIVE MODE TOGGLE BUTTONS (1v1 Knockout vs ZUSTUDY League)
          ===================================================================== */}
      <section
        aria-label="Competitive Mode Selector"
        data-testid="league-row-1-toggle"
        data-tour-target="practice.mode-toggle"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2"
      >
        {/* Button 1: 1v1 Knockout (Default Selection) */}
        <button
          type="button"
          role="tab"
          aria-selected={activeCompetitiveTab === 'knockout'}
          onClick={() => handleSelectModeTab('knockout')}
          data-testid="league-toggle-knockout"
          data-tour-target="practice.knockout"
          className={cn(
            'group relative flex items-center justify-between gap-4 rounded-2xl border-2 p-5 text-left transition-all focus:outline-none focus:ring-2 focus:ring-primary/50',
            activeCompetitiveTab === 'knockout'
              ? 'border-indigo-500 bg-gradient-to-r from-indigo-500/15 via-sky-500/10 to-surface shadow-lg'
              : 'border-border bg-surface hover:border-indigo-500/40 hover:bg-surface-muted/40',
          )}
        >
          <div className="flex items-center gap-4">
            <span
              className={cn(
                'flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl border text-xl shadow-sm transition-transform group-hover:scale-105',
                activeCompetitiveTab === 'knockout'
                  ? 'border-indigo-400/50 bg-indigo-600 text-white'
                  : 'border-border bg-surface-muted text-text-primary',
              )}
            >
              <Swords className="h-6 w-6" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg sm:text-xl font-black tracking-tight text-text-primary">
                  ⚔️ 1v1 Knockout
                </span>
                {activeCompetitiveTab === 'knockout' && (
                  <Badge variant="primary" className="text-[10px] uppercase">
                    Active
                  </Badge>
                )}
              </div>
              <p className="mt-0.5 text-xs sm:text-sm font-medium text-text-secondary">
                Challenge an opponent
              </p>
            </div>
          </div>
          <ArrowRight
            className={cn(
              'h-5 w-5 shrink-0 transition-transform',
              activeCompetitiveTab === 'knockout'
                ? 'translate-x-0.5 text-indigo-500'
                : 'text-text-muted group-hover:translate-x-0.5',
            )}
          />
        </button>

        {/* Button 2: ZUSTUDY League */}
        <button
          type="button"
          role="tab"
          aria-selected={activeCompetitiveTab === 'zustudy_league'}
          onClick={() => handleSelectModeTab('zustudy_league')}
          data-testid="league-toggle-zustudy-league"
          data-tour-target="practice.league"
          className={cn(
            'group relative flex items-center justify-between gap-4 rounded-2xl border-2 p-5 text-left transition-all focus:outline-none focus:ring-2 focus:ring-primary/50',
            activeCompetitiveTab === 'zustudy_league'
              ? 'border-amber-500 bg-gradient-to-r from-amber-500/15 via-emerald-500/10 to-surface shadow-lg'
              : 'border-border bg-surface hover:border-amber-500/40 hover:bg-surface-muted/40',
          )}
        >
          <div className="flex items-center gap-4">
            <span
              className={cn(
                'flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl border text-xl shadow-sm transition-transform group-hover:scale-105',
                activeCompetitiveTab === 'zustudy_league'
                  ? 'border-amber-400/50 bg-amber-500 text-slate-950'
                  : 'border-border bg-surface-muted text-text-primary',
              )}
            >
              <Trophy className="h-6 w-6" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg sm:text-xl font-black tracking-tight text-text-primary">
                  🏆 ZUSTUDY League
                </span>
                {activeCompetitiveTab === 'zustudy_league' && (
                  <Badge variant="warning" className="text-[10px] uppercase">
                    Active
                  </Badge>
                )}
              </div>
              <p className="mt-0.5 text-xs sm:text-sm font-medium text-text-secondary">
                Compete for the top rank
              </p>
            </div>
          </div>
          <ArrowRight
            className={cn(
              'h-5 w-5 shrink-0 transition-transform',
              activeCompetitiveTab === 'zustudy_league'
                ? 'translate-x-0.5 text-amber-500'
                : 'text-text-muted group-hover:translate-x-0.5',
            )}
          />
        </button>
      </section>

      {/* =====================================================================
          ROW 2: ACTIVE COMPETITIVE EXPERIENCE
          ===================================================================== */}
      <section
        ref={arenaExperienceRef}
        aria-label="Active Competitive Arena"
        data-testid="league-row-2-experience"
        data-tour-target="practice.experience"
        className="scroll-mt-20"
      >
        {activeCompetitiveTab === 'knockout' ? (
          <KnockoutArenaView />
        ) : (
          <ZustudyLeagueView />
        )}
      </section>

      {/* Practice History Action -> Shown below Knockout; ZUSTUDY League places it in the leaderboard header */}
      {activeCompetitiveTab === 'knockout' && (
        <div
          data-testid="league-utility-actions"
          className="flex flex-wrap items-center justify-end gap-2.5"
        >
          <Link
            to="/app/revision?tab=knockout"
            data-testid="league-practice-history-link"
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            <History className="size-4 text-primary" />
            <span className="sm:hidden">
              {language === 'hi' ? 'गलतियाँ' : 'Mistakes'}
            </span>
            <span className="hidden sm:inline">
              {language === 'hi' ? 'गलतियाँ दोहराएँ' : 'Revise Mistakes'}
            </span>
          </Link>
        </div>
      )}
    </PageContainer>
  );
}
