import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { createLocalSyncRepository } from '@/services/repositories/local/localSyncRepository';
import {
  coalesceSyncOperations,
  createSyncOperation,
} from '@/services/sync/syncQueue';
import { resolveEntityConflict } from '@/services/sync/conflictResolver';
import {
  createStudentBackup,
  parseAndValidateBackup,
} from '@/services/backup/backupEngine';
import { PWAInstallButton } from '@/components/pwa/PWAInstallButton';
import { NetworkStatusIndicator } from '@/components/pwa/NetworkStatusIndicator';

describe('Prompt 20 — PWA, Offline & Backup Architecture Tests', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  describe('1. Sync Queue & Coalescing Engine', () => {
    it('creates valid sync operations with idempotency keys', () => {
      const op = createSyncOperation({
        entityType: 'study_session',
        entityId: 'session_123',
        operationType: 'CREATE',
        payload: { durationMinutes: 45 },
      });

      expect(op.id).toContain('op_study_session_session_123_');
      expect(op.idempotencyKey).toContain('idem_study_session_session_123_CREATE_');
      expect(op.status).toBe('pending');
      expect(op.retryCount).toBe(0);
    });

    it('coalesces repeated updates on the same entity to avoid outbox bloat', () => {
      const op1 = createSyncOperation({
        entityType: 'goal',
        entityId: 'goal_456',
        operationType: 'CREATE',
        payload: { title: 'Initial Goal' },
      });

      const op2 = createSyncOperation({
        entityType: 'goal',
        entityId: 'goal_456',
        operationType: 'UPDATE',
        payload: { targetMinutes: 120 },
      });

      const coalesced = coalesceSyncOperations([op1], op2);
      expect(coalesced.length).toBe(1);
      expect(coalesced[0].operationType).toBe('CREATE');
      expect(coalesced[0].payload).toEqual({
        title: 'Initial Goal',
        targetMinutes: 120,
      });
    });

    it('removes entity from outbox when CREATE is followed by DELETE', () => {
      const opCreate = createSyncOperation({
        entityType: 'timetable',
        entityId: 'block_789',
        operationType: 'CREATE',
      });
      const opDelete = createSyncOperation({
        entityType: 'timetable',
        entityId: 'block_789',
        operationType: 'DELETE',
      });

      const coalesced = coalesceSyncOperations([opCreate], opDelete);
      expect(coalesced.length).toBe(0);
    });
  });

  describe('2. Deterministic Conflict Resolution', () => {
    it('treats quiz attempts as strictly immutable', () => {
      const result = resolveEntityConflict({
        entityType: 'quiz_attempt',
        entityId: 'quiz_1',
        localVersion: 1,
        remoteVersion: 2,
        localData: { score: 90 },
        remoteData: { score: 100 },
        localTimestamp: '2026-11-06T10:00:00Z',
        remoteTimestamp: '2026-11-06T10:05:00Z',
      });

      expect(result.policy).toBe('IMMUTABLE_LOG');
      expect(result.winner).toBe('local');
      expect(result.resolvedData).toEqual({ score: 90 });
    });

    it('preserves completed study session facts', () => {
      const result = resolveEntityConflict({
        entityType: 'study_session',
        entityId: 'sess_1',
        localVersion: 1,
        remoteVersion: 2,
        localData: { endedAt: '2026-11-06T10:30:00Z', completed: true },
        remoteData: { activeMs: 15000 },
        localTimestamp: '2026-11-06T10:30:00Z',
        remoteTimestamp: '2026-11-06T10:20:00Z',
      });

      expect(result.winner).toBe('local');
      expect(result.resolvedData?.completed).toBe(true);
    });
  });

  describe('3. Local Sync Repository', () => {
    it('initializes with default backendConnected: false checkpoint', async () => {
      const mockStore = {
        read: () => null,
        write: vi.fn(),
        clear: vi.fn(),
      };
      const repo = createLocalSyncRepository({
        outboxStore: mockStore as never,
        checkpointStore: mockStore as never,
        conflictsStore: mockStore as never,
      });

      const checkpoint = await repo.getCheckpoint();
      expect(checkpoint.backendConnected).toBe(false);
      expect(checkpoint.connectionStatus).toBe('local_only');
    });
  });

  describe('4. Backup & Restore Engine', () => {
    it('exports a valid structured backup snapshot', async () => {
      const backup = await createStudentBackup();
      expect(backup.schemaVersion).toBe(1);
      expect(backup.exportedAt).toBeDefined();
      expect(Array.isArray(backup.subjects)).toBe(true);
      expect(Array.isArray(backup.studySessions)).toBe(true);
      expect(Array.isArray(backup.quizAttempts)).toBe(true);
    });

    it('validates and parses valid backup JSON files', async () => {
      const backup = await createStudentBackup();
      const jsonStr = JSON.stringify(backup);
      const res = parseAndValidateBackup(jsonStr);

      expect(res.success).toBe(true);
      expect(res.preview?.schemaVersion).toBe(1);
      expect(res.data).toBeDefined();
    });

    it('rejects invalid JSON or malformed backup payloads gracefully', () => {
      const resInvalidJson = parseAndValidateBackup('invalid json string {');
      expect(resInvalidJson.success).toBe(false);
      expect(resInvalidJson.error).toContain('Invalid JSON format');

      const resBadSchema = parseAndValidateBackup(JSON.stringify({ schemaVersion: 0 }));
      expect(resBadSchema.success).toBe(false);
      expect(resBadSchema.error).toContain('Invalid backup schema');
    });
  });

  describe('5. PWA UI Components', () => {
    it('renders PWAInstallButton without crashing', () => {
      render(
        <MemoryRouter>
          <PWAInstallButton />
        </MemoryRouter>,
      );
    });

    it('renders NetworkStatusIndicator status container', () => {
      render(
        <MemoryRouter>
          <NetworkStatusIndicator />
        </MemoryRouter>,
      );
    });
  });
});
