import {
  CORE_SUBJECT_TEMPLATES,
  CURATED_ALL_SUBJECT_OPTIONS,
  isDeprecatedLegacySubjectName,
  resolveCanonicalBuiltInSubject,
  resolveCanonicalSubjectIdentity,
} from '@/features/onboarding/constants/onboardingCatalog';
import { DEMO_USER_ID } from '@/lib/constants/app';
import {
  isDisallowedImageReasoningText,
  resolveReplacementForLegacyPkTopic,
} from '@/services/questionBank/approvedCurriculum';
import { STARTER_TAXONOMY_TOPICS } from '@/services/questionBank/starterTaxonomy';
import type { SubjectRepository } from '@/services/repositories/interfaces/SubjectRepository';
import { formatLocalDateKey } from '@/services/repositories/local/localDashboardRepository';
import type { VersionedStore } from '@/services/storage/versionedStore';
import { reconcileAndValidateStudySession } from '@/services/analytics/studyTimeAggregator';
import { PROVISIONAL_SUBJECT_TARGET_MINUTES } from '@/services/student/availabilityGoalCalculator';
import { recordBelongsToLocalUser } from '@/services/student/localUserOwnership';
import {
  buildMergedNormalizedStudySlices,
  computeUnifiedDailySnapshot,
} from '@/services/studyTracking/studyGoalEngine';
import { reconcileSubjectCollection } from '@/services/subjects/subjectDeduplicator';
import {
  buildCanonicalTopicsForSubject,
  computeSubjectQuestionSyllabusProgress,
} from '@/services/subjects/topicProgressCalculator';
import type {
  ActiveFocusTimerRecord,
  DailyGoalSnapshot,
  DailySubjectTarget,
  GoalRecord,
  MistakeNotebookEntry,
  PlannerPreferences,
  QuizAttemptRecord,
  RecordedStudySession,
  SavedQuestionEntry,
  StudentOnboardingProfile,
  StudentPersonalizationProfile,
  StudentSubject,
  StudyActivityRecord,
  SubjectDeletionImpact,
  SubjectMigrationResult,
  SubjectRecord,
  SubjectTargetSource,
  SubjectUpsertInput,
  SubjectWithMetrics,
  TimetableSessionBlock,
  TopicProgressSummary,
  TopicRecord,
  TopicStatus,
  TopicUpsertInput,
} from '@/types/domain';

function createUniqueId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function slugifySubjectKey(name: string): string {
  return (
    name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'custom_subject'
  );
}

/**
 * Calculates topic completion metrics strictly from actual topic status records.
 * Never fabricates progress or auto-marks topics from study duration.
 */
export function computeTopicProgressSummary(topics: TopicRecord[]): TopicProgressSummary {
  const totalTopics = topics.length;
  if (totalTopics === 0) {
    return {
      totalTopics: 0,
      completedTopics: 0,
      inProgressTopics: 0,
      notStartedTopics: 0,
      needsRevisionTopics: 0,
      completionPercentage: 0,
      totalEstimatedMinutes: 0,
    };
  }

  let completedTopics = 0;
  let inProgressTopics = 0;
  let notStartedTopics = 0;
  let needsRevisionTopics = 0;
  let totalEstimatedMinutes = 0;

  for (const t of topics) {
    totalEstimatedMinutes += t.estimatedMinutes;
    if (t.status === 'completed') {
      completedTopics += 1;
    } else if (t.status === 'in_progress') {
      inProgressTopics += 1;
    } else if (t.status === 'needs_revision') {
      needsRevisionTopics += 1;
    } else {
      notStartedTopics += 1;
    }
  }

  const completionPercentage = Math.min(
    100,
    Math.round((completedTopics / totalTopics) * 100),
  );

  return {
    totalTopics,
    completedTopics,
    inProgressTopics,
    notStartedTopics,
    needsRevisionTopics,
    completionPercentage,
    totalEstimatedMinutes,
  };
}

export function subjectRecordToStudentSubject(record: SubjectRecord): StudentSubject {
  return {
    id: record.id,
    subjectKey: record.subjectKey,
    name: record.name,
    description: record.description,
    category: record.category,
    iconKey: record.iconKey,
    colorKey: record.colorKey,
    priority: record.priority,
    difficulty: record.difficulty,
    dailyTargetMinutes: record.dailyTargetMinutes,
    targetCompletionDate: record.targetCompletionDate,
    isActive: record.isActive,
    examIds: record.examIds,
    isCustom: record.isCustom,
  };
}

export function studentSubjectToSubjectRecord(
  subject: StudentSubject,
  userId: string,
  displayOrder: number,
  defaultDailyTargetMinutes = PROVISIONAL_SUBJECT_TARGET_MINUTES,
  existing?: SubjectRecord,
): SubjectRecord {
  const now = new Date().toISOString();
  return {
    id: subject.id,
    userId,
    subjectKey: subject.subjectKey || slugifySubjectKey(subject.name),
    name: subject.name.trim(),
    description: subject.description ?? existing?.description,
    category: subject.category,
    iconKey: subject.iconKey || existing?.iconKey || 'book-open',
    colorKey: subject.colorKey || existing?.colorKey || 'sky',
    priority: subject.priority,
    difficulty: subject.difficulty,
    dailyTargetMinutes:
      subject.dailyTargetMinutes ?? existing?.dailyTargetMinutes ?? defaultDailyTargetMinutes,
    targetSource: existing?.targetSource ?? 'provisional',
    examIds: subject.examIds ?? existing?.examIds ?? [],
    targetCompletionDate: subject.targetCompletionDate ?? existing?.targetCompletionDate,
    isActive: subject.isActive ?? existing?.isActive ?? true,
    isCustom: Boolean(subject.isCustom),
    displayOrder: existing?.displayOrder ?? displayOrder,
    source: existing?.source ?? 'user',
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
}

export interface LocalSubjectDependentStores {
  goalsStore?: VersionedStore<GoalRecord[]>;
  quizAttemptsStore?: VersionedStore<QuizAttemptRecord[]>;
  revisionNotebookStore?: VersionedStore<MistakeNotebookEntry[]>;
  revisionSavedStore?: VersionedStore<SavedQuestionEntry[]>;
  focusActiveTimerStore?: VersionedStore<ActiveFocusTimerRecord | null>;
  gamificationProfileStore?: VersionedStore<StudentPersonalizationProfile>;
  activityRecordsStore?: VersionedStore<StudyActivityRecord[]>;
  dailySubjectTargetsStore?: VersionedStore<DailySubjectTarget[]>;
  plannerPreferencesStore?: VersionedStore<PlannerPreferences>;
}

export function createLocalSubjectRepository(
  subjectsStore: VersionedStore<SubjectRecord[]>,
  topicsStore: VersionedStore<TopicRecord[]>,
  onboardingProfileStore: VersionedStore<StudentOnboardingProfile>,
  timetableBlocksStore: VersionedStore<TimetableSessionBlock[]>,
  recordedSessionsStore: VersionedStore<RecordedStudySession[]>,
  dependentStores?: LocalSubjectDependentStores,
): SubjectRepository {
  function syncSubjectsToOnboardingProfile(userId: string, userSubjects: SubjectRecord[]): void {
    const existingProfile = onboardingProfileStore.read();
    if (
      !existingProfile ||
      !recordBelongsToLocalUser(existingProfile.userId, userId, existingProfile.userId)
    ) {
      return;
    }
    const mappedSubjects: StudentSubject[] = [...userSubjects]
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .map(subjectRecordToStudentSubject);

    onboardingProfileStore.write({
      ...existingProfile,
      subjects: mappedSubjects,
      updatedAt: new Date().toISOString(),
    });
  }

  /**
   * Updates all foreign-key references across dependent stores when legacy duplicate
   * subjects are consolidated into a canonical subject record.
   */
  function repointDependentSubjectReferences(
    userId: string,
    mergedIdToTargetRecord: Map<string, SubjectRecord>,
  ): void {
    if (mergedIdToTargetRecord.size === 0) return;
    const now = new Date().toISOString();
    const profileUserId = onboardingProfileStore.read()?.userId;

    // 1. Timetable blocks (including occurrence overrides)
    const allBlocks = timetableBlocksStore.read() ?? [];
    let blocksChanged = false;
    const updatedBlocks = allBlocks.map((block) => {
      if (!recordBelongsToLocalUser(block.userId, userId, profileUserId)) return block;
      const target = mergedIdToTargetRecord.get(block.subjectId);
      let nextBlock = block;
      if (target) {
        blocksChanged = true;
        nextBlock = {
          ...nextBlock,
          subjectId: target.id,
          subjectName: target.name,
          iconKey: target.iconKey,
          colorKey: target.colorKey,
          updatedAt: now,
        };
      }
      if (nextBlock.overrides && Object.keys(nextBlock.overrides).length > 0) {
        let overridesChanged = false;
        const nextOverrides = { ...nextBlock.overrides };
        for (const [dateKey, ov] of Object.entries(nextOverrides)) {
          if (ov.subjectId && mergedIdToTargetRecord.has(ov.subjectId)) {
            const ovTarget = mergedIdToTargetRecord.get(ov.subjectId)!;
            overridesChanged = true;
            nextOverrides[dateKey] = {
              ...ov,
              subjectId: ovTarget.id,
              subjectName: ovTarget.name,
              iconKey: ovTarget.iconKey,
              colorKey: ovTarget.colorKey,
            };
          }
        }
        if (overridesChanged) {
          blocksChanged = true;
          nextBlock = { ...nextBlock, overrides: nextOverrides, updatedAt: now };
        }
      }
      return nextBlock;
    });
    if (blocksChanged) {
      timetableBlocksStore.write(updatedBlocks);
    }

    // 2. Recorded study sessions (timer & manual history)
    const allSessions = recordedSessionsStore.read() ?? [];
    let sessionsChanged = false;
    const updatedSessions = allSessions.map((session) => {
      if (!recordBelongsToLocalUser(session.userId, userId, profileUserId)) return session;
      const target = mergedIdToTargetRecord.get(session.subjectId);
      if (!target) return session;
      sessionsChanged = true;
      return {
        ...session,
        subjectId: target.id,
        subjectName: target.name,
      };
    });
    if (sessionsChanged) {
      recordedSessionsStore.write(updatedSessions);
    }

    // 3. Topics (repoint subjectId AND merge duplicate topic rows under the same subject)
    const allTopics = topicsStore.read() ?? [];
    let topicsChanged = false;
    const updatedTopicsRaw = allTopics.map((topic) => {
      if (!recordBelongsToLocalUser(topic.userId, userId, profileUserId)) return topic;
      const target = mergedIdToTargetRecord.get(topic.subjectId);
      if (!target || target.id === topic.subjectId) return topic;
      topicsChanged = true;
      return {
        ...topic,
        subjectId: target.id,
        updatedAt: now,
      };
    });
    const topicDedupeMap = new Map<string, TopicRecord>();
    const preservedForeignTopics: TopicRecord[] = [];
    const STATUS_RANK: Record<TopicStatus, number> = {
      not_started: 0,
      in_progress: 1,
      needs_revision: 2,
      completed: 3,
    };
    for (const topic of updatedTopicsRaw) {
      if (!recordBelongsToLocalUser(topic.userId, userId, profileUserId)) {
        preservedForeignTopics.push(topic);
        continue;
      }
      const dedupeKey = `${topic.subjectId}::${(topic.topicCode || topic.name).trim().toLowerCase()}`;
      const existing = topicDedupeMap.get(dedupeKey);
      if (!existing) {
        topicDedupeMap.set(dedupeKey, topic);
        continue;
      }
      topicsChanged = true;
      const keepIncomingStatus = STATUS_RANK[topic.status] > STATUS_RANK[existing.status];
      topicDedupeMap.set(dedupeKey, {
        ...existing,
        status: keepIncomingStatus ? topic.status : existing.status,
        completedAt: existing.completedAt ?? topic.completedAt,
        notes: existing.notes?.trim() ? existing.notes : topic.notes,
        updatedAt: topic.updatedAt > existing.updatedAt ? topic.updatedAt : existing.updatedAt,
      });
    }
    if (topicsChanged) {
      topicsStore.write([...preservedForeignTopics, ...Array.from(topicDedupeMap.values())]);
    }

    // 4. Study Goals
    if (dependentStores?.goalsStore) {
      const allGoals = dependentStores.goalsStore.read() ?? [];
      let goalsChanged = false;
      const updatedGoals = allGoals.map((goal) => {
        if (!recordBelongsToLocalUser(goal.userId, userId, profileUserId) || !goal.subjectId) {
          return goal;
        }
        const target = mergedIdToTargetRecord.get(goal.subjectId);
        if (!target) return goal;
        goalsChanged = true;
        return {
          ...goal,
          subjectId: target.id,
          updatedAt: now,
        };
      });
      if (goalsChanged) {
        dependentStores.goalsStore.write(updatedGoals);
      }
    }

    // 5. Quiz Attempts
    if (dependentStores?.quizAttemptsStore) {
      const allAttempts = dependentStores.quizAttemptsStore.read() ?? [];
      let attemptsChanged = false;
      const updatedAttempts = allAttempts.map((attempt) => {
        if (!recordBelongsToLocalUser(attempt.userId, userId, profileUserId)) return attempt;
        const origIds = attempt.config?.subjectIds ?? [];
        const mappedIds = Array.from(
          new Set(
            origIds.map((id) => mergedIdToTargetRecord.get(id)?.id ?? id),
          ),
        );
        if (
          mappedIds.length === origIds.length &&
          mappedIds.every((id, i) => id === origIds[i])
        ) {
          return attempt;
        }
        attemptsChanged = true;
        return {
          ...attempt,
          config: {
            ...attempt.config,
            subjectIds: mappedIds,
          },
        };
      });
      if (attemptsChanged) {
        dependentStores.quizAttemptsStore.write(updatedAttempts);
      }
    }

    // 6. Mistake Notebook & Saved Questions
    if (dependentStores?.revisionNotebookStore) {
      const entries = dependentStores.revisionNotebookStore.read() ?? [];
      let changed = false;
      const updated = entries.map((entry) => {
        if (entry.userId !== userId) return entry;
        const target = mergedIdToTargetRecord.get(entry.globalSubjectId);
        if (!target) return entry;
        changed = true;
        return {
          ...entry,
          globalSubjectId: target.id,
          subjectName: target.name,
          updatedAt: now,
        };
      });
      if (changed) {
        dependentStores.revisionNotebookStore.write(updated);
      }
    }

    if (dependentStores?.revisionSavedStore) {
      const savedList = dependentStores.revisionSavedStore.read() ?? [];
      let changed = false;
      const updated = savedList.map((item) => {
        if (item.userId !== userId) return item;
        const target = mergedIdToTargetRecord.get(item.globalSubjectId);
        if (!target) return item;
        changed = true;
        return {
          ...item,
          globalSubjectId: target.id,
          subjectName: target.name,
          updatedAt: now,
        };
      });
      if (changed) {
        dependentStores.revisionSavedStore.write(updated);
      }
    }

    // 7. Active Focus Timer
    if (dependentStores?.focusActiveTimerStore) {
      const activeTimer = dependentStores.focusActiveTimerStore.read();
      if (activeTimer && activeTimer.userId === userId && activeTimer.subjectId) {
        const target = mergedIdToTargetRecord.get(activeTimer.subjectId);
        if (target) {
          dependentStores.focusActiveTimerStore.write({
            ...activeTimer,
            subjectId: target.id,
            subjectName: target.name,
          });
        }
      }
    }

    // 8. Favorite Subject IDs in Personalization Profile
    if (dependentStores?.gamificationProfileStore) {
      const gamProfile = dependentStores.gamificationProfileStore.read();
      if (
        gamProfile &&
        recordBelongsToLocalUser(gamProfile.userId, userId, profileUserId) &&
        Array.isArray(gamProfile.favoriteSubjectIds) &&
        gamProfile.favoriteSubjectIds.length > 0
      ) {
        let favChanged = false;
        const mappedFavs: string[] = [];
        for (const favId of gamProfile.favoriteSubjectIds) {
          const target = mergedIdToTargetRecord.get(favId);
          const nextId = target ? target.id : favId;
          if (target && target.id !== favId) favChanged = true;
          if (!mappedFavs.includes(nextId)) mappedFavs.push(nextId);
        }
        if (favChanged || mappedFavs.length !== gamProfile.favoriteSubjectIds.length) {
          dependentStores.gamificationProfileStore.write({
            ...gamProfile,
            favoriteSubjectIds: mappedFavs,
            updatedAt: now,
          });
        }
      }
    }

    // 9. Study Activity Records (engagement, practice, revision, manual plan completion)
    if (dependentStores?.activityRecordsStore) {
      const allActivities = dependentStores.activityRecordsStore.read() ?? [];
      let activitiesChanged = false;
      const updatedActivities = allActivities.map((act) => {
        if (
          !recordBelongsToLocalUser(act.userId, userId, profileUserId) ||
          !act.subjectId
        ) {
          return act;
        }
        const target = mergedIdToTargetRecord.get(act.subjectId);
        if (!target || target.id === act.subjectId) return act;
        activitiesChanged = true;
        return {
          ...act,
          subjectId: target.id,
          updatedAt: now,
        };
      });
      if (activitiesChanged) {
        dependentStores.activityRecordsStore.write(updatedActivities);
      }
    }

    // 10. Daily Subject Targets
    if (dependentStores?.dailySubjectTargetsStore) {
      const allTargets = dependentStores.dailySubjectTargetsStore.read() ?? [];
      let targetsChanged = false;
      const updatedTargets = allTargets.map((tgt) => {
        if (!recordBelongsToLocalUser(tgt.userId, userId, profileUserId)) {
          return tgt;
        }
        const target = mergedIdToTargetRecord.get(tgt.subjectId);
        if (!target || target.id === tgt.subjectId) return tgt;
        targetsChanged = true;
        return {
          ...tgt,
          subjectId: target.id,
          updatedAt: now,
        };
      });
      if (targetsChanged) {
        dependentStores.dailySubjectTargetsStore.write(updatedTargets);
      }
    }
  }

  /**
   * Consolidates duplicate / legacy built-in subjects into single canonical records,
   * preserves curated and user-created custom subjects, updates all dependent
   * foreign keys, and optionally ensures all 7 core built-in subjects exist.
   */
  function migrateUserSubjectsInternal(
    userId: string,
    rawSubjects: SubjectRecord[],
    options?: { ensureAllCoreSubjects?: boolean },
  ): SubjectMigrationResult & { changed: boolean; retiredIds: string[] } {
    const dedup = reconcileSubjectCollection(rawSubjects, userId, {
      ensureAllCoreSubjects: options?.ensureAllCoreSubjects,
      preserveMissingActiveState: false,
    });

    if (dedup.mergedTargetByOldId.size > 0) {
      repointDependentSubjectReferences(userId, dedup.mergedTargetByOldId);
    }

    return {
      migratedCount: dedup.retiredIds.length + (dedup.changed ? 1 : 0),
      mergedSubjectIds: dedup.mergedSubjectIds,
      subjects: dedup.subjects,
      changed: dedup.changed,
      retiredIds: dedup.retiredIds,
    };
  }

  function ensureHydratedFromOnboarding(userId: string): SubjectRecord[] {
    const allSubjects = subjectsStore.read() ?? [];
    const onboardingProfile = onboardingProfileStore.read();
    const rawUserSubjects = allSubjects
      .filter((s) =>
        recordBelongsToLocalUser(s.userId, userId, onboardingProfile?.userId),
      )
      .sort((a, b) => a.displayOrder - b.displayOrder);

    let userSubjects = rawUserSubjects;
    let initialOnboardingHydrated = false;

    if (
      userSubjects.length === 0 &&
      onboardingProfile &&
      recordBelongsToLocalUser(onboardingProfile.userId, userId, onboardingProfile.userId) &&
      onboardingProfile.subjects.length > 0
    ) {
      userSubjects = onboardingProfile.subjects.map((sub, idx) =>
        studentSubjectToSubjectRecord(
          sub,
          userId,
          idx,
          PROVISIONAL_SUBJECT_TARGET_MINUTES,
        ),
      );
      initialOnboardingHydrated = true;
    }

    // Detect legacy built-ins, missing core subjects, OR ANY duplicates (by id, canonical identity, or name)
    const hasDeprecatedBuiltIn = userSubjects.some(
      (s) => !s.isCustom && isDeprecatedLegacySubjectName(s.name),
    );
    const nonCustomSubjects = userSubjects.filter((s) => !s.isCustom);
    const allNonCustomAreCanonicalCore =
      nonCustomSubjects.length > 0 &&
      nonCustomSubjects.every((s) =>
        Boolean(
          resolveCanonicalBuiltInSubject(s.name, s.subjectKey) ??
            resolveCanonicalBuiltInSubject(s.id),
        ),
      );
    const presentCanonicalKeys = new Set(
      nonCustomSubjects
        .map(
          (s) =>
            resolveCanonicalBuiltInSubject(s.name, s.subjectKey)?.subjectKey ??
            resolveCanonicalBuiltInSubject(s.id)?.subjectKey,
        )
        .filter((key): key is string => Boolean(key)),
    );
    const isMissingCanonicalCoreSubjects =
      allNonCustomAreCanonicalCore &&
      CORE_SUBJECT_TEMPLATES.some((tpl) => !presentCanonicalKeys.has(tpl.subjectKey));

    // Check if there are duplicate IDs, canonical keys, or normalized names
    const identitySeen = new Set<string>();
    const idSeen = new Set<string>();
    let hasDuplicatesOrPrefixedIds = false;
    for (const s of userSubjects) {
      if (idSeen.has(s.id) || s.id.includes(':')) {
        hasDuplicatesOrPrefixedIds = true;
        break;
      }
      idSeen.add(s.id);
      const ident = resolveCanonicalSubjectIdentity(s).identityKey;
      if (identitySeen.has(ident)) {
        hasDuplicatesOrPrefixedIds = true;
        break;
      }
      identitySeen.add(ident);
    }

    if (
      hasDeprecatedBuiltIn ||
      isMissingCanonicalCoreSubjects ||
      hasDuplicatesOrPrefixedIds
    ) {
      const migration = migrateUserSubjectsInternal(userId, userSubjects, {
        ensureAllCoreSubjects: hasDeprecatedBuiltIn || isMissingCanonicalCoreSubjects,
      });
      if (migration.changed || initialOnboardingHydrated) {
        const otherUsers = (subjectsStore.read() ?? []).filter(
          (s) => !recordBelongsToLocalUser(s.userId, userId, onboardingProfile?.userId),
        );
        subjectsStore.write([...otherUsers, ...migration.subjects]);
        if (migration.retiredIds.length > 0 || hasDeprecatedBuiltIn) {
          syncSubjectsToOnboardingProfile(userId, migration.subjects);
        }
      }
      return migration.subjects;
    }

    if (initialOnboardingHydrated) {
      const otherUsers = allSubjects.filter(
        (s) => !recordBelongsToLocalUser(s.userId, userId, onboardingProfile?.userId),
      );
      subjectsStore.write([...otherUsers, ...userSubjects]);
    }

    return userSubjects;
  }

  function readAndReconcileTopics(): TopicRecord[] {
    const rawTopics = topicsStore.read() ?? [];
    let changed = false;

    const starterByName = new Map(
      STARTER_TAXONOMY_TOPICS.map((t) => [t.name.trim().toLowerCase(), t]),
    );
    const starterById = new Map(
      STARTER_TAXONOMY_TOPICS.map((t) => [t.id, t]),
    );

    const reconciled: TopicRecord[] = [];
    for (const topic of rawTopics) {
      if (isDisallowedImageReasoningText(topic.name)) {
        changed = true;
        continue;
      }

      const normName = topic.name.trim().toLowerCase();
      // Handle old title of Reading Comprehension -> Reading Comprehension & Sentence Improvement
      const matchedStarter =
        starterById.get(topic.id) ??
        starterByName.get(normName) ??
        (normName === 'reading comprehension'
          ? starterById.get('tax_topic_eng_comprehension')
          : undefined);

      if (matchedStarter) {
        if (
          topic.topicCode !== matchedStarter.topicCode ||
          topic.name !== matchedStarter.name ||
          topic.nameHi !== matchedStarter.nameHi ||
          topic.chapterName !== matchedStarter.chapterName ||
          topic.chapterNameHi !== matchedStarter.chapterNameHi
        ) {
          changed = true;
          reconciled.push({
            ...topic,
            topicCode: matchedStarter.topicCode,
            name: matchedStarter.name,
            nameHi: matchedStarter.nameHi,
            chapterName: matchedStarter.chapterName,
            chapterNameHi: matchedStarter.chapterNameHi,
          });
          continue;
        }
        reconciled.push(topic);
        continue;
      }

      // Check if this is a legacy standalone Professional Knowledge topic
      const isPkSubject =
        topic.subjectId === 'subj-professional-knowledge' ||
        topic.subjectId.toLowerCase().includes('professional');
      if (isPkSubject && topic.source !== 'user') {
        const replacementTopicId = resolveReplacementForLegacyPkTopic(topic.name);
        if (replacementTopicId) {
          const replacementStarter = starterById.get(replacementTopicId.replacementTopicId);
          if (replacementStarter) {
            changed = true;
            reconciled.push({
              ...topic,
              topicCode: replacementStarter.topicCode,
              name: replacementStarter.name,
              nameHi: replacementStarter.nameHi,
              chapterName: replacementStarter.chapterName,
              chapterNameHi: replacementStarter.chapterNameHi,
            });
            continue;
          }
        } else if (!topic.isDeprecatedHistorical) {
          changed = true;
          reconciled.push({
            ...topic,
            isDeprecatedHistorical: true,
          });
          continue;
        }
      }

      reconciled.push(topic);
    }

    const dedupedReconciled: TopicRecord[] = [];
    const seenTopicIdInStore = new Set<string>();
    const seenSubjectTopicKey = new Map<string, number>();

    for (const topic of reconciled) {
      if (seenTopicIdInStore.has(topic.id)) {
        changed = true;
        continue;
      }
      const cleanKeyName = (topic.name.includes(':')
        ? topic.name.split(':').slice(1).join(':').trim()
        : topic.name.trim()
      ).toLowerCase();
      const subjectKey = `${topic.subjectId}::${(topic.topicCode || cleanKeyName).toUpperCase()}`;
      const existingIdx = seenSubjectTopicKey.get(subjectKey);
      if (existingIdx !== undefined) {
        changed = true;
        const existing = dedupedReconciled[existingIdx];
        // Keep whichever has the canonical starter id or richer status
        if (starterById.has(topic.id) && !starterById.has(existing.id)) {
          dedupedReconciled[existingIdx] = {
            ...topic,
            notes: topic.notes?.trim() ? topic.notes : existing.notes,
          };
          seenTopicIdInStore.add(topic.id);
        }
        continue;
      }
      seenTopicIdInStore.add(topic.id);
      seenSubjectTopicKey.set(subjectKey, dedupedReconciled.length);
      dedupedReconciled.push(topic);
    }

    if (changed) {
      topicsStore.write(dedupedReconciled);
    }

    return dedupedReconciled.filter((t) => !t.isDeprecatedHistorical);
  }

  function buildSubjectMetrics(
    subject: SubjectRecord,
    allTopics: TopicRecord[],
    allSessions: RecordedStudySession[],
    todayKey: string,
    quizAttempts: QuizAttemptRecord[] = [],
    userId: string = DEMO_USER_ID,
    unifiedToday?: DailyGoalSnapshot,
    historicalExtraMinutesBySubject?: Map<string, number>,
  ): SubjectWithMetrics {
    const subjectTopics = buildCanonicalTopicsForSubject({
      subject,
      storedTopics: allTopics,
      quizAttempts,
      userId,
    });

    const topicProgress = computeTopicProgressSummary(subjectTopics);

    const subSnap = unifiedToday?.bySubject[subject.id];
    const effectiveTargetMinutes =
      subSnap !== undefined
        ? subSnap.targetMinutes
        : subject.dailyTargetMinutes ?? PROVISIONAL_SUBJECT_TARGET_MINUTES;
    const effectiveTargetSource: SubjectTargetSource =
      subSnap?.targetSource ?? subject.targetSource ?? 'provisional';

    const plannedMinutesToday = subSnap?.plannedMinutes ?? 0;

    const completedSubjectSessions = allSessions
      .filter(
        (s) => s.subjectId === subject.id && s.source === 'user' && s.status === 'completed',
      )
      .map((s) => reconcileAndValidateStudySession(s))
      .filter((s): s is RecordedStudySession => s !== null);

    const todayCompletedSessions = completedSubjectSessions.filter(
      (s) => s.localDate === todayKey,
    );

    const timerMinutesToday =
      subSnap !== undefined
        ? subSnap.focusMinutes
        : Math.round(
            todayCompletedSessions
              .filter((s) => s.recordingMethod === 'timer')
              .reduce((acc, s) => acc + s.activeMs, 0) / 60_000,
          );
    const engagementMinutesToday = subSnap?.engagementMinutes ?? 0;
    const manualMinutesToday =
      subSnap !== undefined
        ? subSnap.manualLogMinutes
        : Math.round(
            todayCompletedSessions
              .filter((s) => s.recordingMethod === 'manual')
              .reduce((acc, s) => acc + s.activeMs, 0) / 60_000,
          );
    const manualCompletionCreditMinutesToday =
      subSnap?.manualCompletionCreditMinutes ?? 0;
    const measuredMinutesToday =
      subSnap !== undefined
        ? subSnap.measuredStudyMinutes
        : timerMinutesToday + engagementMinutesToday + manualMinutesToday;
    const actualMinutesToday =
      subSnap !== undefined
        ? subSnap.rawTotalMinutes
        : measuredMinutesToday + manualCompletionCreditMinutesToday;

    const totalTimerMinutes = Math.round(
      completedSubjectSessions
        .filter((s) => s.recordingMethod === 'timer')
        .reduce((acc, s) => acc + s.activeMs, 0) / 60_000,
    );
    const totalManualMinutes = Math.round(
      completedSubjectSessions
        .filter((s) => s.recordingMethod === 'manual')
        .reduce((acc, s) => acc + s.activeMs, 0) / 60_000,
    );
    const historicalExtraMinutes =
      historicalExtraMinutesBySubject?.get(subject.id) ?? 0;
    const totalActualMinutes =
      totalTimerMinutes + totalManualMinutes + historicalExtraMinutes;

    const dailyCompletionPercentage =
      subSnap !== undefined
        ? subSnap.completionPercentage
        : effectiveTargetMinutes > 0
          ? Math.min(100, Math.round((actualMinutesToday / effectiveTargetMinutes) * 100))
          : 0;

    const onboardingProfile = onboardingProfileStore.read();
    const studentExamKeys = (onboardingProfile?.examinations ?? []).flatMap((e) => [
      e.id,
      e.examKey,
      e.name,
      e.category,
    ]);
    const questionSyllabusProgress = computeSubjectQuestionSyllabusProgress({
      subject,
      storedTopics: allTopics,
      quizAttempts,
      userId,
      studentExamKeys,
    });

    // Syllabus progress is calculated as total questions correctly done / total questions available in that subject.
    const storyProgressPercentage =
      questionSyllabusProgress.totalQuestions > 0
        ? questionSyllabusProgress.percentage
        : topicProgress.totalTopics > 0
          ? topicProgress.completionPercentage
          : 0;

    const hasRecordedActivity =
      totalActualMinutes > 0 ||
      actualMinutesToday > 0 ||
      questionSyllabusProgress.correctQuestions > 0 ||
      topicProgress.completedTopics > 0 ||
      topicProgress.inProgressTopics > 0;

    const recentSessions = [...completedSubjectSessions]
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
      .slice(0, 5);

    const hydratedSubject: SubjectRecord = {
      ...subject,
      dailyTargetMinutes:
        effectiveTargetMinutes > 0 ? effectiveTargetMinutes : subject.dailyTargetMinutes,
      targetSource: effectiveTargetSource,
    };

    return {
      subject: hydratedSubject,
      topics: subjectTopics,
      topicProgress,
      plannedMinutesToday,
      timerMinutesToday,
      engagementMinutesToday,
      manualMinutesToday,
      manualCompletionCreditMinutesToday,
      measuredMinutesToday,
      actualMinutesToday,
      totalTimerMinutes,
      totalManualMinutes,
      totalActualMinutes,
      dailyCompletionPercentage,
      storyProgressPercentage,
      syllabusCorrectQuestions: questionSyllabusProgress.correctQuestions,
      syllabusTotalQuestions: questionSyllabusProgress.totalQuestions,
      targetSource: effectiveTargetSource,
      hasRecordedActivity,
      recentSessions,
    };
  }

  return {
    computeTopicProgress: computeTopicProgressSummary,

    async getSubjects(userId = DEMO_USER_ID) {
      return ensureHydratedFromOnboarding(userId);
    },

    async getSubjectById(subjectId, userId = DEMO_USER_ID) {
      const subjects = ensureHydratedFromOnboarding(userId);
      return subjects.find((s) => s.id === subjectId) ?? null;
    },

    async getSubjectDeletionImpact(
      subjectId,
      userId = DEMO_USER_ID,
    ): Promise<SubjectDeletionImpact> {
      const onboardingProfile = onboardingProfileStore.read();
      const subjects = ensureHydratedFromOnboarding(userId);
      const subject = subjects.find((s) => s.id === subjectId);
      const allBlocks = (timetableBlocksStore.read() ?? []).filter(
        (b) =>
          recordBelongsToLocalUser(b.userId, userId, onboardingProfile?.userId) &&
          b.subjectId === subjectId,
      );
      const allSessions = (recordedSessionsStore.read() ?? []).filter(
        (s) =>
          recordBelongsToLocalUser(s.userId, userId, onboardingProfile?.userId) &&
          s.subjectId === subjectId,
      );
      const allTopics = readAndReconcileTopics().filter(
        (t) => t.subjectId === subjectId,
      );

      return {
        subjectId,
        subjectName: subject?.name ?? subjectId,
        scheduledBlocksCount: allBlocks.length,
        recordedSessionsCount: allSessions.length,
        topicsCount: allTopics.length,
        hasStudyHistory: allBlocks.length > 0 || allSessions.length > 0,
      };
    },

    async migrateLegacySubjects(
      userId = DEMO_USER_ID,
      options?: { ensureAllCoreSubjects?: boolean },
    ): Promise<SubjectMigrationResult> {
      const onboardingProfile = onboardingProfileStore.read();
      const currentSubjects = ensureHydratedFromOnboarding(userId);
      const effectiveOptions = {
        ensureAllCoreSubjects:
          options?.ensureAllCoreSubjects ?? currentSubjects.length === 0,
      };
      const result = migrateUserSubjectsInternal(
        userId,
        currentSubjects,
        effectiveOptions,
      );
      const otherUsers = (subjectsStore.read() ?? []).filter(
        (s) => !recordBelongsToLocalUser(s.userId, userId, onboardingProfile?.userId),
      );
      subjectsStore.write([...otherUsers, ...result.subjects]);
      syncSubjectsToOnboardingProfile(userId, result.subjects);
      return result;
    },

    async saveSubject(input: SubjectUpsertInput, userId = DEMO_USER_ID) {
      const onboardingProfile = onboardingProfileStore.read();
      const existingUserSubjects = ensureHydratedFromOnboarding(userId);
      const allSubjects = subjectsStore.read() ?? [];
      const otherUsers = allSubjects.filter(
        (s) => !recordBelongsToLocalUser(s.userId, userId, onboardingProfile?.userId),
      );

      const trimmedName = input.name.trim();
      if (!trimmedName) {
        throw new Error('SUBJECT_NAME_REQUIRED');
      }

      const duplicate = existingUserSubjects.find(
        (s) =>
          s.id !== input.id &&
          s.isActive !== false &&
          s.name.trim().toLowerCase() === trimmedName.toLowerCase(),
      );
      if (duplicate) {
        throw new Error('DUPLICATE_SUBJECT_NAME');
      }

      const now = new Date().toISOString();
      const existing = input.id
        ? existingUserSubjects.find((s) => s.id === input.id)
        : undefined;

      // Guard against canonical core/curated identity collisions when creating a new subject
      if (!existing) {
        const incomingIdentity = resolveCanonicalSubjectIdentity({
          id: input.id,
          name: trimmedName,
          isCustom: input.isCustom,
        });
        if (incomingIdentity.kind !== 'custom') {
          const identityMatch = existingUserSubjects.find(
            (s) =>
              s.id !== input.id &&
              resolveCanonicalSubjectIdentity(s).identityKey === incomingIdentity.identityKey,
          );
          if (identityMatch) {
            throw new Error('DUPLICATE_SUBJECT_NAME');
          }
        }
      }

      const nextDisplayOrder =
        existing !== undefined
          ? existing.displayOrder
          : existingUserSubjects.length > 0
            ? Math.max(...existingUserSubjects.map((s) => s.displayOrder)) + 1
            : 0;

      const cleanTargetDate =
        input.targetCompletionDate && input.targetCompletionDate.trim().length > 0
          ? input.targetCompletionDate.trim()
          : undefined;

      const todayKey = formatLocalDateKey(new Date());
      const allBlocksForUser = (timetableBlocksStore.read() ?? []).filter((b) =>
        recordBelongsToLocalUser(b.userId, userId, onboardingProfile?.userId),
      );
      const dailyTargetsForUser = (
        dependentStores?.dailySubjectTargetsStore?.read() ?? []
      ).filter((t) =>
        recordBelongsToLocalUser(t.userId, userId, onboardingProfile?.userId),
      );
      const hasActivePlanToday =
        allBlocksForUser.some(
          (b) =>
            b.date === todayKey &&
            b.status !== 'skipped' &&
            (b.generationSource === 'generated' || b.generationSource === 'optimized'),
        ) ||
        dailyTargetsForUser.some(
          (t) => t.localDate === todayKey && t.targetSource === 'planner',
        );

      const nextTargetMinutes =
        input.dailyTargetMinutes ??
        existing?.dailyTargetMinutes ??
        PROVISIONAL_SUBJECT_TARGET_MINUTES;
      let nextTargetSource: SubjectTargetSource =
        existing?.targetSource ?? 'provisional';

      if (
        existing &&
        input.dailyTargetMinutes !== undefined &&
        input.dailyTargetMinutes !== existing.dailyTargetMinutes &&
        !hasActivePlanToday
      ) {
        nextTargetSource = 'manual_override';
      } else if (!existing) {
        nextTargetSource =
          input.dailyTargetMinutes !== undefined &&
          input.dailyTargetMinutes !== PROVISIONAL_SUBJECT_TARGET_MINUTES &&
          !hasActivePlanToday
            ? 'manual_override'
            : 'provisional';
      }

      const record: SubjectRecord = {
        id: existing?.id ?? input.id ?? createUniqueId('subj'),
        userId,
        subjectKey: existing?.subjectKey ?? slugifySubjectKey(trimmedName),
        name: trimmedName,
        description: input.description?.trim() || undefined,
        category: input.category,
        iconKey: input.iconKey,
        colorKey: input.colorKey,
        priority: input.priority,
        difficulty: input.difficulty,
        dailyTargetMinutes: hasActivePlanToday && existing?.targetSource === 'planner'
          ? existing.dailyTargetMinutes
          : nextTargetMinutes,
        targetSource: hasActivePlanToday && existing?.targetSource === 'planner'
          ? 'planner'
          : nextTargetSource,
        examIds: input.examIds ?? existing?.examIds ?? [],
        targetCompletionDate: cleanTargetDate,
        isActive: input.isActive ?? existing?.isActive ?? true,
        isCustom: input.isCustom ?? existing?.isCustom ?? true,
        displayOrder: nextDisplayOrder,
        source: existing?.source ?? 'user',
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      };

      // Update DailySubjectTarget for today only when no planner schedule is active
      if (
        dependentStores?.dailySubjectTargetsStore &&
        !hasActivePlanToday &&
        nextTargetSource === 'manual_override'
      ) {
        const allDailyTargets = dependentStores.dailySubjectTargetsStore.read() ?? [];
        const existingDailyTarget = allDailyTargets.find(
          (t) =>
            recordBelongsToLocalUser(t.userId, userId, onboardingProfile?.userId) &&
            t.localDate === todayKey &&
            t.subjectId === record.id,
        );
        const updatedDailyTarget: DailySubjectTarget = {
          id: existingDailyTarget?.id ?? `dst_${todayKey}_${record.id}`,
          userId,
          localDate: todayKey,
          subjectId: record.id,
          targetMinutes: record.dailyTargetMinutes,
          targetSource: 'manual_override',
          source: 'user',
          createdAt: existingDailyTarget?.createdAt ?? now,
          updatedAt: now,
        };
        const remainingTargets = allDailyTargets.filter(
          (t) => t.id !== updatedDailyTarget.id,
        );
        dependentStores.dailySubjectTargetsStore.write([
          ...remainingTargets,
          updatedDailyTarget,
        ]);
      }

      const nextUserSubjects = existing
        ? existingUserSubjects.map((s) => (s.id === record.id ? record : s))
        : [...existingUserSubjects, record];

      subjectsStore.write([...otherUsers, ...nextUserSubjects]);
      syncSubjectsToOnboardingProfile(userId, nextUserSubjects);

      if (existing) {
        const allBlocks = timetableBlocksStore.read() ?? [];
        const hasMatchingBlocks = allBlocks.some(
          (b) => b.userId === userId && b.subjectId === record.id,
        );
        if (hasMatchingBlocks) {
          timetableBlocksStore.write(
            allBlocks.map((b) =>
              b.userId === userId && b.subjectId === record.id
                ? {
                    ...b,
                    subjectName: record.name,
                    iconKey: record.iconKey,
                    colorKey:
                      b.colorKey === existing.colorKey ? record.colorKey : b.colorKey,
                    updatedAt: now,
                  }
                : b,
            ),
          );
        }

        const allSessions = recordedSessionsStore.read() ?? [];
        const hasMatchingSessions = allSessions.some(
          (s) => s.userId === userId && s.subjectId === record.id,
        );
        if (hasMatchingSessions) {
          recordedSessionsStore.write(
            allSessions.map((s) =>
              s.userId === userId && s.subjectId === record.id
                ? {
                    ...s,
                    subjectName: record.name,
                  }
                : s,
            ),
          );
        }
      }

      return record;
    },

    async deleteSubject(subjectId, userId = DEMO_USER_ID) {
      const onboardingProfile = onboardingProfileStore.read();
      const existingUserSubjects = ensureHydratedFromOnboarding(userId);
      const allSubjects = subjectsStore.read() ?? [];
      const otherUsers = allSubjects.filter(
        (s) => !recordBelongsToLocalUser(s.userId, userId, onboardingProfile?.userId),
      );
      const nextUserSubjects = existingUserSubjects
        .filter((s) => s.id !== subjectId)
        .map((s, idx) => ({ ...s, displayOrder: idx }));

      subjectsStore.write([...otherUsers, ...nextUserSubjects]);

      // Remove associated topics for this subject while strictly preserving
      // all timetable_blocks and recorded study_sessions history.
      const allTopics = topicsStore.read() ?? [];
      const remainingTopics = allTopics.filter((t) => t.subjectId !== subjectId);
      topicsStore.write(remainingTopics);

      syncSubjectsToOnboardingProfile(userId, nextUserSubjects);
    },

    async getTopicsBySubject(subjectId) {
      const allTopics = readAndReconcileTopics();
      return allTopics
        .filter((t) => t.subjectId === subjectId)
        .sort((a, b) => a.order - b.order);
    },

    async saveTopic(input: TopicUpsertInput, userId = DEMO_USER_ID) {
      if (isDisallowedImageReasoningText(input.name)) {
        throw new Error('IMAGE_REASONING_TOPIC_EXCLUDED');
      }
      const allTopics = topicsStore.read() ?? [];
      const subjectTopics = allTopics
        .filter((t) => t.subjectId === input.subjectId)
        .sort((a, b) => a.order - b.order);

      const now = new Date().toISOString();
      const existing = input.id
        ? subjectTopics.find((t) => t.id === input.id)
        : undefined;

      const nextOrder =
        existing !== undefined
          ? existing.order
          : subjectTopics.length > 0
            ? Math.max(...subjectTopics.map((t) => t.order)) + 1
            : 0;

      const status: TopicStatus = input.status ?? existing?.status ?? 'not_started';
      const completedAt =
        status === 'completed'
          ? existing?.completedAt ?? now
          : undefined;

      const cleanTargetDate =
        input.targetCompletionDate && input.targetCompletionDate.trim().length > 0
          ? input.targetCompletionDate.trim()
          : undefined;

      const matchedStarter = STARTER_TAXONOMY_TOPICS.find(
        (st) =>
          st.id === input.id ||
          st.name.trim().toLowerCase() === input.name.trim().toLowerCase(),
      );

      const record: TopicRecord = {
        id: existing?.id ?? input.id ?? createUniqueId('topic'),
        topicCode:
          existing?.topicCode ??
          input.topicCode ??
          matchedStarter?.topicCode,
        userId: existing?.userId ?? userId,
        subjectId: input.subjectId,
        name: input.name.trim(),
        nameHi: input.nameHi ?? existing?.nameHi ?? matchedStarter?.nameHi,
        chapterName:
          input.chapterName ??
          existing?.chapterName ??
          matchedStarter?.chapterName,
        chapterNameHi:
          input.chapterNameHi ??
          existing?.chapterNameHi ??
          matchedStarter?.chapterNameHi,
        description: input.description?.trim() || undefined,
        notes: input.notes?.trim() || undefined,
        status,
        priority: input.priority ?? existing?.priority ?? 'medium',
        difficulty: input.difficulty ?? existing?.difficulty ?? 'medium',
        estimatedMinutes: input.estimatedMinutes ?? existing?.estimatedMinutes ?? 45,
        targetCompletionDate: cleanTargetDate,
        completedAt,
        order: nextOrder,
        source: existing?.source ?? 'user',
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      };

      const nextAllTopics = existing
        ? allTopics.map((t) => (t.id === record.id ? record : t))
        : [...allTopics, record];

      topicsStore.write(nextAllTopics);

      const allSubjects = subjectsStore.read() ?? [];
      const updatedSubjects = allSubjects.map((s) =>
        s.id === input.subjectId ? { ...s, updatedAt: now } : s,
      );
      subjectsStore.write(updatedSubjects);

      return record;
    },

    async deleteTopic(topicId) {
      const allTopics = topicsStore.read() ?? [];
      const target = allTopics.find((t) => t.id === topicId);
      const remaining = allTopics.filter((t) => t.id !== topicId);

      if (target) {
        const subjectTopics = remaining
          .filter((t) => t.subjectId === target.subjectId)
          .sort((a, b) => a.order - b.order)
          .map((t, idx) => ({ ...t, order: idx }));

        const otherTopics = remaining.filter((t) => t.subjectId !== target.subjectId);
        topicsStore.write([...otherTopics, ...subjectTopics]);
      } else {
        topicsStore.write(remaining);
      }
    },

    async reorderTopics(subjectId, orderedTopicIds) {
      const allTopics = topicsStore.read() ?? [];
      const subjectTopics = allTopics.filter((t) => t.subjectId === subjectId);
      const otherTopics = allTopics.filter((t) => t.subjectId !== subjectId);
      const now = new Date().toISOString();

      const topicMap = new Map(subjectTopics.map((t) => [t.id, t]));
      const reordered: TopicRecord[] = [];

      orderedTopicIds.forEach((id, index) => {
        const found = topicMap.get(id);
        if (found) {
          reordered.push({ ...found, order: index, updatedAt: now });
          topicMap.delete(id);
        }
      });

      Array.from(topicMap.values())
        .sort((a, b) => a.order - b.order)
        .forEach((leftover) => {
          reordered.push({ ...leftover, order: reordered.length, updatedAt: now });
        });

      topicsStore.write([...otherTopics, ...reordered]);
      return reordered;
    },

    async updateTopicStatus(topicId, status) {
      const allTopics = topicsStore.read() ?? [];
      const existing = allTopics.find((t) => t.id === topicId);
      if (!existing) {
        return null;
      }

      const now = new Date().toISOString();
      const updated: TopicRecord = {
        ...existing,
        status,
        completedAt: status === 'completed' ? existing.completedAt ?? now : undefined,
        updatedAt: now,
      };

      topicsStore.write(allTopics.map((t) => (t.id === topicId ? updated : t)));

      const allSubjects = subjectsStore.read() ?? [];
      subjectsStore.write(
        allSubjects.map((s) =>
          s.id === existing.subjectId ? { ...s, updatedAt: now } : s,
        ),
      );

      return updated;
    },

    async syncFromOnboardingSubjects(
      userId,
      onboardingSubjects,
      defaultDailyTargetMinutes = PROVISIONAL_SUBJECT_TARGET_MINUTES,
    ) {
      const onboardingProfile = onboardingProfileStore.read();
      const allSubjects = subjectsStore.read() ?? [];
      const existingUserSubjects = allSubjects.filter((s) =>
        recordBelongsToLocalUser(s.userId, userId, onboardingProfile?.userId),
      );
      const otherUsers = allSubjects.filter(
        (s) => !recordBelongsToLocalUser(s.userId, userId, onboardingProfile?.userId),
      );

      const existingById = new Map(existingUserSubjects.map((s) => [s.id, s]));
      const existingByName = new Map(
        existingUserSubjects.map((s) => [s.name.trim().toLowerCase(), s]),
      );
      const existingByIdentity = new Map(
        existingUserSubjects.map((s) => [
          resolveCanonicalSubjectIdentity(s).identityKey,
          s,
        ]),
      );

      const syncedRaw: SubjectRecord[] = onboardingSubjects.map((sub, index) => {
        const identKey = resolveCanonicalSubjectIdentity(sub).identityKey;
        const match =
          existingById.get(sub.id) ??
          existingByIdentity.get(identKey) ??
          existingByName.get(sub.name.trim().toLowerCase());
        return studentSubjectToSubjectRecord(
          match ? { ...sub, id: match.id } : sub,
          userId,
          index,
          defaultDailyTargetMinutes,
          match,
        );
      });

      const hasDeprecated = syncedRaw.some(
        (s) => !s.isCustom && isDeprecatedLegacySubjectName(s.name),
      );
      const deduped = migrateUserSubjectsInternal(userId, syncedRaw, {
        ensureAllCoreSubjects: hasDeprecated,
      }).subjects;

      subjectsStore.write([...otherUsers, ...deduped]);
      return deduped;
    },

    async activateCuratedSubject(
      optionIdOrKey,
      userId = DEMO_USER_ID,
      examIds = [],
    ) {
      const norm = optionIdOrKey.trim().toLowerCase();
      const opt = CURATED_ALL_SUBJECT_OPTIONS.find(
        (o) =>
          o.id.toLowerCase() === norm ||
          o.subjectKey.toLowerCase() === norm ||
          o.name.trim().toLowerCase() === norm,
      );
      if (!opt) {
        throw new Error('SUBJECT_NOT_IN_CATALOGUE');
      }

      const onboardingProfile = onboardingProfileStore.read();
      const existingUserSubjects = ensureHydratedFromOnboarding(userId);
      const allSubjects = subjectsStore.read() ?? [];
      const otherUsers = allSubjects.filter(
        (s) => !recordBelongsToLocalUser(s.userId, userId, onboardingProfile?.userId),
      );

      const targetIdentity = resolveCanonicalSubjectIdentity({
        id: opt.id,
        subjectKey: opt.subjectKey,
        name: opt.name,
        isCustom: false,
      }).identityKey;

      const existing = existingUserSubjects.find(
        (s) =>
          s.id === opt.id ||
          resolveCanonicalSubjectIdentity(s).identityKey === targetIdentity ||
          s.name.trim().toLowerCase() === opt.name.trim().toLowerCase(),
      );

      const now = new Date().toISOString();
      if (existing) {
        if (existing.isActive) {
          return existing;
        }
        const reactivated: SubjectRecord = {
          ...existing,
          isActive: true,
          isCustom: false,
          subjectKey: opt.subjectKey,
          name: opt.name,
          updatedAt: now,
        };
        const nextUserSubjects = existingUserSubjects.map((s) =>
          s.id === existing.id ? reactivated : s,
        );
        subjectsStore.write([...otherUsers, ...nextUserSubjects]);
        syncSubjectsToOnboardingProfile(userId, nextUserSubjects);
        return reactivated;
      }

      const nextDisplayOrder =
        existingUserSubjects.length > 0
          ? Math.max(...existingUserSubjects.map((s) => s.displayOrder)) + 1
          : 0;

      const created: SubjectRecord = {
        id: opt.id,
        userId,
        subjectKey: opt.subjectKey,
        name: opt.name,
        description: opt.description,
        category: 'competitive',
        iconKey: opt.iconKey,
        colorKey: opt.colorKey,
        priority: opt.priority,
        difficulty: opt.difficulty,
        dailyTargetMinutes: PROVISIONAL_SUBJECT_TARGET_MINUTES,
        targetSource: 'provisional',
        examIds:
          examIds.length > 0
            ? examIds
            : onboardingProfile?.examinations?.map((e) => e.id) ?? [],
        isActive: true,
        isCustom: false,
        displayOrder: nextDisplayOrder,
        source: 'user',
        createdAt: now,
        updatedAt: now,
      };

      const nextUserSubjects = [...existingUserSubjects, created];
      subjectsStore.write([...otherUsers, ...nextUserSubjects]);
      syncSubjectsToOnboardingProfile(userId, nextUserSubjects);
      return created;
    },

    async getSubjectsWithMetrics(userId = DEMO_USER_ID, referenceDate = new Date()) {
      const onboardingProfile = onboardingProfileStore.read();
      const userSubjects = ensureHydratedFromOnboarding(userId);
      const allTopics = readAndReconcileTopics();
      const allBlocks = (timetableBlocksStore.read() ?? []).filter((b) =>
        recordBelongsToLocalUser(b.userId, userId, onboardingProfile?.userId),
      );
      const allSessions = (recordedSessionsStore.read() ?? []).filter((s) =>
        recordBelongsToLocalUser(s.userId, userId, onboardingProfile?.userId),
      );
      const allActivities = (dependentStores?.activityRecordsStore?.read() ?? []).filter((a) =>
        recordBelongsToLocalUser(a.userId, userId, onboardingProfile?.userId),
      );
      const dailySubjectTargets = (dependentStores?.dailySubjectTargetsStore?.read() ?? []).filter((t) =>
        recordBelongsToLocalUser(t.userId, userId, onboardingProfile?.userId),
      );
      const storedGoals = (dependentStores?.goalsStore?.read() ?? []).filter((g) =>
        recordBelongsToLocalUser(g.userId, userId, onboardingProfile?.userId),
      );
      const rawPlannerPrefs = dependentStores?.plannerPreferencesStore?.read();
      const plannerPreferences =
        rawPlannerPrefs &&
        recordBelongsToLocalUser(rawPlannerPrefs.userId, userId, onboardingProfile?.userId)
          ? rawPlannerPrefs
          : null;

      const quizAttempts = dependentStores?.quizAttemptsStore?.read() ?? [];
      const todayKey = formatLocalDateKey(referenceDate);

      const unifiedToday = computeUnifiedDailySnapshot({
        date: todayKey,
        userId,
        profile: onboardingProfile,
        subjects: userSubjects,
        masterBlocks: allBlocks,
        recordedSessions: allSessions,
        activityRecords: allActivities,
        dailySubjectTargets,
        goals: storedGoals,
        plannerPreferences,
        timezone: onboardingProfile?.timezone,
      });

      const historicalExtraMinutesBySubject = new Map<string, number>();
      if (allActivities.length > 0) {
        const { combinedSlices } = buildMergedNormalizedStudySlices({
          recordedSessions: allSessions,
          activityRecords: allActivities,
          subjects: userSubjects,
          profile: onboardingProfile,
          referenceDateKey: todayKey,
          userId,
        });
        const baseSessionIds = new Set(allSessions.map((s) => s.id));
        const extraMsBySub = new Map<string, number>();
        for (const sl of combinedSlices) {
          if (baseSessionIds.has(sl.sessionId)) continue;
          extraMsBySub.set(
            sl.subjectId,
            (extraMsBySub.get(sl.subjectId) ?? 0) + sl.activeMs,
          );
        }
        for (const [sid, ms] of extraMsBySub.entries()) {
          historicalExtraMinutesBySubject.set(sid, Math.round(ms / 60_000));
        }
      }

      return userSubjects.map((subject) =>
        buildSubjectMetrics(
          subject,
          allTopics,
          allSessions,
          todayKey,
          quizAttempts,
          userId,
          unifiedToday,
          historicalExtraMinutesBySubject,
        ),
      );
    },

    async getSubjectWithMetricsById(
      subjectId,
      userId = DEMO_USER_ID,
      referenceDate = new Date(),
    ) {
      const onboardingProfile = onboardingProfileStore.read();
      const userSubjects = ensureHydratedFromOnboarding(userId);
      const subject = userSubjects.find((s) => s.id === subjectId);
      if (!subject) {
        return null;
      }

      const allTopics = readAndReconcileTopics();
      const allBlocks = (timetableBlocksStore.read() ?? []).filter((b) =>
        recordBelongsToLocalUser(b.userId, userId, onboardingProfile?.userId),
      );
      const allSessions = (recordedSessionsStore.read() ?? []).filter((s) =>
        recordBelongsToLocalUser(s.userId, userId, onboardingProfile?.userId),
      );
      const allActivities = (dependentStores?.activityRecordsStore?.read() ?? []).filter((a) =>
        recordBelongsToLocalUser(a.userId, userId, onboardingProfile?.userId),
      );
      const dailySubjectTargets = (dependentStores?.dailySubjectTargetsStore?.read() ?? []).filter((t) =>
        recordBelongsToLocalUser(t.userId, userId, onboardingProfile?.userId),
      );
      const storedGoals = (dependentStores?.goalsStore?.read() ?? []).filter((g) =>
        recordBelongsToLocalUser(g.userId, userId, onboardingProfile?.userId),
      );
      const rawPlannerPrefs = dependentStores?.plannerPreferencesStore?.read();
      const plannerPreferences =
        rawPlannerPrefs &&
        recordBelongsToLocalUser(rawPlannerPrefs.userId, userId, onboardingProfile?.userId)
          ? rawPlannerPrefs
          : null;

      const quizAttempts = dependentStores?.quizAttemptsStore?.read() ?? [];
      const todayKey = formatLocalDateKey(referenceDate);

      const unifiedToday = computeUnifiedDailySnapshot({
        date: todayKey,
        userId,
        profile: onboardingProfile,
        subjects: userSubjects,
        masterBlocks: allBlocks,
        recordedSessions: allSessions,
        activityRecords: allActivities,
        dailySubjectTargets,
        goals: storedGoals,
        plannerPreferences,
        timezone: onboardingProfile?.timezone,
      });

      const historicalExtraMinutesBySubject = new Map<string, number>();
      if (allActivities.length > 0) {
        const { combinedSlices } = buildMergedNormalizedStudySlices({
          recordedSessions: allSessions,
          activityRecords: allActivities,
          subjects: userSubjects,
          profile: onboardingProfile,
          referenceDateKey: todayKey,
          userId,
        });
        const baseSessionIds = new Set(allSessions.map((s) => s.id));
        let extraMs = 0;
        for (const sl of combinedSlices) {
          if (sl.subjectId === subjectId && !baseSessionIds.has(sl.sessionId)) {
            extraMs += sl.activeMs;
          }
        }
        historicalExtraMinutesBySubject.set(subjectId, Math.round(extraMs / 60_000));
      }

      return buildSubjectMetrics(
        subject,
        allTopics,
        allSessions,
        todayKey,
        quizAttempts,
        userId,
        unifiedToday,
        historicalExtraMinutesBySubject,
      );
    },
  };
}
