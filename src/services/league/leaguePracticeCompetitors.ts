import type { ZustudyLeagueSeasonRecord } from '@/types/league';

// Display-only simulated benchmarks. Never write these into official standings,
// student accounts, participation records, rewards or analytics.
export function buildLeaguePracticeCompetitors(season: Pick<ZustudyLeagueSeasonRecord, 'id' | 'type' | 'seasonNumber'>) {
  let seed = 2166136261;
  for (const ch of season.id) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619);
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return (seed >>> 0) / 4294967296; };
  const first=['Aarav','Riya','Sonu','Meera','Arjun','Ananya','Kunal','Isha','Rohan','Kavya','Nikhil','Neha','Aditya','Diya','Sahil','Sanya','Vivek','Aditi','Rahul','Priya','Kabir','Tara','Dev','Simran','Yash'];
  const last=['Kumar','Sharma','Patel','Singh','Verma','Gupta','Joshi','Das','Rao','Mehta','Jain','Yadav','Shah','Saxena','Nair','Roy','Mishra','Saini','Bansal','Seth'];
  return Array.from({ length: 50 }, (_, i) => {
    const displayName=first[Math.floor(random()*first.length)]+' '+last[Math.floor(random()*last.length)];
    const score=30+Math.floor(random()*81)/2;
    const suffix=String((season.seasonNumber*2+(season.type==='weekly'?0:1))*100+ i+1);
    return {studentId:displayName.toLowerCase().replace(/ /g,'')+suffix,displayName, score,
      completionTimeMs: 300000 + Math.floor(random() * 1500000) };
  }).sort((a,b) => b.score-a.score || a.completionTimeMs-b.completionTimeMs || a.studentId.localeCompare(b.studentId));
}
