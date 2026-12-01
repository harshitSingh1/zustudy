import { loadPublishedTopicBank } from '@/services/questionBank/topicBankLoader';
import { getPublishedQuestionsForPractice } from '@/services/questionBank/questionSearch';
import type { QuestionRepository } from './interfaces/QuestionRepository';
import { loadPublishedBankIndex } from '@/services/questionBank/publishedBankIndex';
import { selectEntitledTopicQuestions } from '@/services/membership/entitlementService';
import { useMembershipStore } from '@/store/useMembershipStore';

/** Topic-scoped source, composed over the existing local-first/remote repository. */
export function withTopicBank(repository: QuestionRepository): QuestionRepository {
  return {
    ...repository,
    getPublishedIndex: loadPublishedBankIndex,
    async getPublishedForPractice(taxonomy, filters) {
      if (!filters?.topicId || filters.topicId === 'all') {
        return repository.getPublishedForPractice(taxonomy, filters);
      }
      const effectiveTier = useMembershipStore.getState().getEffectiveTier();
      let bankError: unknown;
      try {
        const bank = await loadPublishedTopicBank(filters.topicId, taxonomy);
        if (bank.length) {
          const published = getPublishedQuestionsForPractice(bank, taxonomy, filters);
          return selectEntitledTopicQuestions(published, effectiveTier);
        }
      } catch (error) {
        bankError = error;
      }
      // Legacy/custom topics can still use the existing repository.
      const stored = await repository.getPublishedForPractice(taxonomy, filters);
      if (!stored.length && bankError) throw bankError;
      return selectEntitledTopicQuestions(stored.filter(q =>
        !q.source.isSampleData && !/Practice Question #|for this concept/i.test(q.statement)
      ), effectiveTier);
    },
  };
}
