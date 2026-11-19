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
      let remoteError: unknown;
      const stored = await repository.getPublishedForPractice(taxonomy, filters).catch((error: unknown) => {
        remoteError = error;
        return [];
      });
      if (!filters?.topicId || filters.topicId === 'all') {
        if (remoteError) throw remoteError;
        return stored;
      }
      const effectiveTier = useMembershipStore.getState().getEffectiveTier();
      try {
        const bank = await loadPublishedTopicBank(filters.topicId, taxonomy);
        if (!bank.length && remoteError) throw remoteError;
        const combined = new Map(bank.map((q) => [q.id, q]));
        // Local reviewed edits and remote records take precedence over shipped content.
        for (const q of stored) if (!bank.length || combined.has(q.id)) combined.set(q.id, q);
        const local = await repository.getAll();
        for (const q of local) if (q.status !== 'published') combined.delete(q.id);
        const published = getPublishedQuestionsForPractice([...combined.values()], taxonomy, filters);
        return selectEntitledTopicQuestions(published, effectiveTier);
      } catch (error) {
        if (stored.length) {
          return selectEntitledTopicQuestions(stored, effectiveTier); // Existing offline cache remains usable.
        }
        throw error;
      }
    },
  };
}
