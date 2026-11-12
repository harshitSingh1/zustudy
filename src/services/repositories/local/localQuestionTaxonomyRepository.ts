import {
  generateTopicCodeForCustomTopic,
  isDisallowedImageReasoningText,
} from '@/services/questionBank/approvedCurriculum';
import { slugifyTaxonomyName } from '@/services/questionBank/questionNormalizer';
import {
  STARTER_TAXONOMY_EXAMS,
  STARTER_TAXONOMY_SUBJECTS,
  STARTER_TAXONOMY_TOPICS,
} from '@/services/questionBank/starterTaxonomy';
import { RepositoryError } from '@/services/repositories/errors';
import type { QuestionTaxonomyRepository } from '@/services/repositories/interfaces/QuestionTaxonomyRepository';
import type { VersionedStore } from '@/services/storage/versionedStore';
import type {
  TaxonomyExamRecord,
  TaxonomySubjectRecord,
  TaxonomyTopicRecord,
} from '@/types/domain';

export function createLocalQuestionTaxonomyRepository(params: {
  subjectsStore: VersionedStore<TaxonomySubjectRecord[]>;
  topicsStore: VersionedStore<TaxonomyTopicRecord[]>;
  examsStore: VersionedStore<TaxonomyExamRecord[]>;
}): QuestionTaxonomyRepository {
  const { subjectsStore, topicsStore, examsStore } = params;

  function readSubjects(): TaxonomySubjectRecord[] {
    const stored = subjectsStore.read();
    if (stored && stored.length > 0) {
      const byId = new Map(stored.map((s) => [s.id, s]));
      let changed = false;
      for (const starter of STARTER_TAXONOMY_SUBJECTS) {
        if (!byId.has(starter.id)) {
          byId.set(starter.id, { ...starter });
          changed = true;
        } else {
          const cur = byId.get(starter.id)!;
          const mergedKeys = Array.from(
            new Set([
              ...(cur.mappedStudentSubjectKeys ?? []),
              ...starter.mappedStudentSubjectKeys,
            ]),
          );
          if (
            mergedKeys.length !== (cur.mappedStudentSubjectKeys ?? []).length ||
            cur.subjectCode !== starter.subjectCode ||
            !cur.nameHi
          ) {
            byId.set(starter.id, {
              ...cur,
              subjectCode: starter.subjectCode,
              nameHi: cur.nameHi ?? starter.nameHi,
              description: starter.description ?? cur.description,
              mappedStudentSubjectKeys: mergedKeys,
            });
            changed = true;
          }
        }
      }
      const list = Array.from(byId.values()).sort(
        (a, b) => a.displayOrder - b.displayOrder,
      );
      if (changed) {
        subjectsStore.write(list);
      }
      return list;
    }
    const seeded = STARTER_TAXONOMY_SUBJECTS.map((s) => ({ ...s }));
    subjectsStore.write(seeded);
    return seeded;
  }

  function readTopics(): TaxonomyTopicRecord[] {
    const stored = topicsStore.read();
    if (stored && stored.length > 0) {
      const filteredStored = stored.filter(
        (t) => !isDisallowedImageReasoningText(t.name),
      );
      let changed = filteredStored.length !== stored.length;
      const byId = new Map(filteredStored.map((t) => [t.id, t]));
      for (const starter of STARTER_TAXONOMY_TOPICS) {
        if (!byId.has(starter.id)) {
          byId.set(starter.id, { ...starter });
          changed = true;
        } else {
          const cur = byId.get(starter.id)!;
          const needsBilingualSync =
            cur.topicCode !== starter.topicCode ||
            cur.name !== starter.name ||
            !cur.nameHi ||
            !cur.chapterName ||
            !cur.chapterNameHi ||
            !cur.learningContent?.introductionHi ||
            cur.displayOrder !== starter.displayOrder ||
            (starter.applicableExamStreams && !cur.applicableExamStreams);

          if (needsBilingualSync) {
            byId.set(starter.id, {
              ...cur,
              topicCode: starter.topicCode,
              name: starter.name,
              nameHi: starter.nameHi ?? cur.nameHi,
              chapterName: starter.chapterName ?? cur.chapterName,
              chapterNameHi: starter.chapterNameHi ?? cur.chapterNameHi,
              applicableExamIds:
                cur.applicableExamIds?.length
                  ? cur.applicableExamIds
                  : starter.applicableExamIds,
              applicableExamStreams:
                starter.applicableExamStreams ?? cur.applicableExamStreams,
              difficulty: cur.difficulty ?? starter.difficulty,
              displayOrder: starter.displayOrder,
              learningContent:
                cur.learningContent?.introductionHi
                  ? cur.learningContent
                  : starter.learningContent,
            });
            changed = true;
          }
        }
      }

      // Ensure any custom topics also have a permanent topicCode
      const usedCodes = new Set<string>();
      for (const topic of byId.values()) {
        if (topic.topicCode) {
          usedCodes.add(topic.topicCode.toUpperCase());
        }
      }
      for (const [id, topic] of byId.entries()) {
        if (!topic.topicCode) {
          const generatedCode = generateTopicCodeForCustomTopic({
            subjectId: topic.subjectId,
            chapterName: topic.chapterName,
            topicName: topic.name,
            existingTopicCodes: usedCodes,
          });
          usedCodes.add(generatedCode.toUpperCase());
          byId.set(id, { ...topic, topicCode: generatedCode });
          changed = true;
        }
      }

      const list = Array.from(byId.values()).sort(
        (a, b) => a.displayOrder - b.displayOrder,
      );
      if (changed) {
        topicsStore.write(list);
      }
      return list;
    }
    const seeded = STARTER_TAXONOMY_TOPICS.map((t) => ({ ...t }));
    topicsStore.write(seeded);
    return seeded;
  }

  function readExams(): TaxonomyExamRecord[] {
    const stored = examsStore.read();
    if (stored && stored.length > 0) {
      const byId = new Map(stored.map((e) => [e.id, e]));
      let changed = false;
      for (const starter of STARTER_TAXONOMY_EXAMS) {
        if (!byId.has(starter.id)) {
          byId.set(starter.id, { ...starter });
          changed = true;
        }
      }
      const list = Array.from(byId.values()).sort(
        (a, b) => a.displayOrder - b.displayOrder,
      );
      if (changed) {
        examsStore.write(list);
      }
      return list;
    }
    const seeded = STARTER_TAXONOMY_EXAMS.map((e) => ({ ...e }));
    examsStore.write(seeded);
    return seeded;
  }

  return {
    async getSnapshot() {
      return {
        subjects: readSubjects(),
        topics: readTopics(),
        exams: readExams(),
      };
    },

    async upsertSubject(input) {
      const subjects = readSubjects();
      const trimmedName = input.name.trim();
      if (!trimmedName) {
        throw new RepositoryError('validation', 'Subject name is required.');
      }

      const duplicate = subjects.find(
        (s) =>
          s.id !== input.id &&
          s.name.trim().toLowerCase() === trimmedName.toLowerCase(),
      );
      if (duplicate) {
        throw new RepositoryError(
          'conflict',
          `A taxonomy subject named "${trimmedName}" already exists.`,
        );
      }

      const nowIso = new Date().toISOString();
      const slug = slugifyTaxonomyName(trimmedName);

      if (input.id) {
        const idx = subjects.findIndex((s) => s.id === input.id);
        if (idx === -1) {
          throw new RepositoryError('not_found', 'Taxonomy subject not found.');
        }
        const existing = subjects[idx];
        const updated: TaxonomySubjectRecord = {
          ...existing,
          name: trimmedName,
          nameHi: input.nameHi?.trim() || existing.nameHi,
          slug,
          category: input.category ?? existing.category,
          colorKey: input.colorKey ?? existing.colorKey,
          iconKey: input.iconKey ?? existing.iconKey,
          description: input.description ?? existing.description,
          mappedStudentSubjectKeys:
            input.mappedStudentSubjectKeys ?? existing.mappedStudentSubjectKeys,
          displayOrder: input.displayOrder ?? existing.displayOrder,
          isActive: input.isActive ?? existing.isActive,
          updatedAt: nowIso,
        };
        subjects[idx] = updated;
        subjectsStore.write(subjects);
        return updated;
      }

      const created: TaxonomySubjectRecord = {
        id: `tax_subj_${slug}_${Date.now().toString(36)}`,
        slug,
        name: trimmedName,
        nameHi: input.nameHi?.trim(),
        category: input.category ?? 'competitive',
        colorKey: input.colorKey ?? 'sky',
        iconKey: input.iconKey ?? 'BookOpen',
        description: input.description?.trim(),
        mappedStudentSubjectKeys: input.mappedStudentSubjectKeys ?? [slug],
        displayOrder: input.displayOrder ?? subjects.length + 1,
        isActive: input.isActive ?? true,
        isArchived: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      const next = [...subjects, created];
      subjectsStore.write(next);
      return created;
    },

    async toggleSubjectActive(subjectId, isActive) {
      const subjects = readSubjects();
      const idx = subjects.findIndex((s) => s.id === subjectId);
      if (idx === -1) {
        throw new RepositoryError('not_found', 'Taxonomy subject not found.');
      }
      const updated: TaxonomySubjectRecord = {
        ...subjects[idx],
        isActive,
        updatedAt: new Date().toISOString(),
      };
      subjects[idx] = updated;
      subjectsStore.write(subjects);
      return updated;
    },

    async archiveSubject(subjectId, isArchived = true) {
      const subjects = readSubjects();
      const idx = subjects.findIndex((s) => s.id === subjectId);
      if (idx === -1) {
        throw new RepositoryError('not_found', 'Taxonomy subject not found.');
      }
      const updated: TaxonomySubjectRecord = {
        ...subjects[idx],
        isArchived,
        isActive: isArchived ? false : true,
        updatedAt: new Date().toISOString(),
      };
      subjects[idx] = updated;
      subjectsStore.write(subjects);
      return updated;
    },

    async deleteSubject(subjectId, referencedSubjectIds) {
      if (referencedSubjectIds.has(subjectId)) {
        throw new RepositoryError(
          'conflict',
          'Cannot delete a taxonomy subject that is referenced by existing questions. Archive it instead.',
        );
      }
      const topics = readTopics();
      if (topics.some((t) => t.subjectId === subjectId)) {
        throw new RepositoryError(
          'conflict',
          'Cannot delete a taxonomy subject that still contains topics. Archive it or remove its topics first.',
        );
      }
      const subjects = readSubjects().filter((s) => s.id !== subjectId);
      subjectsStore.write(subjects);
    },

    async reorderSubject(subjectId, direction) {
      const subjects = readSubjects();
      const idx = subjects.findIndex((s) => s.id === subjectId);
      if (idx === -1) return subjects;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= subjects.length) return subjects;
      const swapped = [...subjects];
      const temp = swapped[idx];
      swapped[idx] = swapped[targetIdx];
      swapped[targetIdx] = temp;
      const reindexed = swapped.map((s, i) => ({
        ...s,
        displayOrder: i + 1,
      }));
      subjectsStore.write(reindexed);
      return reindexed;
    },

    async upsertTopic(input) {
      const topics = readTopics();
      const trimmedName = input.name.trim();
      if (!trimmedName) {
        throw new RepositoryError('validation', 'Topic name is required.');
      }

      if (isDisallowedImageReasoningText(trimmedName)) {
        throw new RepositoryError(
          'validation',
          'Image-based reasoning topics (such as Figure Series, Mirror Image, Water Image, Paper Folding, or Embedded Figures) are excluded from the text-only curriculum.',
        );
      }

      const parentId = input.parentTopicId ?? null;
      const duplicate = topics.find(
        (t) =>
          t.id !== input.id &&
          t.subjectId === input.subjectId &&
          t.parentTopicId === parentId &&
          t.name.trim().toLowerCase() === trimmedName.toLowerCase(),
      );
      if (duplicate) {
        throw new RepositoryError(
          'conflict',
          `A topic named "${trimmedName}" already exists under this subject/parent.`,
        );
      }

      const nowIso = new Date().toISOString();
      const slug = slugifyTaxonomyName(trimmedName);

      if (input.id) {
        const idx = topics.findIndex((t) => t.id === input.id);
        if (idx === -1) {
          throw new RepositoryError('not_found', 'Taxonomy topic not found.');
        }
        const existing = topics[idx];
        if (
          input.topicCode &&
          input.topicCode.trim() &&
          input.topicCode.trim().toUpperCase() !==
            existing.topicCode.toUpperCase()
        ) {
          throw new RepositoryError(
            'validation',
            `Topic code "${existing.topicCode}" is permanent and cannot be modified once assigned.`,
          );
        }

        const updated: TaxonomyTopicRecord = {
          ...existing,
          topicCode: existing.topicCode,
          subjectId: input.subjectId,
          parentTopicId: parentId,
          chapterName: input.chapterName?.trim() || existing.chapterName,
          chapterNameHi: input.chapterNameHi?.trim() || existing.chapterNameHi,
          name: trimmedName,
          nameHi: input.nameHi?.trim() || existing.nameHi,
          slug,
          description: input.description ?? existing.description,
          applicableExamIds:
            input.applicableExamIds ?? existing.applicableExamIds,
          applicableExamStreams:
            input.applicableExamStreams ?? existing.applicableExamStreams,
          difficulty: input.difficulty ?? existing.difficulty,
          learningContent: input.learningContent ?? existing.learningContent,
          displayOrder: input.displayOrder ?? existing.displayOrder,
          isActive: input.isActive ?? existing.isActive,
          updatedAt: nowIso,
        };
        topics[idx] = updated;
        topicsStore.write(topics);
        return updated;
      }

      const existingTopicCodes = new Set(
        topics.map((t) => t.topicCode.toUpperCase()),
      );
      const requestedCode = input.topicCode?.trim().toUpperCase();
      if (requestedCode && existingTopicCodes.has(requestedCode)) {
        throw new RepositoryError(
          'conflict',
          `A topic with topic_code "${requestedCode}" already exists.`,
        );
      }

      const assignedTopicCode =
        requestedCode ||
        generateTopicCodeForCustomTopic({
          subjectId: input.subjectId,
          chapterName: input.chapterName,
          topicName: trimmedName,
          existingTopicCodes,
        });

      const siblings = topics.filter(
        (t) => t.subjectId === input.subjectId && t.parentTopicId === parentId,
      );
      const created: TaxonomyTopicRecord = {
        id: `tax_topic_${slug}_${Date.now().toString(36)}`,
        topicCode: assignedTopicCode,
        subjectId: input.subjectId,
        parentTopicId: parentId,
        chapterName: input.chapterName?.trim(),
        chapterNameHi: input.chapterNameHi?.trim(),
        slug,
        name: trimmedName,
        nameHi: input.nameHi?.trim(),
        description: input.description?.trim(),
        applicableExamIds: input.applicableExamIds ?? [],
        applicableExamStreams: input.applicableExamStreams,
        difficulty: input.difficulty ?? 'medium',
        learningContent: input.learningContent,
        displayOrder: input.displayOrder ?? siblings.length + 1,
        isActive: input.isActive ?? true,
        isArchived: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      const next = [...topics, created];
      topicsStore.write(next);
      return created;
    },

    async toggleTopicActive(topicId, isActive) {
      const topics = readTopics();
      const idx = topics.findIndex((t) => t.id === topicId);
      if (idx === -1) {
        throw new RepositoryError('not_found', 'Taxonomy topic not found.');
      }
      const updated: TaxonomyTopicRecord = {
        ...topics[idx],
        isActive,
        updatedAt: new Date().toISOString(),
      };
      topics[idx] = updated;
      topicsStore.write(topics);
      return updated;
    },

    async archiveTopic(topicId, isArchived = true) {
      const topics = readTopics();
      const idx = topics.findIndex((t) => t.id === topicId);
      if (idx === -1) {
        throw new RepositoryError('not_found', 'Taxonomy topic not found.');
      }
      const updated: TaxonomyTopicRecord = {
        ...topics[idx],
        isArchived,
        isActive: isArchived ? false : true,
        updatedAt: new Date().toISOString(),
      };
      topics[idx] = updated;
      topicsStore.write(topics);
      return updated;
    },

    async deleteTopic(topicId, referencedTopicIds) {
      if (referencedTopicIds.has(topicId)) {
        throw new RepositoryError(
          'conflict',
          'Cannot delete a taxonomy topic or subtopic that is referenced by existing questions. Archive it instead.',
        );
      }
      const topics = readTopics();
      if (topics.some((t) => t.parentTopicId === topicId)) {
        throw new RepositoryError(
          'conflict',
          'Cannot delete a parent topic that still has subtopics. Archive it or remove its subtopics first.',
        );
      }
      const next = topics.filter((t) => t.id !== topicId);
      topicsStore.write(next);
    },

    async reorderTopic(topicId, direction) {
      const topics = readTopics();
      const target = topics.find((t) => t.id === topicId);
      if (!target) return topics;
      const siblings = topics
        .filter(
          (t) =>
            t.subjectId === target.subjectId &&
            t.parentTopicId === target.parentTopicId,
        )
        .sort((a, b) => a.displayOrder - b.displayOrder);
      const sIdx = siblings.findIndex((s) => s.id === topicId);
      const swapIdx = direction === 'up' ? sIdx - 1 : sIdx + 1;
      if (swapIdx < 0 || swapIdx >= siblings.length) return topics;

      const swappedSiblings = [...siblings];
      const temp = swappedSiblings[sIdx];
      swappedSiblings[sIdx] = swappedSiblings[swapIdx];
      swappedSiblings[swapIdx] = temp;

      const orderById = new Map<string, number>();
      swappedSiblings.forEach((s, i) => orderById.set(s.id, i + 1));

      const next = topics.map((t) =>
        orderById.has(t.id)
          ? { ...t, displayOrder: orderById.get(t.id)! }
          : t,
      );
      topicsStore.write(next);
      return next;
    },

    async upsertExam(input) {
      const exams = readExams();
      const trimmedName = input.name.trim();
      if (!trimmedName) {
        throw new RepositoryError('validation', 'Exam name is required.');
      }

      const duplicate = exams.find(
        (e) =>
          e.id !== input.id &&
          e.name.trim().toLowerCase() === trimmedName.toLowerCase(),
      );
      if (duplicate) {
        throw new RepositoryError(
          'conflict',
          `An exam entry named "${trimmedName}" already exists.`,
        );
      }

      const nowIso = new Date().toISOString();
      const slug = slugifyTaxonomyName(trimmedName);

      if (input.id) {
        const idx = exams.findIndex((e) => e.id === input.id);
        if (idx === -1) {
          throw new RepositoryError('not_found', 'Taxonomy exam not found.');
        }
        const existing = exams[idx];
        const updated: TaxonomyExamRecord = {
          ...existing,
          name: trimmedName,
          nameHi: input.nameHi?.trim() || existing.nameHi,
          slug,
          category: input.category,
          description: input.description ?? existing.description,
          subjectIds: input.subjectIds ?? existing.subjectIds,
          displayOrder: input.displayOrder ?? existing.displayOrder,
          isActive: input.isActive ?? existing.isActive,
          updatedAt: nowIso,
        };
        exams[idx] = updated;
        examsStore.write(exams);
        return updated;
      }

      const created: TaxonomyExamRecord = {
        id: `tax_exam_${slug}_${Date.now().toString(36)}`,
        slug,
        name: trimmedName,
        nameHi: input.nameHi?.trim(),
        category: input.category,
        description: input.description?.trim(),
        subjectIds: input.subjectIds ?? [],
        displayOrder: input.displayOrder ?? exams.length + 1,
        isActive: input.isActive ?? true,
        isArchived: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      const next = [...exams, created];
      examsStore.write(next);
      return created;
    },

    async toggleExamActive(examId, isActive) {
      const exams = readExams();
      const idx = exams.findIndex((e) => e.id === examId);
      if (idx === -1) {
        throw new RepositoryError('not_found', 'Taxonomy exam not found.');
      }
      const updated: TaxonomyExamRecord = {
        ...exams[idx],
        isActive,
        updatedAt: new Date().toISOString(),
      };
      exams[idx] = updated;
      examsStore.write(exams);
      return updated;
    },

    async archiveExam(examId, isArchived = true) {
      const exams = readExams();
      const idx = exams.findIndex((e) => e.id === examId);
      if (idx === -1) {
        throw new RepositoryError('not_found', 'Taxonomy exam not found.');
      }
      const updated: TaxonomyExamRecord = {
        ...exams[idx],
        isArchived,
        isActive: isArchived ? false : true,
        updatedAt: new Date().toISOString(),
      };
      exams[idx] = updated;
      examsStore.write(exams);
      return updated;
    },

    async deleteExam(examId, referencedExamIds) {
      if (referencedExamIds.has(examId)) {
        throw new RepositoryError(
          'conflict',
          'Cannot delete an exam entry referenced by existing questions. Archive it instead.',
        );
      }
      const exams = readExams().filter((e) => e.id !== examId);
      examsStore.write(exams);
    },

    async resetToStarterTaxonomy() {
      const subjects = STARTER_TAXONOMY_SUBJECTS.map((s) => ({ ...s }));
      const topics = STARTER_TAXONOMY_TOPICS.map((t) => ({ ...t }));
      const exams = STARTER_TAXONOMY_EXAMS.map((e) => ({ ...e }));
      subjectsStore.write(subjects);
      topicsStore.write(topics);
      examsStore.write(exams);
      return { subjects, topics, exams };
    },
  };
}
