import { useMemo, useState } from 'react';
import {
  BookOpen,
  Compass,
  ExternalLink,
  HelpCircle,
  Search,
  X,
} from 'lucide-react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { PageContainer } from '@/components/layout/PageContainer';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useTranslation } from '@/hooks/useTranslation';
import { HELP_ARTICLES, HELP_CATEGORIES } from '@/features/help/helpData';
import type { HelpCategoryId } from '@/types/help';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { ROUTES } from '@/lib/constants/routes';
import { useTourStore } from '@/store/useTourStore';

export function HelpCentrePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const startTour = useTourStore((s) => s.startTour);
  const goToStepById = useTourStore((s) => s.goToStepById);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<HelpCategoryId | 'all'>('all');
  const location = useLocation();
  const inApp = location.pathname.startsWith('/app/');
  const [params, setParams] = useSearchParams();
  const activeArticle = HELP_ARTICLES.find((article) => article.id === params.get('article')) ?? null;
  const setActiveArticle = (article: typeof activeArticle) => {
    const next = new URLSearchParams(params);
    if (article) next.set('article', article.id);
    else next.delete('article');
    setParams(next, { replace: !article });
  };

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return HELP_ARTICLES.filter((art) => {
      if (selectedCategory !== 'all' && art.categoryId !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      const title = t(art.titleKey).toLowerCase();
      const summary = t(art.summaryKey).toLowerCase();
      const content = t(art.contentKey).toLowerCase();
      const hasKeyword = art.keywords.some((k) => k.toLowerCase().includes(q));
      return title.includes(q) || summary.includes(q) || content.includes(q) || hasKeyword;
    });
  }, [searchQuery, selectedCategory, t]);

  return (
    <PageContainer data-testid="help-centre-page" className="flex flex-col gap-8 max-w-5xl">
      {/* Search Header Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/10 via-surface to-secondary/10 p-6 sm:p-8">
        <div className="flex flex-col gap-4 max-w-2xl">
          <div className="inline-flex items-center gap-2">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary/20 text-primary">
              <HelpCircle className="size-5" />
            </span>
            <Badge variant="outline" className="border-primary/30 text-primary">
              {t('help.title')}
            </Badge>
          </div>

          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-foreground">
            {t('help.title')}
          </h1>
          <p className="text-sm leading-relaxed text-foreground-soft">
            {t('help.subtitle')}
          </p>

          {/* Search bar */}
          <div className="relative mt-2">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-foreground-subtle" />
            <Input
              type="search"
              data-testid="help-search-input"
              placeholder={t('help.search.placeholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 h-11 bg-surface"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-foreground-subtle hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-primary/25 bg-surface p-5 shadow-card">
        <div><h2 className="font-heading font-bold text-foreground">{t('support.contact')}</h2><p className="mt-1 text-sm text-foreground-soft">{t('support.intro')}</p></div>
        <Link className="rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground" to={inApp ? ROUTES.appContact : ROUTES.contact}>{t('support.contact')} →</Link>
      </div>
      {/* Product Tour Promo Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-secondary/30 bg-secondary/5 p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-secondary/20 text-secondary">
            <Compass className="size-5" />
          </span>
          <div>
            <h3 className="font-heading text-sm font-bold text-foreground">
              {t('help.takeTourBanner')}
            </h3>
            <p className="text-xs text-foreground-soft">
              Step-by-step interactive overlay highlighting key study controls in place.
            </p>
          </div>
        </div>

        <Button
          type="button"
          size="sm"
          data-testid="help-start-tour-btn"
          onClick={() => inApp ? startTour() : navigate(ROUTES.tour)}
          leadingIcon={<Compass className="size-4" />}
        >
          {t('help.takeTourCta')}
        </Button>
      </div>

      {/* Category Pills */}
      <div className="flex flex-col gap-3">
        <h2 className="font-heading text-base font-bold text-foreground">
          {t('help.categories.title')}
        </h2>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            data-testid="help-cat-all"
            onClick={() => setSelectedCategory('all')}
            className={`rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              selectedCategory === 'all'
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-surface text-foreground-soft hover:bg-surface-hover hover:text-foreground'
            }`}
          >
            All Articles ({HELP_ARTICLES.length})
          </button>

          {HELP_CATEGORIES.map((cat) => {
            const count = HELP_ARTICLES.filter((a) => a.categoryId === cat.id).length;
            const active = selectedCategory === cat.id;

            return (
              <button
                key={cat.id}
                type="button"
                data-testid={`help-cat-${cat.id}`}
                onClick={() => setSelectedCategory(cat.id)}
                className={`rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-surface text-foreground-soft hover:bg-surface-hover hover:text-foreground'
                }`}
              >
                {t(cat.titleKey)} ({count})
              </button>
            );
          })}
        </div>
      </div>

      <Dialog open={Boolean(activeArticle)} onOpenChange={(open) => { if (!open) setActiveArticle(null); }}>
        {activeArticle && (
          <DialogContent size="lg" data-testid="help-article-detail">
            <DialogHeader>
              <Badge variant="outline" className="w-fit">{t(HELP_CATEGORIES.find((c) => c.id === activeArticle.categoryId)?.titleKey ?? 'help.categories.title')}</Badge>
              <DialogTitle>{t(activeArticle.titleKey)}</DialogTitle>
              <DialogDescription>{t(activeArticle.summaryKey)}</DialogDescription>
            </DialogHeader>
            <div className="whitespace-pre-line rounded-xl border border-border bg-background p-5 text-sm leading-7 text-foreground">{t(activeArticle.contentKey)}</div>
            <div className="flex flex-wrap gap-3">
              {activeArticle.relatedRoute && <Button type="button" onClick={() => navigate(activeArticle.relatedRoute!)} leadingIcon={<ExternalLink className="size-4" />}>{t('help.article.relatedFeature')}</Button>}
              {activeArticle.relatedTourStepId && inApp && <Button type="button" variant="outline" onClick={() => { setActiveArticle(null); goToStepById(activeArticle.relatedTourStepId!); }} leadingIcon={<Compass className="size-4" />}>{t('help.article.relatedTour')}</Button>}
              <Link className="self-center text-sm font-semibold text-primary" to={inApp ? ROUTES.appContact : ROUTES.contact}>{t('support.contact')}</Link>
            </div>
          </DialogContent>
        )}
      </Dialog>

      {/* Articles Grid */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-lg font-bold text-foreground">
            {t('help.articles.title')}
          </h2>
          <span className="text-xs text-foreground-subtle">
            {searchQuery
              ? t('help.search.resultsCount')
                  .replace('{count}', String(filteredArticles.length))
                  .replace('{query}', searchQuery)
              : `${filteredArticles.length} guides available`}
          </span>
        </div>

        {filteredArticles.length === 0 ? (
          <div
            data-testid="help-empty-search"
            className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border p-8 text-center"
          >
            <BookOpen className="size-8 text-foreground-subtle" />
            <p className="text-sm font-medium text-foreground">
              {t('help.search.noResults').replace('{query}', searchQuery)}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredArticles.map((article) => (
              <Card
                key={article.id}
                data-testid={`help-article-card-${article.id}`}
                className="flex flex-col justify-between transition-all hover:border-primary/40 cursor-pointer"
                onClick={() => setActiveArticle(article)}
              >
                <CardContent className="flex flex-col justify-between h-full gap-3 p-5">
                  <div className="flex flex-col gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-primary">
                      {article.categoryId.replace('_', ' ')}
                    </span>
                    <h3 className="font-heading text-sm font-bold text-foreground">
                      {t(article.titleKey)}
                    </h3>
                    <p className="text-xs leading-relaxed text-foreground-soft line-clamp-3">
                      {t(article.summaryKey)}
                    </p>
                  </div>

                  <button type="button" className="text-left text-xs font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary" onClick={(event) => { event.stopPropagation(); setActiveArticle(article); }}>
                    {t('help.article.readMore')} →
                  </button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </PageContainer>
  );
}
