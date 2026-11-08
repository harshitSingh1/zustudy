import { quizAttemptRecordSchema } from '@/lib/validation/practice';
import type { QuizAttemptRepository } from '@/services/repositories/interfaces/QuizAttemptRepository';
import type { VersionedStore } from '@/services/storage/versionedStore';
import type { QuizAttemptRecord } from '@/types/domain';

export function createLocalQuizAttemptRepository(
  attemptsStore: VersionedStore<QuizAttemptRecord[]>,
): QuizAttemptRepository {
  function readAllSafe(): QuizAttemptRecord[] {
    try {
      const raw = attemptsStore.read();
      if (!Array.isArray(raw)) return [];
      const valid: QuizAttemptRecord[] = [];
      for (const item of raw) {
        const parsed = quizAttemptRecordSchema.safeParse(item);
        if (parsed.success && parsed.data.questionSnapshots.length > 0) {
          valid.push(parsed.data as QuizAttemptRecord);
        }
      }
      return valid;
    } catch {
      return [];
    }
  }

  return {
    async getAll() {
      return readAllSafe();
    },

    async getById(attemptId) {
      const all = readAllSafe();
      return all.find((a) => a.id === attemptId) ?? null;
    },

    async saveAttempt(attempt) {
      const all = readAllSafe();
      const idx = all.findIndex((a) => a.id === attempt.id);

      // Idempotent protection: if an attempt is already finalized (completed/expired) in storage,
      // do not allow an older in-progress write to regress its status.
      if (idx >= 0) {
        const existing = all[idx];
        const existingFinished =
          existing.status === 'completed' || existing.status === 'expired';
        const incomingFinished =
          attempt.status === 'completed' || attempt.status === 'expired';
        if (existingFinished && !incomingFinished) {
          return existing;
        }
        // If both are finished, keep the first finalized scoreSummary so duplicate submit events
        // never alter historical score or timestamp.
        if (existingFinished && incomingFinished && existing.scoreSummary) {
          return existing;
        }
      }

      const next = [...all];
      if (idx >= 0) {
        next[idx] = attempt;
      } else {
        next.unshift(attempt);
      }
      attemptsStore.write(next);
      return attempt;
    },

    async abandonAttempt(attemptId) {
      const all = readAllSafe();
      const idx = all.findIndex((a) => a.id === attemptId);
      if (idx === -1) return null;
      const existing = all[idx];
      if (existing.status === 'completed' || existing.status === 'expired') {
        return existing;
      }
      const nowIso = new Date().toISOString();
      const updated: QuizAttemptRecord = {
        ...existing,
        status: 'abandoned',
        updatedAt: nowIso,
      };
      const next = [...all];
      next[idx] = updated;
      attemptsStore.write(next);
      return updated;
    },

    async deleteAttempt(attemptId) {
      const next = readAllSafe().filter((a) => a.id !== attemptId);
      attemptsStore.write(next);
    },

    async clearAll() {
      attemptsStore.write([]);
    },
  };
}
