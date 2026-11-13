import { STARTER_TAXONOMY_SUBJECTS, STARTER_TAXONOMY_TOPICS } from '../src/services/questionBank/starterTaxonomy';

const coreCodes = new Set(['QA', 'VR', 'EN', 'GA', 'PK', 'SM', 'CK']);
export const mcqSubjects = STARTER_TAXONOMY_SUBJECTS.filter((s) => coreCodes.has(s.subjectCode ?? ''));
export const mcqTopics = STARTER_TAXONOMY_TOPICS.filter((t) =>
  t.parentTopicId === null && t.isActive && !t.isArchived && mcqSubjects.some((s) => s.id === t.subjectId));
export const subjectFolders: Record<string, string> = {
  QA: 'quantitative-aptitude', VR: 'verbal-reasoning', EN: 'english', GA: 'general-awareness',
  PK: 'professional-knowledge', SM: 'speed-maths', CK: 'computer-knowledge',
};
