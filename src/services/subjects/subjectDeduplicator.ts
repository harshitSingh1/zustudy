import {
  CORE_SUBJECT_TEMPLATES,
  resolveCanonicalBuiltInSubject,
  resolveCanonicalSubjectIdentity,
  stripUserPrefixedSubjectId,
} from '@/features/onboarding/constants/onboardingCatalog';
import type { SubjectPriority, SubjectRecord } from '@/types/domain';

const PRIORITY_RANK: Record<SubjectPriority, number> = {
  low: 1,
  medium: 2,
  high: 3,
};

function scoreWinningCandidate(
  sub: SubjectRecord,
  preferredCanonicalId: string | null,
): number {
  let score = 0;
  if (preferredCanonicalId && sub.id === preferredCanonicalId) score += 1000;
  if (preferredCanonicalId && stripUserPrefixedSubjectId(sub.id) === preferredCanonicalId) {
    score += 200;
  }
  if (!sub.id.includes(':')) score += 100;
  if (sub.isActive !== false) score += 50;
  if (!sub.isCustom) score += 20;
  if (sub.examIds && sub.examIds.length > 0) score += 10;
  return score;
}

function pickHigherPriority(a: SubjectPriority, b: SubjectPriority): SubjectPriority {
  return PRIORITY_RANK[b] > PRIORITY_RANK[a] ? b : a;
}

export interface SubjectDeduplicationResult {
  subjects: SubjectRecord[];
  mergedSubjectIds: Record<string, string>;
  mergedTargetByOldId: Map<string, SubjectRecord>;
  retiredIds: string[];
  changed: boolean;
}

/**
 * Deterministically deduplicates a user's subjects across:
 * 1. Exact ID collisions (keeping newest `updatedAt`),
 * 2. Canonical core subject identity (`sub_english`, `<uuid>:sub_english`, `sub-english`, legacy aliases),
 * 3. Canonical curated subject identity (`sub_physics`, `sub_banking_awareness`, etc.),
 * 4. Case-insensitive normalized subject names.
 *
 * Preserves user-created custom subjects (`isCustom: true` with non-core names), merges metadata
 * non-destructively (earliest `createdAt`, union of `examIds`, highest priority & daily target),
 * and reports `changed` so callers only persist when reconciliation actually modified records.
 */
export function reconcileSubjectCollection(
  rawSubjects: readonly SubjectRecord[],
  userId: string,
  options?: {
    ensureAllCoreSubjects?: boolean;
    preserveMissingActiveState?: boolean;
  },
): SubjectDeduplicationResult {
  const now = new Date().toISOString();
  const mergedSubjectIds: Record<string, string> = {};
  const mergedTargetByOldId = new Map<string, SubjectRecord>();
  const retiredIds: string[] = [];
  let changed = false;

  // Step 1: exact ID dedupe (keep latest updatedAt)
  const byId = new Map<string, SubjectRecord>();
  for (const sub of rawSubjects) {
    if (!sub || !sub.id || !sub.name?.trim()) {
      changed = true;
      continue;
    }
    const existing = byId.get(sub.id);
    if (!existing) {
      byId.set(sub.id, sub);
      continue;
    }
    changed = true;
    const existingTime = existing.updatedAt ? Date.parse(existing.updatedAt) : 0;
    const candidateTime = sub.updatedAt ? Date.parse(sub.updatedAt) : 0;
    if (candidateTime >= existingTime) {
      byId.set(sub.id, sub);
    }
  }

  // Step 2: group by canonical identity
  const groups = new Map<string, SubjectRecord[]>();
  const identityByGroup = new Map<
    string,
    ReturnType<typeof resolveCanonicalSubjectIdentity>
  >();

  for (const sub of byId.values()) {
    const identity = resolveCanonicalSubjectIdentity(sub);
    const groupKey = identity.identityKey;
    const list = groups.get(groupKey) ?? [];
    list.push(sub);
    groups.set(groupKey, list);
    if (!identityByGroup.has(groupKey)) {
      identityByGroup.set(groupKey, identity);
    }
  }

  const canonicalByCoreKey = new Map<string, SubjectRecord>();
  const nonCoreRecords: SubjectRecord[] = [];
  const seenNormalizedNames = new Map<string, SubjectRecord>();

  for (const [groupKey, list] of groups.entries()) {
    const identity = identityByGroup.get(groupKey)!;
    const preferredId =
      identity.coreTemplate?.id ?? identity.curatedOption?.id ?? null;

    // Sort candidates so the best winning record is first
    const sorted = [...list].sort((a, b) => {
      const scoreDiff =
        scoreWinningCandidate(b, preferredId) -
        scoreWinningCandidate(a, preferredId);
      if (scoreDiff !== 0) return scoreDiff;
      return (a.createdAt || '').localeCompare(b.createdAt || '');
    });

    const primary = sorted[0]!;
    if (sorted.length > 1) {
      changed = true;
    }

    // Preserve single non-prefixed custom/test fixture IDs (e.g. `subj-physics`, `subj_phys`, `subj-english`)
    // when no duplicate or `<uuid>:` prefix exists, while normalizing `<uuid>:*` and legacy `sub-*` IDs.
    const isExplicitNonLegacySingle =
      sorted.length === 1 &&
      !primary.id.includes(':') &&
      !primary.id.startsWith('sub-') &&
      preferredId !== null &&
      primary.id !== preferredId;

    const canonicalId =
      preferredId &&
      (primary.id.includes(':') || primary.id.startsWith('sub-'))
        ? preferredId
        : primary.id;

    let priority = primary.priority;
    let dailyTargetMinutes = primary.dailyTargetMinutes;
    let createdAt = primary.createdAt || now;
    let updatedAt = primary.updatedAt || now;
    let isActive = primary.isActive;
    const examIdsSet = new Set<string>(primary.examIds ?? []);

    for (const extra of sorted.slice(1)) {
      priority = pickHigherPriority(priority, extra.priority);
      dailyTargetMinutes = Math.max(dailyTargetMinutes, extra.dailyTargetMinutes);
      if (extra.createdAt && extra.createdAt < createdAt) {
        createdAt = extra.createdAt;
      }
      if (extra.updatedAt && extra.updatedAt > updatedAt) {
        updatedAt = extra.updatedAt;
      }
      if (extra.isActive !== false) {
        isActive = true;
      }
      for (const eid of extra.examIds ?? []) {
        examIdsSet.add(eid);
      }
    }

    let winningRecord: SubjectRecord;
    if (identity.kind === 'core' && identity.coreTemplate && !isExplicitNonLegacySingle) {
      const tpl = identity.coreTemplate;
      const needsCanonicalFieldUpdate =
        primary.id !== canonicalId ||
        primary.name !== tpl.name ||
        primary.subjectKey !== tpl.subjectKey ||
        primary.isCustom !== false ||
        primary.userId !== userId ||
        (!options?.preserveMissingActiveState && primary.isActive === false);

      if (needsCanonicalFieldUpdate || sorted.length > 1) {
        changed = true;
      }

      winningRecord = {
        ...primary,
        id: canonicalId,
        userId,
        subjectKey: tpl.subjectKey,
        name: tpl.name,
        description: tpl.description,
        iconKey: tpl.iconKey,
        colorKey: tpl.colorKey,
        priority,
        dailyTargetMinutes,
        examIds: Array.from(examIdsSet),
        isCustom: false,
        isActive: options?.preserveMissingActiveState ? isActive : true,
        createdAt,
        updatedAt: sorted.length > 1 || needsCanonicalFieldUpdate ? now : updatedAt,
      };
      canonicalByCoreKey.set(tpl.subjectKey, winningRecord);
      seenNormalizedNames.set(tpl.name.toLowerCase(), winningRecord);
    } else if (identity.kind === 'curated' && identity.curatedOption && !isExplicitNonLegacySingle) {
      const opt = identity.curatedOption;
      const needsUpdate =
        primary.id !== canonicalId ||
        primary.name !== opt.name ||
        primary.subjectKey !== opt.subjectKey ||
        primary.isCustom !== false ||
        primary.userId !== userId;

      if (needsUpdate || sorted.length > 1) {
        changed = true;
      }

      winningRecord = {
        ...primary,
        id: canonicalId,
        userId,
        subjectKey: opt.subjectKey,
        name: opt.name,
        description: primary.description || opt.description,
        iconKey: primary.iconKey || opt.iconKey,
        colorKey: primary.colorKey || opt.colorKey,
        priority,
        dailyTargetMinutes,
        examIds: Array.from(examIdsSet),
        isCustom: false,
        isActive,
        createdAt,
        updatedAt: sorted.length > 1 || needsUpdate ? now : updatedAt,
      };

      const normName = winningRecord.name.trim().toLowerCase();
      if (!seenNormalizedNames.has(normName)) {
        seenNormalizedNames.set(normName, winningRecord);
        nonCoreRecords.push(winningRecord);
      } else {
        const collision = seenNormalizedNames.get(normName)!;
        changed = true;
        for (const dup of sorted) {
          if (dup.id !== collision.id) {
            mergedSubjectIds[dup.id] = collision.id;
            mergedTargetByOldId.set(dup.id, collision);
            retiredIds.push(dup.id);
          }
        }
        continue;
      }
    } else {
      const normName = primary.name.trim().toLowerCase();
      if (seenNormalizedNames.has(normName)) {
        const existingTarget = seenNormalizedNames.get(normName)!;
        changed = true;
        for (const dup of sorted) {
          if (dup.id !== existingTarget.id) {
            mergedSubjectIds[dup.id] = existingTarget.id;
            mergedTargetByOldId.set(dup.id, existingTarget);
            retiredIds.push(dup.id);
          }
        }
        continue;
      }
      winningRecord = {
        ...primary,
        userId,
        priority,
        dailyTargetMinutes,
        examIds: Array.from(examIdsSet),
        isActive,
        createdAt,
        updatedAt: sorted.length > 1 ? now : updatedAt,
      };
      seenNormalizedNames.set(normName, winningRecord);
      nonCoreRecords.push(winningRecord);
    }

    for (const candidate of sorted) {
      if (candidate.id !== winningRecord.id) {
        changed = true;
        mergedSubjectIds[candidate.id] = winningRecord.id;
        mergedTargetByOldId.set(candidate.id, winningRecord);
        retiredIds.push(candidate.id);
      }
    }
  }

  // Step 3: Optionally ensure all 7 core subjects exist
  if (options?.ensureAllCoreSubjects) {
    for (const tpl of CORE_SUBJECT_TEMPLATES) {
      if (!canonicalByCoreKey.has(tpl.subjectKey)) {
        const collision = seenNormalizedNames.get(tpl.name.toLowerCase());
        if (collision) continue;
        changed = true;
        const created: SubjectRecord = {
          id: tpl.id,
          userId,
          subjectKey: tpl.subjectKey,
          name: tpl.name,
          description: tpl.description,
          category: 'competitive',
          iconKey: tpl.iconKey,
          colorKey: tpl.colorKey,
          priority: tpl.priority,
          difficulty: tpl.difficulty,
          dailyTargetMinutes: tpl.dailyTargetMinutes,
          examIds: [],
          isActive: true,
          isCustom: false,
          displayOrder: 0,
          source: 'user',
          createdAt: now,
          updatedAt: now,
        };
        canonicalByCoreKey.set(tpl.subjectKey, created);
      }
    }
  }

  // Step 4: Deterministic ordering: 7 core templates in canonical order, then curated/custom
  const orderedCore: SubjectRecord[] = [];
  for (const tpl of CORE_SUBJECT_TEMPLATES) {
    const found = canonicalByCoreKey.get(tpl.subjectKey);
    if (found) orderedCore.push(found);
  }

  const combinedRaw = [...orderedCore, ...nonCoreRecords];
  const combined = combinedRaw.map((item, idx) => {
    if (item.displayOrder !== idx) {
      return { ...item, displayOrder: idx };
    }
    return item;
  });

  return {
    subjects: combined,
    mergedSubjectIds,
    mergedTargetByOldId,
    retiredIds,
    changed,
  };
}

/**
 * Resolves any stale/legacy/prefixed subject ID to its winning canonical subject ID if present
 * in the provided subject collection.
 */
export function resolveCanonicalTargetSubject(
  rawSubjectId: string,
  subjects: readonly SubjectRecord[],
  explicitRemap?: Readonly<Record<string, string>>,
): SubjectRecord | null {
  if (!rawSubjectId) return null;
  const mappedId = explicitRemap?.[rawSubjectId];
  if (mappedId) {
    const found = subjects.find((s) => s.id === mappedId);
    if (found) return found;
  }

  const direct = subjects.find((s) => s.id === rawSubjectId);
  if (direct) return direct;

  const stripped = stripUserPrefixedSubjectId(rawSubjectId);
  if (stripped !== rawSubjectId) {
    const byStripped = subjects.find((s) => s.id === stripped);
    if (byStripped) return byStripped;
  }

  const canonical = resolveCanonicalBuiltInSubject(rawSubjectId);
  if (canonical) {
    const byCoreKey = subjects.find(
      (s) =>
        s.subjectKey === canonical.subjectKey ||
        resolveCanonicalBuiltInSubject(s.name, s.subjectKey)?.subjectKey ===
          canonical.subjectKey,
    );
    if (byCoreKey) return byCoreKey;
  }

  return null;
}
