import type { ZustudyLeagueSeasonRecord } from '@/types/league';

// Display-only simulated benchmarks. Never write these into official standings,
// student accounts, participation records, rewards or analytics.
export function buildLeaguePracticeCompetitors(season: Pick<ZustudyLeagueSeasonRecord, 'id' | 'type' | 'seasonNumber'>) {
  let seed = 2166136261;
  for (const ch of season.id) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619);
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return (seed >>> 0) / 4294967296; };
  return Array.from({ length: 50 }, (_, i) => {
    const correct = 16 + Math.floor(random() * 17);
    const wrong = Math.floor(random() * (41 - correct));
    const score = Math.max(40, correct * 2.5 - wrong * .5);
    return { studentId: 'SIM-' + season.type.toUpperCase() + '-' + season.seasonNumber + '-' + String(i + 1).padStart(2, '0'),
      displayName: 'Practice competitor ' + String(i + 1).padStart(2, '0'), score,
      completionTimeMs: 300000 + Math.floor(random() * 1500000) };
  }).sort((a,b) => b.score-a.score || a.completionTimeMs-b.completionTimeMs || a.studentId.localeCompare(b.studentId));
}
