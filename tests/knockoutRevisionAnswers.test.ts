import { describe,expect,it } from 'vitest';
import { applyKnockoutReview, hasUsableAnswer } from '@/services/league/knockoutReview';
import { evaluateQuestionResponse, formatCorrectAnswerText } from '@/services/practice/answerEvaluator';
import type { QuizQuestionSnapshot } from '@/types/domain';
const snapshot = {questionId:'kv2_match_0',type:'single_choice',options:[{id:'opt_a',text:'1'},{id:'opt_b',text:'4'},{id:'opt_c',text:'3'},{id:'opt_d',text:'2'}],answerSnapshot:{kind:'single_choice',correctOptionId:'__server_only__'},explanation:'',marks:100,negativeMarks:25} as QuizQuestionSnapshot;
const review = {question_id:snapshot.questionId,correct_option:'A',explanation_en:'12 − 10 − 1 = 1',explanation_hi:'12 − 10 − 1 = 1',subject:'VR' as const,topic:'Alphabet positions',statement_en:'How many letters are strictly between positions 10 and 12?',statement_hi:'10 और 12 के बीच कितने अक्षर हैं?',options_json:[{letter:'A',text_en:'1',text_hi:'1'},{letter:'B',text_en:'4',text_hi:'4'},{letter:'C',text_en:'3',text_hi:'3'},{letter:'D',text_en:'2',text_hi:'2'}]};
describe('completed Knockout revision answers',()=>{
  it('rejects the live answer placeholder and restores the exact correct option',()=>{
    expect(hasUsableAnswer(snapshot)).toBe(false);
    const repaired=applyKnockoutReview(snapshot,review);
    expect(hasUsableAnswer(repaired)).toBe(true);
    expect(formatCorrectAnswerText(repaired)).toBe('1');
    expect(evaluateQuestionResponse(repaired,{kind:'single_choice',selectedOptionId:'opt_a'}).isCorrect).toBe(true);
    expect(evaluateQuestionResponse(repaired,{kind:'single_choice',selectedOptionId:'opt_d'}).isCorrect).toBe(false);
    expect(repaired.explanation).toBe(review.explanation_en);
  });
  it('refuses mismatched question identities',()=>expect(()=>applyKnockoutReview(snapshot,{...review,question_id:'other'})).toThrow());
});
