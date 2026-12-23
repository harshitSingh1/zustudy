import { ROUTES } from '@/lib/constants/routes';
import { generateId } from '@/lib/utils/id';
import { formatDateKeyInTimezone } from '@/services/studyTracking/studyGoalEngine';
import type { FocusTimerStateStatus, StudyActivityRecord, StudyActivitySource } from '@/types/domain';

export const DEFAULT_INACTIVITY_THRESHOLD_MS = 120_000; // 2 minutes
export const ENGAGEMENT_HEARTBEAT_FLUSH_MS = 5_000;
export const ENGAGEMENT_LEASE_TTL_MS = 15_000;
export const ENGAGEMENT_MIN_SEGMENT_MS = 1000;
export const ENGAGEMENT_LEASE_STORAGE_KEY = 'zustudy.v1.study.engagement_lease';
export const ENGAGEMENT_CHANNEL_NAME = 'zustudy.v1.study.engagement.channel';

const NON_SUBJECT_ROUTE_PREFIXES = [
  '/app/dashboard',
  '/app/settings',
  ROUTES.iqArena,
  '/app/timetable',
  '/app/planner',
  '/app/focus',
  ROUTES.progress,
  '/app/profile',
  '/app/onboarding',
  '/app/admin',
] as const;

export function isEligibleLearningRoute(pathname: string): boolean {
  const normalized = pathname.trim().toLowerCase();
  if (!normalized) return false;

  for (const prefix of NON_SUBJECT_ROUTE_PREFIXES) {
    if (normalized === prefix || normalized.startsWith(`${prefix}/`)) {
      return false;
    }
  }

  return (
    normalized.startsWith('/app/subjects/') ||
    normalized.startsWith(`${ROUTES.league}/`) ||
    normalized.startsWith('/app/practice/') ||
    normalized === '/app/revision' ||
    normalized.startsWith('/app/revision/')
  );
}

export interface EngagementTrackingInputs {
  userId: string;
  timezone?: string;
  route: string;
  sourceType: Extract<
    StudyActivitySource,
    'subject_engagement' | 'practice' | 'revision'
  > | null;
  subjectId: string | null;
  topicId?: string | null;
  questionId?: string | null;
  isLoading: boolean;
  isPostSubmitSummary: boolean;
  isTabVisible: boolean;
  isWindowFocused: boolean;
  focusTimerStatus: FocusTimerStateStatus | null;
}

export interface EngagementLeasePayload {
  tabId: string;
  userId: string;
  leaseExpiresAtMs: number;
  updatedAtMs: number;
}

interface OpenEngagementSegment {
  seq: number;
  userId: string;
  subjectId: string;
  topicId?: string;
  questionId?: string;
  sourceType: Extract<
    StudyActivitySource,
    'subject_engagement' | 'practice' | 'revision'
  >;
  startedAtMs: number;
  lastCommittedEndMs: number;
  timezone?: string;
}

export interface EngagementLeaseStorage {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
}

export type FlushRecordsCallback = (
  records: StudyActivityRecord[],
) => void | Promise<void>;

export interface EngagementCoordinatorOptions {
  tabSessionId?: string;
  inactivityThresholdMs?: number;
  leaseTtlMs?: number;
  minSegmentMs?: number;
  nowFn?: () => number;
  storage?: EngagementLeaseStorage | null;
  onFlushRecords: FlushRecordsCallback;
}

function getDefaultStorage(): EngagementLeaseStorage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * Slices a `[startedAtMs, endedAtMs]` interval cleanly at midnight boundaries
 * in `timezone` and returns deterministic idempotent `StudyActivityRecord`s.
 */
function buildMidnightSlicedActivityRecords(params: {
  tabSessionId: string;
  seq: number;
  userId: string;
  subjectId: string;
  topicId?: string;
  questionId?: string;
  sourceType: Extract<
    StudyActivitySource,
    'subject_engagement' | 'practice' | 'revision'
  >;
  startedAtMs: number;
  endedAtMs: number;
  timezone?: string;
}): StudyActivityRecord[] {
  const {
    tabSessionId,
    seq,
    userId,
    subjectId,
    topicId,
    questionId,
    sourceType,
    startedAtMs,
    endedAtMs,
    timezone,
  } = params;

  if (endedAtMs <= startedAtMs) return [];

  const nowIso = new Date(endedAtMs).toISOString();
  const records: StudyActivityRecord[] = [];
  let cursor = startedAtMs;
  let guard = 0;

  while (cursor < endedAtMs && guard < 4) {
    const curKey = formatDateKeyInTimezone(cursor, timezone);
    let lo = cursor;
    let hi = endedAtMs;
    while (hi - lo > 1000) {
      const mid = Math.floor((lo + hi) / 2);
      if (formatDateKeyInTimezone(mid, timezone) === curKey) {
        lo = mid;
      } else {
        hi = mid;
      }
    }
    const nextBoundary =
      formatDateKeyInTimezone(endedAtMs - 1, timezone) === curKey
        ? endedAtMs
        : hi;
    const durMs = Math.max(0, nextBoundary - cursor);

    if (durMs > 0) {
      const idempotencyKey = `eng:${tabSessionId}:${seq}:${curKey}`;
      const recordId = `act_eng_${tabSessionId}_${seq}_${curKey}`;
      records.push({
        id: recordId,
        userId,
        subjectId,
        topicId: topicId || undefined,
        sourceType,
        localDate: curKey,
        startedAt: new Date(cursor).toISOString(),
        endedAt: new Date(nextBoundary).toISOString(),
        durationMs: durMs,
        activeSeconds: Math.round(durMs / 1000),
        idempotencyKey,
        tabId: tabSessionId,
        metadata: questionId ? { questionId } : undefined,
        source: 'user',
        createdAt: new Date(cursor).toISOString(),
        updatedAt: nowIso,
      });
    }

    cursor = nextBoundary;
    guard += 1;
  }

  return records;
}

export class EngagementSessionCoordinator {
  public readonly tabSessionId: string;
  private inactivityThresholdMs: number;
  private readonly leaseTtlMs: number;
  private readonly minSegmentMs: number;
  private readonly nowFn: () => number;
  private readonly storage: EngagementLeaseStorage | null;
  private onFlushRecords: FlushRecordsCallback;

  private lastInteractionAtMs = 0;
  private sequenceCounter = 0;
  private openSegment: OpenEngagementSegment | null = null;
  private lastInputs: EngagementTrackingInputs | null = null;
  private lastEligibleContextKey: string | null = null;
  private channel: BroadcastChannel | null = null;

  constructor(options: EngagementCoordinatorOptions) {
    this.tabSessionId = options.tabSessionId ?? `engtab-${generateId()}`;
    this.inactivityThresholdMs =
      options.inactivityThresholdMs ?? DEFAULT_INACTIVITY_THRESHOLD_MS;
    this.leaseTtlMs = options.leaseTtlMs ?? ENGAGEMENT_LEASE_TTL_MS;
    this.minSegmentMs = options.minSegmentMs ?? ENGAGEMENT_MIN_SEGMENT_MS;
    this.nowFn = options.nowFn ?? (() => Date.now());
    this.storage =
      options.storage !== undefined ? options.storage : getDefaultStorage();
    this.onFlushRecords = options.onFlushRecords;

    if (
      typeof window !== 'undefined' &&
      typeof BroadcastChannel !== 'undefined'
    ) {
      try {
        this.channel = new BroadcastChannel(ENGAGEMENT_CHANNEL_NAME);
        this.channel.onmessage = (
          ev: MessageEvent<{ type?: string; tabId?: string }>,
        ) => {
          if (
            ev.data?.type === 'LEASE_CLAIMED' &&
            ev.data.tabId &&
            ev.data.tabId !== this.tabSessionId
          ) {
            void this.closeSegment(this.nowFn());
          }
        };
      } catch {
        this.channel = null;
      }
    }
  }

  setOnFlushRecords(cb: FlushRecordsCallback): void {
    this.onFlushRecords = cb;
  }

  setInactivityThresholdMs(ms: number): void {
    this.inactivityThresholdMs = Math.max(5_000, Math.round(ms));
  }

  getInactivityThresholdMs(): number {
    return this.inactivityThresholdMs;
  }

  isActive(): boolean {
    return this.openSegment !== null;
  }

  getActiveSubjectId(): string | null {
    return this.openSegment?.subjectId ?? null;
  }

  private readLease(): EngagementLeasePayload | null {
    if (!this.storage) return null;
    try {
      const raw = this.storage.getItem(ENGAGEMENT_LEASE_STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as EngagementLeasePayload;
    } catch {
      return null;
    }
  }

  private writeLease(payload: EngagementLeasePayload): void {
    if (!this.storage) return;
    try {
      this.storage.setItem(
        ENGAGEMENT_LEASE_STORAGE_KEY,
        JSON.stringify(payload),
      );
    } catch {
      // Non-fatal
    }
  }

  private releaseLeaseIfOwned(): void {
    const existing = this.readLease();
    if (existing?.tabId === this.tabSessionId && this.storage) {
      try {
        this.storage.removeItem(ENGAGEMENT_LEASE_STORAGE_KEY);
      } catch {
        // Non-fatal
      }
    }
  }

  /**
   * Attempts to hold or renew the single-tab engagement lease.
   * Visible & foregrounded tabs claim ownership cleanly while letting a different
   * active tab take over if it explicitly calls `claimLease=true` on interaction/focus.
   */
  private ensureLease(
    userId: string,
    nowMs: number,
    allowSteal: boolean,
  ): boolean {
    if (!this.storage) return true;
    const existing = this.readLease();
    const isExpired = !existing || existing.leaseExpiresAtMs <= nowMs;
    const isSelf = existing?.tabId === this.tabSessionId;

    if (isSelf || isExpired || allowSteal) {
      const next: EngagementLeasePayload = {
        tabId: this.tabSessionId,
        userId,
        leaseExpiresAtMs: nowMs + this.leaseTtlMs,
        updatedAtMs: nowMs,
      };
      this.writeLease(next);
      if (!isSelf && this.channel) {
        try {
          this.channel.postMessage({
            type: 'LEASE_CLAIMED',
            tabId: this.tabSessionId,
          });
        } catch {
          // Non-fatal
        }
      }
      return true;
    }

    return false;
  }

  private isContextEligible(
    inputs: EngagementTrackingInputs,
    nowMs: number,
  ): { eligible: boolean; reason?: string } {
    if (!inputs.isTabVisible) {
      return { eligible: false, reason: 'tab_hidden' };
    }
    if (!inputs.isWindowFocused) {
      return { eligible: false, reason: 'window_unfocused' };
    }
    if (inputs.focusTimerStatus === 'running') {
      return { eligible: false, reason: 'focus_mode_active' };
    }
    if (!isEligibleLearningRoute(inputs.route)) {
      return { eligible: false, reason: 'non_subject_route' };
    }
    if (!inputs.sourceType || !inputs.subjectId) {
      return { eligible: false, reason: 'no_subject' };
    }
    if (inputs.isLoading) {
      return { eligible: false, reason: 'loading' };
    }
    if (inputs.isPostSubmitSummary) {
      return { eligible: false, reason: 'post_submit_summary' };
    }
    if (
      this.lastInteractionAtMs <= 0 ||
      nowMs - this.lastInteractionAtMs > this.inactivityThresholdMs
    ) {
      return { eligible: false, reason: 'idle' };
    }
    return { eligible: true };
  }

  private matchesOpenSegment(inputs: EngagementTrackingInputs): boolean {
    if (!this.openSegment || !inputs.subjectId || !inputs.sourceType) {
      return false;
    }
    return (
      this.openSegment.userId === inputs.userId &&
      this.openSegment.subjectId === inputs.subjectId &&
      this.openSegment.sourceType === inputs.sourceType &&
      (this.openSegment.topicId ?? null) === (inputs.topicId ?? null) &&
      (this.openSegment.timezone ?? null) === (inputs.timezone ?? null)
    );
  }

  private async emitSegmentUpTo(
    seg: OpenEngagementSegment,
    endedAtMs: number,
  ): Promise<void> {
    const durationMs = endedAtMs - seg.startedAtMs;
    if (durationMs < this.minSegmentMs) return;
    const records = buildMidnightSlicedActivityRecords({
      tabSessionId: this.tabSessionId,
      seq: seg.seq,
      userId: seg.userId,
      subjectId: seg.subjectId,
      topicId: seg.topicId,
      questionId: seg.questionId,
      sourceType: seg.sourceType,
      startedAtMs: seg.startedAtMs,
      endedAtMs,
      timezone: seg.timezone,
    });
    if (records.length > 0) {
      seg.lastCommittedEndMs = endedAtMs;
      await this.onFlushRecords(records);
    }
  }

  async closeSegment(rawEndMs = this.nowFn()): Promise<void> {
    if (!this.openSegment) {
      this.releaseLeaseIfOwned();
      return;
    }
    const seg = this.openSegment;
    this.openSegment = null;

    const maxValidEndMs =
      this.lastInteractionAtMs > 0
        ? Math.min(rawEndMs, this.lastInteractionAtMs + this.inactivityThresholdMs)
        : rawEndMs;
    const boundedEndMs = Math.max(seg.startedAtMs, maxValidEndMs);

    await this.emitSegmentUpTo(seg, boundedEndMs);
    this.releaseLeaseIfOwned();
  }

  /**
   * Records a user interaction (mouse, keyboard, scroll, touch, click, route entry)
   * and evaluates tracking eligibility immediately.
   */
  async recordInteraction(
    inputs?: EngagementTrackingInputs,
    atMs = this.nowFn(),
  ): Promise<void> {
    const activeInputs = inputs ?? this.lastInputs;
    this.lastInteractionAtMs = atMs;
    if (!activeInputs) return;
    await this.syncInputs(activeInputs, atMs, true);
  }

  /**
   * Reconciles current page/focus/visibility/FocusMode inputs at `atMs`.
   * Flushes or closes open segments when context, subject, Focus status,
   * lease, or inactivity changes.
   */
  async syncInputs(
    inputs: EngagementTrackingInputs,
    atMs = this.nowFn(),
    fromUserInteraction = false,
  ): Promise<void> {
    this.lastInputs = inputs;

    const currentContextKey =
      inputs.subjectId &&
      inputs.sourceType &&
      isEligibleLearningRoute(inputs.route)
        ? `${inputs.route}|${inputs.sourceType}|${inputs.subjectId}|${inputs.topicId ?? ''}`
        : null;

    const isEnteringNewLearningContext =
      currentContextKey !== null &&
      currentContextKey !== this.lastEligibleContextKey;
    this.lastEligibleContextKey = currentContextKey;

    // Seed interaction clock when explicitly transitioning onto an eligible active surface
    if (
      (this.lastInteractionAtMs === 0 || isEnteringNewLearningContext) &&
      inputs.isTabVisible &&
      inputs.isWindowFocused &&
      inputs.subjectId &&
      !inputs.isLoading &&
      !inputs.isPostSubmitSummary &&
      inputs.focusTimerStatus !== 'running'
    ) {
      this.lastInteractionAtMs = atMs;
    }

    const { eligible } = this.isContextEligible(inputs, atMs);

    if (!eligible) {
      await this.closeSegment(atMs);
      return;
    }

    // Check / claim multi-tab lease
    const hasLease = this.ensureLease(inputs.userId, atMs, fromUserInteraction);
    if (!hasLease) {
      await this.closeSegment(atMs);
      return;
    }

    if (this.openSegment && !this.matchesOpenSegment(inputs)) {
      await this.closeSegment(atMs);
    }

    if (!this.openSegment && inputs.subjectId && inputs.sourceType) {
      this.sequenceCounter += 1;
      this.openSegment = {
        seq: this.sequenceCounter,
        userId: inputs.userId,
        subjectId: inputs.subjectId,
        topicId: inputs.topicId ?? undefined,
        questionId: inputs.questionId ?? undefined,
        sourceType: inputs.sourceType,
        startedAtMs: atMs,
        lastCommittedEndMs: atMs,
        timezone: inputs.timezone,
      };
      return;
    }

    // Renew lease & periodically flush if running long
    if (
      this.openSegment &&
      atMs - this.openSegment.lastCommittedEndMs >= ENGAGEMENT_HEARTBEAT_FLUSH_MS
    ) {
      await this.emitSegmentUpTo(this.openSegment, atMs);
    }
  }

  async flushHeartbeat(atMs = this.nowFn()): Promise<void> {
    if (!this.lastInputs) return;
    await this.syncInputs(this.lastInputs, atMs, false);
  }

  async handleExternalLeaseChange(
    lease: EngagementLeasePayload | null,
    atMs = this.nowFn(),
  ): Promise<void> {
    if (lease && lease.tabId !== this.tabSessionId && lease.leaseExpiresAtMs > atMs) {
      await this.closeSegment(atMs);
    }
  }

  resetForTests(): void {
    this.openSegment = null;
    this.lastInteractionAtMs = 0;
    this.sequenceCounter = 0;
    this.lastInputs = null;
    this.lastEligibleContextKey = null;
    this.releaseLeaseIfOwned();
  }
}

export const engagementCoordinator = new EngagementSessionCoordinator({
  onFlushRecords: () => undefined,
});
