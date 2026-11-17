import { STARTER_TAXONOMY_SUBJECTS } from '@/services/questionBank/starterTaxonomy';
import type { SubjectRecord } from '@/types/domain';

export function resolveTaxonomySubjectIdForStudentSubject(
  subject: Pick<SubjectRecord, 'subjectKey' | 'name'>,
): string | null {
  const keyLower = subject.subjectKey.trim().toLowerCase();
  const nameLower = subject.name.trim().toLowerCase();

  const allTaxonomySubjects = STARTER_TAXONOMY_SUBJECTS;
  const directMatch = allTaxonomySubjects.find(
    (ts) =>
      ts.id.toLowerCase() === keyLower ||
      ts.slug.toLowerCase() === keyLower ||
      ts.name.toLowerCase() === nameLower ||
      ts.mappedStudentSubjectKeys.some((k) => k.toLowerCase() === keyLower),
  );
  if (directMatch) return directMatch.id;

  if (
    nameLower.includes('speed math') ||
    keyLower.includes('speed_maths')
  ) {
    return 'tax_subj_speed_maths';
  }
  if (
    nameLower.includes('professional') ||
    keyLower.includes('professional')
  ) {
    return 'tax_subj_professional_knowledge';
  }
  if (
    nameLower.includes('quant') ||
    nameLower.includes('math') ||
    nameLower.includes('arithmetic')
  ) {
    return 'tax_subj_mathematics';
  }
  if (
    nameLower.includes('reason') ||
    nameLower.includes('intelligence') ||
    nameLower.includes('logic')
  ) {
    return 'tax_subj_reasoning';
  }
  if (nameLower.includes('english') || nameLower.includes('verbal')) {
    return 'tax_subj_english';
  }
  if (nameLower.includes('hindi')) {
    return 'tax_subj_hindi';
  }
  if (nameLower.includes('computer') || nameLower.includes('data structure')) {
    return 'tax_subj_computer';
  }
  if (
    nameLower.includes('awareness') ||
    nameLower.includes('polity') ||
    nameLower.includes('history') ||
    nameLower.includes('geography') ||
    nameLower.includes('econom') ||
    nameLower.includes('gk')
  ) {
    return 'tax_subj_general_awareness';
  }
  if (
    nameLower.includes('physic') ||
    nameLower.includes('chemis') ||
    nameLower.includes('biolog') ||
    nameLower.includes('science') ||
    nameLower.includes('electrodynamic')
  ) {
    return 'tax_subj_science';
  }

  return null;
}
