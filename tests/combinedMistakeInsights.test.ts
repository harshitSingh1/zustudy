import { describe,it,expect } from 'vitest';
import { collectMistakeCounts,summarizeMistakeCounts } from '@/services/revision/combinedMistakeInsights';
import type { QuizAttemptRecord } from '@/types/domain';
import type { KnockoutMatchRecord,ZustudyLeagueParticipationRecord } from '@/types/league';
describe('combined mistake insights',()=>{
it('sums finalized own mistakes once, separates skipped questions and excludes other students',()=>{
const a={id:'a',userId:'u',status:'completed',itemStates:{},scoreSummary:{incorrectCount:3,unansweredCount:2},updatedAt:'2026-11-29T00:00:00Z'} as unknown as QuizAttemptRecord;
const m={id:'m',participantOneId:'u',status:'completed',finalSummary:{playerOne:{incorrectCount:4,unansweredCount:1}},createdAt:'2026-11-29T00:00:00Z'} as unknown as KnockoutMatchRecord;
const p={id:'p',seasonId:'s',seasonType:'weekly',userId:'u',attemptStatus:'submitted',incorrectCount:5,unansweredCount:3,startedAt:'2026-11-29T00:00:00Z'} as unknown as ZustudyLeagueParticipationRecord;
const rows=collectMistakeCounts('u',[a,a,{...a,id:'other',userId:'other'}],[m,{...m,id:'live',status:'in_progress'}],[p,p,{...p,seasonId:'other',userId:'other'}]);
expect(summarizeMistakeCounts(rows,new Date('2026-11-30T00:00:00Z'))).toMatchObject({total:12,unanswered:6,weekly:12,monthly:12,sources:{subjects:3,knockout:4,weekly:5,biweekly:0}});
});
});
