import { describe, it, expect } from 'vitest';
import { buildLeaguePracticeCompetitors } from '@/services/league/leaguePracticeCompetitors';
describe('simulated league benchmarks',()=>{
 it('generates stable unique season-specific identities and scores from 30 to 70',()=>{
  const season={id:'league_weekly_s47',type:'weekly' as const,seasonNumber:47};
  const rows=buildLeaguePracticeCompetitors(season);
  expect(rows).toHaveLength(50);
  expect(new Set(rows.map(r=>r.studentId)).size).toBe(50);
  expect(rows.every(r=>r.score>=30 && r.score<=70)).toBe(true);
  expect(rows).toEqual(buildLeaguePracticeCompetitors(season));
  expect(rows.every((r,i)=>i===0||rows[i-1]!.score>=r.score)).toBe(true);
  expect(buildLeaguePracticeCompetitors({...season,id:'league_biweekly_s24',type:'biweekly',seasonNumber:24}).some(r=>rows.some(w=>w.studentId===r.studentId))).toBe(false);
 });
});
