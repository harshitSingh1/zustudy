import type { QuestionImportBatchRecord } from '@/types/domain';

export interface QuestionImportRepository {
  getAllBatches(): Promise<QuestionImportBatchRecord[]>;
  recordBatch(
    batch: QuestionImportBatchRecord,
  ): Promise<QuestionImportBatchRecord>;
  clearHistory(): Promise<void>;
}
