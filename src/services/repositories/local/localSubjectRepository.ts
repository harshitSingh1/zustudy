import {
  CORE_SUBJECT_TEMPLATES,
  isDeprecatedLegacySubjectName,
  resolveCanonicalBuiltInSubject,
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
import { expandBlocksForDateRange } from '@/services/timetable/recurrenceEngine';
import type {
  ActiveFocusTimerRecord,
  GoalRecord,
  MistakeNotebookEntry,
  QuizAttemptRecord,
  RecordedStudySession,
  SavedQuestionEntry,
  StudentOnboardingProfile,
  StudentSubject,
  SubjectDeletionImpact,
  SubjectMigrationResult,
  SubjectPriority,
  SubjectRecord,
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

const PRIORITY_RANK: Record<SubjectPriority, number> = {
  low: 1,
  medium: 2,
  high: 3,
};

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
  defaultDailyTargetMinutes = 60,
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
    examIds: subject.examIds ?? existing?.examIds ?? [],
    targetCompletionDate: subject.targetCompletionDate ?? existing?.targetCompletionDate,
    isActive: subject.isActive ?? existing?.isActive ?? true,
    isCustom: subject.isCustom,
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
    if (!existingProfile || existingProfile.userId !== userId) {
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

    // 1. Timetable blocks (including occurrence overrides)
    const allBlocks = timetableBlocksStore.read() ?? [];
    let blocksChanged = false;
    const updatedBlocks = allBlocks.map((block) => {
      if (block.userId !== userId) return block;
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
      if (session.userId !== userId) return session;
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

    // 3. Topics
    const allTopics = topicsStore.read() ?? [];
    let topicsChanged = false;
    const updatedTopics = allTopics.map((topic) => {
      if (topic.userId !== userId) return topic;
      const target = mergedIdToTargetRecord.get(topic.subjectId);
      if (!target || target.id === topic.subjectId) return topic;
      topicsChanged = true;
      return {
        ...topic,
        subjectId: target.id,
        updatedAt: now,
      };
    });
    if (topicsChanged) {
      topicsStore.write(updatedTopics);
    }

    // 4. Study Goals
    if (dependentStores?.goalsStore) {
      const allGoals = dependentStores.goalsStore.read() ?? [];
      let goalsChanged = false;
      const updatedGoals = allGoals.map((goal) => {
        if (goal.userId !== userId || !goal.subjectId) return goal;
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
        if (attempt.userId !== userId) return attempt;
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
  }

  /**
   * Consolidates legacy duplicate built-in subjects into the 7 canonical core subjects,
   * preserves all user-created custom subjects (`isCustom: true`), updates all dependent
   * foreign keys (sessions, timetable blocks, topics, goals, attempts), and optionally
   * ensures all 7 core built-in subjects exist for the user.
   */
  function migrateUserSubjectsInternal(
    userId: string,
    rawSubjects: SubjectRecord[],
    options?: { ensureAllCoreSubjects?: boolean },
  ): SubjectMigrationResult {
    const now = new Date().toISOString();
    const mergedSubjectIds: Record<string, string> = {};
    const mergedIdToTargetRecord = new Map<string, SubjectRecord>();
    let migratedCount = 0;

    const canonicalBySubjectKey = new Map<string, SubjectRecord>();
    const preservedNonCanonical: SubjectRecord[] = [];
    const seenNormalizedNames = new Set<string>();

    for (const sub of rawSubjects) {
      // Always preserve custom subjects explicitly created by the user
      const matchedCanonical = !sub.isCustom
        ? resolveCanonicalBuiltInSubject(sub.name) ??
          resolveCanonicalBuiltInSubject(sub.subjectKey)
        : null;

      if (matchedCanonical) {
        const existingCanonical = canonicalBySubjectKey.get(
          matchedCanonical.subjectKey,
        );
        const wasLegacyAlias =
          sub.name.trim().toLowerCase() !== matchedCanonical.name.toLowerCase() ||
          sub.subjectKey !== matchedCanonical.subjectKey;

        if (!existingCanonical) {
          const canonicalRecord: SubjectRecord = {
            ...sub,
            id: sub.id, // Retain the user's primary existing ID when first encountered
            subjectKey: matchedCanonical.subjectKey,
            name: matchedCanonical.name,
            description: matchedCanonical.description,
            iconKey: matchedCanonical.iconKey,
            colorKey: matchedCanonical.colorKey,
            isCustom: false,
            isActive: true,
            updatedAt: wasLegacyAlias ? now : sub.updatedAt,
          };
          canonicalBySubjectKey.set(matchedCanonical.subjectKey, canonicalRecord);
          seenNormalizedNames.add(matchedCanonical.name.toLowerCase());
          if (wasLegacyAlias) {
            migratedCount += 1;
            mergedSubjectIds[sub.id] = canonicalRecord.id;
            mergedIdToTargetRecord.set(sub.id, canonicalRecord);
          }
        } else {
          // Merge duplicate legacy subject into the existing canonical record
          migratedCount += 1;
          const higherPriority =
            PRIORITY_RANK[sub.priority] > PRIORITY_RANK[existingCanonical.priority]
              ? sub.priority
              : existingCanonical.priority;
          const mergedExams = Array.from(
            new Set([...existingCanonical.examIds, ...(sub.examIds ?? [])]),
          );
          const updatedCanonical: SubjectRecord = {
            ...existingCanonical,
            priority: higherPriority,
            dailyTargetMinutes: Math.max(
              existingCanonical.dailyTargetMinutes,
              sub.dailyTargetMinutes,
            ),
            examIds: mergedExams,
            createdAt:
              sub.createdAt < existingCanonical.createdAt
                ? sub.createdAt
                : existingCanonical.createdAt,
            updatedAt: now,
          };
          canonicalBySubjectKey.set(matchedCanonical.subjectKey, updatedCanonical);
          mergedSubjectIds[sub.id] = updatedCanonical.id;
          mergedIdToTargetRecord.set(sub.id, updatedCanonical);
        }
        continue;
      }

      // Non-canonical subject (e.g., user-created custom subject or academic subject)
      const normName = sub.name.trim().toLowerCase();
      if (!normName) continue;
      if (seenNormalizedNames.has(normName)) {
        // Deduplicate exact case-insensitive duplicate records for the same user
        const existingMatch =
          Array.from(canonicalBySubjectKey.values()).find(
            (c) => c.name.trim().toLowerCase() === normName,
          ) ??
          preservedNonCanonical.find(
            (p) => p.name.trim().toLowerCase() === normName,
          );
        if (existingMatch && existingMatch.id !== sub.id) {
          migratedCount += 1;
          mergedSubjectIds[sub.id] = existingMatch.id;
          mergedIdToTargetRecord.set(sub.id, existingMatch);
        }
        continue;
      }

      seenNormalizedNames.add(normName);
      preservedNonCanonical.push(sub);
    }

    // If requested, ensure all 7 core built-in subjects exist
    if (options?.ensureAllCoreSubjects) {
      for (const tpl of CORE_SUBJECT_TEMPLATES) {
        if (!canonicalBySubjectKey.has(tpl.subjectKey)) {
          const normTplName = tpl.name.toLowerCase();
          const customCollision = preservedNonCanonical.find(
            (p) => p.name.trim().toLowerCase() === normTplName,
          );
          if (customCollision) {
            continue;
          }
          canonicalBySubjectKey.set(tpl.subjectKey, {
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
          });
        }
      }
    }

    // Assemble ordered subject list: canonical core subjects in CORE_SUBJECT_TEMPLATES order,
    // followed by preserved custom/academic subjects in their original order
    const orderedCanonical: SubjectRecord[] = [];
    for (const tpl of CORE_SUBJECT_TEMPLATES) {
      const found = canonicalBySubjectKey.get(tpl.subjectKey);
      if (found) {
        orderedCanonical.push(found);
      }
    }

    const combined = [...orderedCanonical, ...preservedNonCanonical].map(
      (item, idx) => ({
        ...item,
        displayOrder: idx,
      }),
    );

    if (mergedIdToTargetRecord.size > 0) {
      repointDependentSubjectReferences(userId, mergedIdToTargetRecord);
    }

    return {
      migratedCount,
      mergedSubjectIds,
      subjects: combined,
    };
  }

  function ensureHydratedFromOnboarding(userId: string): SubjectRecord[] {
    const allSubjects = subjectsStore.read() ?? [];
    let userSubjects = allSubjects
      .filter((s) => s.userId === userId)
      .sort((a, b) => a.displayOrder - b.displayOrder);
    const onboardingProfile = onboardingProfileStore.read();

    if (
      userSubjects.length === 0 &&
      onboardingProfile &&
      onboardingProfile.userId === userId &&
      onboardingProfile.subjects.length > 0
    ) {
      const dailyTarget =
        onboardingProfile.goals.dailyStudyMinutes > 0
          ? onboardingProfile.goals.dailyStudyMinutes
          : onboardingProfile.availability.dailyAvailableMinutes || 240;
      const defaultTarget = Math.max(
        30,
        Math.round(dailyTarget / Math.max(1, onboardingProfile.subjects.length)),
      );

      userSubjects = onboardingProfile.subjects.map((sub, idx) =>
        studentSubjectToSubjectRecord(sub, userId, idx, defaultTarget),
      );
      const otherUsers = allSubjects.filter((s) => s.userId !== userId);
      subjectsStore.write([...otherUsers, ...userSubjects]);
    }

    // Automatically consolidate deprecated legacy built-in subjects if present
    const hasDeprecatedBuiltIn = userSubjects.some(
      (s) => !s.isCustom && isDeprecatedLegacySubjectName(s.name),
    );
    if (hasDeprecatedBuiltIn) {
      const migration = migrateUserSubjectsInternal(userId, userSubjects, {
        ensureAllCoreSubjects: true,
      });
      const otherUsers = (subjectsStore.read() ?? []).filter(
        (s) => s.userId !== userId,
      );
      subjectsStore.write([...otherUsers, ...migration.subjects]);
      syncSubjectsToOnboardingProfile(userId, migration.subjects);
      return migration.subjects;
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

    if (changed) {
      topicsStore.write(reconciled);
    }

    return reconciled.filter((t) => !t.isDeprecatedHistorical);
  }

  function buildSubjectMetrics(
    subject: SubjectRecord,
    allTopics: TopicRecord[],
    allBlocks: TimetableSessionBlock[],
    allSessions: RecordedStudySession[],
    todayKey: string,
  ): SubjectWithMetrics {
    const subjectTopics = allTopics
      .filter((t) => t.subjectId === subject.id && !t.isDeprecatedHistorical)
      .sort((a, b) => a.order - b.order);

    const topicProgress = computeTopicProgressSummary(subjectTopics);

    const todayExpandedBlocks = expandBlocksForDateRange(allBlocks, todayKey, todayKey);
    const todaySubjectBlocks = todayExpandedBlocks.filter(
      (b) => b.subjectId === subject.id && b.date === todayKey && b.status !== 'skipped',
    );
    const plannedMinutesToday = todaySubjectBlocks.reduce(
      (acc, b) => acc + b.plannedMinutes,
      0,
    );

    const completedSubjectSessions = allSessions
      .filter(
        (s) => s.subjectId === subject.id && s.source === 'user' && s.status === 'completed',
      )
      .map((s) => reconcileAndValidateStudySession(s))
      .filter((s): s is RecordedStudySession => s !== null);

    const todayCompletedSessions = completedSubjectSessions.filter(
      (s) => s.localDate === todayKey,
    );

    const timerMinutesToday = Math.round(
      todayCompletedSessions
        .filter((s) => s.recordingMethod === 'timer')
        .reduce((acc, s) => acc + s.activeMs, 0) / 60_000,
    );
    const manualMinutesToday = Math.round(
      todayCompletedSessions
        .filter((s) => s.recordingMethod === 'manual')
        .reduce((acc, s) => acc + s.activeMs, 0) / 60_000,
    );
    const actualMinutesToday = timerMinutesToday + manualMinutesToday;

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
    const totalActualMinutes = totalTimerMinutes + totalManualMinutes;

    const dailyCompletionPercentage =
      subject.dailyTargetMinutes > 0
        ? Math.min(100, Math.round((actualMinutesToday / subject.dailyTargetMinutes) * 100))
        : 0;

    // Syllabus progress strictly reflects genuine topic completion records.
    // Never mix daily study time or question attempts into syllabus progress.
    const storyProgressPercentage =
      topicProgress.totalTopics > 0 ? topicProgress.completionPercentage : 0;

    const hasRecordedActivity =
      totalActualMinutes > 0 ||
      topicProgress.completedTopics > 0 ||
      topicProgress.inProgressTopics > 0;

    const recentSessions = [...completedSubjectSessions]
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
      .slice(0, 5);

    return {
      subject,
      topics: subjectTopics,
      topicProgress,
      plannedMinutesToday,
      timerMinutesToday,
      manualMinutesToday,
      actualMinutesToday,
      totalTimerMinutes,
      totalManualMinutes,
      totalActualMinutes,
      dailyCompletionPercentage,
      storyProgressPercentage,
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
      const subjects = ensureHydratedFromOnboarding(userId);
      const subject = subjects.find((s) => s.id === subjectId);
      const allBlocks = (timetableBlocksStore.read() ?? []).filter(
        (b) => b.userId === userId && b.subjectId === subjectId,
      );
      const allSessions = (recordedSessionsStore.read() ?? []).filter(
        (s) => s.userId === userId && s.subjectId === subjectId,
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
        (s) => s.userId !== userId,
      );
      subjectsStore.write([...otherUsers, ...result.subjects]);
      syncSubjectsToOnboardingProfile(userId, result.subjects);
      return result;
    },

    async saveSubject(input: SubjectUpsertInput, userId = DEMO_USER_ID) {
      const existingUserSubjects = ensureHydratedFromOnboarding(userId);
      const allSubjects = subjectsStore.read() ?? [];
      const otherUsers = allSubjects.filter((s) => s.userId !== userId);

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
        dailyTargetMinutes: input.dailyTargetMinutes,
        examIds: input.examIds ?? existing?.examIds ?? [],
        targetCompletionDate: cleanTargetDate,
        isActive: input.isActive ?? existing?.isActive ?? true,
        isCustom: input.isCustom ?? existing?.isCustom ?? true,
        displayOrder: nextDisplayOrder,
        source: existing?.source ?? 'user',
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      };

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
      const existingUserSubjects = ensureHydratedFromOnboarding(userId);
      const allSubjects = subjectsStore.read() ?? [];
      const otherUsers = allSubjects.filter((s) => s.userId !== userId);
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
      defaultDailyTargetMinutes = 60,
    ) {
      const allSubjects = subjectsStore.read() ?? [];
      const existingUserSubjects = allSubjects.filter((s) => s.userId === userId);
      const otherUsers = allSubjects.filter((s) => s.userId !== userId);

      const existingById = new Map(existingUserSubjects.map((s) => [s.id, s]));
      const existingByName = new Map(
        existingUserSubjects.map((s) => [s.name.trim().toLowerCase(), s]),
      );

      const syncedRaw: SubjectRecord[] = onboardingSubjects.map((sub, index) => {
        const match =
          existingById.get(sub.id) ??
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
      const finalSynced = hasDeprecated
        ? migrateUserSubjectsInternal(userId, syncedRaw, {
            ensureAllCoreSubjects: true,
          }).subjects
        : syncedRaw;

      subjectsStore.write([...otherUsers, ...finalSynced]);
      return finalSynced;
    },

    async getSubjectsWithMetrics(userId = DEMO_USER_ID, referenceDate = new Date()) {
      const userSubjects = ensureHydratedFromOnboarding(userId);
      const allTopics = topicsStore.read() ?? [];
      const allBlocks = (timetableBlocksStore.read() ?? []).filter((b) => b.userId === userId);
      const allSessions = (recordedSessionsStore.read() ?? []).filter((s) => s.userId === userId);
      const todayKey = formatLocalDateKey(referenceDate);

      return userSubjects.map((subject) =>
        buildSubjectMetrics(subject, allTopics, allBlocks, allSessions, todayKey),
      );
    },

    async getSubjectWithMetricsById(
      subjectId,
      userId = DEMO_USER_ID,
      referenceDate = new Date(),
    ) {
      const userSubjects = ensureHydratedFromOnboarding(userId);
      const subject = userSubjects.find((s) => s.id === subjectId);
      if (!subject) {
        return null;
      }

      const allTopics = topicsStore.read() ?? [];
      const allBlocks = (timetableBlocksStore.read() ?? []).filter((b) => b.userId === userId);
      const allSessions = (recordedSessionsStore.read() ?? []).filter((s) => s.userId === userId);
      const todayKey = formatLocalDateKey(referenceDate);

      return buildSubjectMetrics(subject, allTopics, allBlocks, allSessions, todayKey);
    },
  };
}
