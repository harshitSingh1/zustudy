import type { QuestionImportRepository } from '@/services/repositories/interfaces/QuestionImportRepository';
import type { VersionedStore } from '@/services/storage/versionedStore';
import type { QuestionImportBatchRecord } from '@/types/domain';

export function createLocalQuestionImportRepository(
  batchesStore: VersionedStore<QuestionImportBatchRecord[]>,
): QuestionImportRepository {
  return {
    async getAllBatches() {
      const list = batchesStore.read() ?? [];
      return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },

    async recordBatch(batch) {
      const existing = batchesStore.read() ?? [];
      const next = [batch, ...existing.filter((b) => b.id !== batch.id)].slice(
        0,
        100,
      );
      batchesStore.write(next);
      return batch;
    },

    async clearHistory() {
      batchesStore.write([]);
    },
  };
}
