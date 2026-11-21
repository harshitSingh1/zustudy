import { describe, expect, it } from 'vitest';
import { mergeRemoteQuizAttempts } from '@/services/sync/remotePullService';
import type { QuizAttemptRecord } from '@/types/domain';

function attempt(
  id: string,
  status: QuizAttemptRecord['status'],
  updatedAt: string,
  answer: string,
  submittedAt: string | null = null,
): QuizAttemptRecord {
  return {
    id,
    status,
    updatedAt,
    submittedAt,
    itemStates: { q1: { response: answer } },
    questionIds: ['q1'],
  } as unknown as QuizAttemptRecord;
}

describe('cross-device quiz progress reconciliation', () => {
  const earlier = '2026-11-21T08:00:00.000Z';
  const later = '2026-11-21T09:00:00.000Z';

  it('pulls newer in-progress answers from the cloud instead of retaining stale local progress', () => {
    const result = mergeRemoteQuizAttempts(
      [attempt('quiz1', 'in_progress', earlier, 'old')],
      [attempt('quiz1', 'in_progress', later, 'new')],
    );
    expect(result).toHaveLength(1);
    expect(result[0].itemStates.q1.response).toBe('new');
  });

  it('keeps unsynced newer local answers until they can be uploaded', () => {
    const result = mergeRemoteQuizAttempts(
      [attempt('quiz1', 'in_progress', later, 'local')],
      [attempt('quiz1', 'in_progress', earlier, 'remote')],
    );
    expect(result[0].itemStates.q1.response).toBe('local');
  });

  it('does not let a stale live copy erase a finalized quiz result', () => {
    const result = mergeRemoteQuizAttempts(
      [attempt('quiz1', 'completed', earlier, 'final', earlier)],
      [attempt('quiz1', 'in_progress', later, 'draft')],
    );
    expect(result[0].status).toBe('completed');
    expect(result[0].itemStates.q1.response).toBe('final');
  });

  it('adopts a finalized result from another device even if the local draft was recently modified', () => {
    const result = mergeRemoteQuizAttempts(
      [attempt('quiz1', 'in_progress', later, 'draft')],
      [attempt('quiz1', 'completed', earlier, 'final', earlier)],
    );
    expect(result[0].status).toBe('completed');
  });

  it('retains independent attempts and adopts remote-only ones', () => {
    const result = mergeRemoteQuizAttempts(
      [attempt('first', 'completed', earlier, 'a', earlier)],
      [attempt('second', 'in_progress', later, 'b')],
    );
    expect(result.map(x => x.id).sort()).toEqual(['first', 'second']);
  });
});
