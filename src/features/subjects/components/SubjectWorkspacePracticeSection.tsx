import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Gamepad2, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useTranslation } from '@/hooks/useTranslation';
import { ROUTES } from '@/lib/constants/routes';
import { usePracticeStore } from '@/store/usePracticeStore';
import type { SubjectRecord } from '@/types/domain';

interface SubjectWorkspacePracticeSectionProps {
  subject: SubjectRecord;
}

export function SubjectWorkspacePracticeSection({
  subject,
}: SubjectWorkspacePracticeSectionProps) {
  const { t, language } = useTranslation();
  const navigate = useNavigate();

  const subjectDiscovery = usePracticeStore((s) => s.subjectDiscovery);
  const loadPracticeArena = usePracticeStore((s) => s.loadPracticeArena);

  const [selectedTopicId, setSelectedTopicId] = useState<string>('all');

  useEffect(() => {
    void loadPracticeArena();
  }, [loadPracticeArena]);

  const mappedTaxonomySubject = useMemo(() => {
    const keyLower = subject.subjectKey.toLowerCase();
    const nameLower = subject.name.toLowerCase();
    return (
      subjectDiscovery.find(
        (ts) =>
          ts.mappedStudentSubjectKeys.some(
            (k) => k.toLowerCase() === keyLower,
          ) ||
          ts.name.toLowerCase() === nameLower ||
          ts.slug.toLowerCase() === keyLower,
      ) ?? null
    );
  }, [subject.subjectKey, subject.name, subjectDiscovery]);

  const availableTopics = useMemo(
    () =>
      mappedTaxonomySubject
        ? mappedTaxonomySubject.topics.filter(
            (top) => top.publishedQuestionCount > 0,
          )
        : [],
    [mappedTaxonomySubject],
  );

  const publishedCount = mappedTaxonomySubject?.publishedQuestionCount ?? 0;
  const attemptedCount = mappedTaxonomySubject?.attemptedQuestionCount ?? 0;
  // Only show accuracy when sample size is meaningful (>= 5 questions attempted)
  const meaningfulAccuracy =
    mappedTaxonomySubject &&
    attemptedCount >= 5 &&
    mappedTaxonomySubject.accuracyPercentage !== null
      ? mappedTaxonomySubject.accuracyPercentage
      : null;

  function handleStartPractice() {
    if (!mappedTaxonomySubject || publishedCount === 0) {
      navigate(ROUTES.practice);
      return;
    }

    if (selectedTopicId !== 'all') {
      navigate(
        `/app/practice/subject/${encodeURIComponent(
          mappedTaxonomySubject.subjectId,
        )}/topic/${encodeURIComponent(selectedTopicId)}`,
      );
      return;
    }

    navigate(
      `/app/practice/subject/${encodeURIComponent(
        mappedTaxonomySubject.subjectId,
      )}`,
    );
  }

  return (
    <Card
      data-testid="subject-workspace-practice-section"
      className="h-full border-border bg-surface transition-colors hover:border-border-strong"
    >
      <CardContent className="flex h-full flex-col justify-between gap-4 p-5">
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary"
              >
                <Gamepad2 className="size-4" />
              </span>
              <div>
                <h3 className="font-heading text-base font-extrabold text-foreground">
                  {t('subjects.workspace.practice.title')}
                </h3>
                <p className="text-xs text-foreground-soft">
                  {t('subjects.workspace.practice.subtitle')}
                </p>
              </div>
            </div>
          </div>

          {publishedCount > 0 ? (
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-foreground-soft numeric-tabular">
              <span
                data-testid="workspace-practice-question-count"
                className="font-semibold text-foreground"
              >
                {t('subjects.workspace.practice.availableCount').replace(
                  '{count}',
                  String(publishedCount),
                )}
              </span>

              {attemptedCount > 0 ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    {t('subjects.workspace.practice.attemptedCount').replace(
                      '{count}',
                      String(attemptedCount),
                    )}
                  </span>
                </>
              ) : null}

              {meaningfulAccuracy !== null ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    {t('subjects.workspace.practice.accuracySummary').replace(
                      '{accuracy}',
                      String(meaningfulAccuracy),
                    )}
                  </span>
                </>
              ) : null}
            </div>
          ) : (
            <p className="mt-1 text-xs text-foreground-soft">
              {t('subjects.workspace.practice.emptyQuestions')}
            </p>
          )}
        </div>

        {publishedCount > 0 ? (
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            {availableTopics.length > 0 ? (
              <select
                aria-label={t('subjects.workspace.practice.topicSelectAria')}
                data-testid="workspace-practice-topic-select"
                value={selectedTopicId}
                onChange={(e) => setSelectedTopicId(e.target.value)}
                className="h-9 min-w-0 flex-1 rounded-xl border border-border-input bg-surface-elevated px-3 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <option value="all">
                  {t('subjects.workspace.practice.allTopicsOption')} (
                  {publishedCount})
                </option>
                {availableTopics.map((top) => (
                  <option key={top.topicId} value={top.topicId}>
                    {language === 'hi' && top.nameHi ? top.nameHi : top.name} (
                    {top.publishedQuestionCount})
                  </option>
                ))}
              </select>
            ) : null}

            <Button
              type="button"
              size="sm"
              data-testid="workspace-start-subject-practice-button"
              leadingIcon={<Play className="size-3.5" />}
              onClick={handleStartPractice}
              className="shrink-0"
            >
              {t('subjects.workspace.practice.startPracticeCta')}
            </Button>
          </div>
        ) : (
          <div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              trailingIcon={<ArrowRight className="size-3.5" />}
              onClick={() => navigate(ROUTES.practice)}
            >
              {t('subjects.workspace.practice.openArenaCta')}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
