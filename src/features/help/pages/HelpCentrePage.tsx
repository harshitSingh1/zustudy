import { useMemo, useState } from 'react';
import {
  BookOpen,
  Compass,
  ExternalLink,
  HelpCircle,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PageContainer } from '@/components/layout/PageContainer';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useTranslation } from '@/hooks/useTranslation';
import { HELP_ARTICLES, HELP_CATEGORIES } from '@/features/help/helpData';
import type { HelpArticleDefinition, HelpCategoryId } from '@/types/help';
import { useTourStore } from '@/store/useTourStore';

export function HelpCentrePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const startTour = useTourStore((s) => s.startTour);
  const goToStepById = useTourStore((s) => s.goToStepById);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<HelpCategoryId | 'all'>('all');
  const [activeArticle, setActiveArticle] = useState<HelpArticleDefinition | null>(null);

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
          onClick={startTour}
          leadingIcon={<Sparkles className="size-4" />}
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

      {/* Article Detail Drawer / Modal if active */}
      {activeArticle && (
        <Card data-testid="help-article-detail" className="border-primary/40 bg-surface">
          <CardContent className="flex flex-col gap-4 p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-col gap-1">
                <Badge variant="outline" className="w-fit text-primary border-primary/30">
                  {activeArticle.categoryId.replace('_', ' ').toUpperCase()}
                </Badge>
                <h2 className="font-heading text-xl font-bold text-foreground">
                  {t(activeArticle.titleKey)}
                </h2>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setActiveArticle(null)}
              >
                {t('ui.close')}
              </Button>
            </div>

            <p className="text-sm leading-relaxed text-foreground-soft">
              {t(activeArticle.summaryKey)}
            </p>

            <div className="rounded-xl border border-border bg-background/50 p-4 text-xs leading-relaxed text-foreground">
              {t(activeArticle.contentKey)}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {activeArticle.relatedRoute && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => navigate(activeArticle.relatedRoute!)}
                  leadingIcon={<ExternalLink className="size-3.5" />}
                >
                  {t('help.article.relatedFeature')}
                </Button>
              )}
              {activeArticle.relatedTourStepId && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => goToStepById(activeArticle.relatedTourStepId!)}
                  leadingIcon={<Compass className="size-3.5" />}
                >
                  {t('help.article.relatedTour')}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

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

                  <span className="text-xs font-semibold text-primary hover:underline">
                    {t('help.article.readMore')} →
                  </span>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </PageContainer>
  );
}
