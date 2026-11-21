-- Align actual server-assigned bots with ten-tiers user calibration and honest result counts.
BEGIN;

INSERT INTO public.virtual_opponents(id,student_id,display_identity,rating,tier,skill_profile,is_active)
VALUES
  ('vopp_beginner_1','practice_beginner_1','Beginner Practice Opponent 1',17,'Beginner','{"baseAccuracy":0.36,"easyAccuracyBonus":0.08,"hardAccuracyPenalty":0.14,"minResponseTimeMs":11500,"maxResponseTimeMs":21500,"skipProbability":0.22,"stallProbability":0.25,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_beginner_2','practice_beginner_2','Beginner Practice Opponent 2',50,'Beginner','{"baseAccuracy":0.36,"easyAccuracyBonus":0.08,"hardAccuracyPenalty":0.14,"minResponseTimeMs":11500,"maxResponseTimeMs":21500,"skipProbability":0.22,"stallProbability":0.25,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_beginner_3','practice_beginner_3','Beginner Practice Opponent 3',83,'Beginner','{"baseAccuracy":0.36,"easyAccuracyBonus":0.08,"hardAccuracyPenalty":0.14,"minResponseTimeMs":11500,"maxResponseTimeMs":21500,"skipProbability":0.22,"stallProbability":0.25,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_beginner_4','practice_beginner_4','Beginner Practice Opponent 4',117,'Beginner','{"baseAccuracy":0.36,"easyAccuracyBonus":0.08,"hardAccuracyPenalty":0.14,"minResponseTimeMs":11500,"maxResponseTimeMs":21500,"skipProbability":0.22,"stallProbability":0.25,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_beginner_5','practice_beginner_5','Beginner Practice Opponent 5',150,'Beginner','{"baseAccuracy":0.36,"easyAccuracyBonus":0.08,"hardAccuracyPenalty":0.14,"minResponseTimeMs":11500,"maxResponseTimeMs":21500,"skipProbability":0.22,"stallProbability":0.25,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_beginner_6','practice_beginner_6','Beginner Practice Opponent 6',183,'Beginner','{"baseAccuracy":0.36,"easyAccuracyBonus":0.08,"hardAccuracyPenalty":0.14,"minResponseTimeMs":11500,"maxResponseTimeMs":21500,"skipProbability":0.22,"stallProbability":0.25,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_novice_1','practice_novice_1','Novice Practice Opponent 1',218,'Novice','{"baseAccuracy":0.44,"easyAccuracyBonus":0.09,"hardAccuracyPenalty":0.14,"minResponseTimeMs":9800,"maxResponseTimeMs":18500,"skipProbability":0.17,"stallProbability":0.2,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_novice_2','practice_novice_2','Novice Practice Opponent 2',251,'Novice','{"baseAccuracy":0.44,"easyAccuracyBonus":0.09,"hardAccuracyPenalty":0.14,"minResponseTimeMs":9800,"maxResponseTimeMs":18500,"skipProbability":0.17,"stallProbability":0.2,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_novice_3','practice_novice_3','Novice Practice Opponent 3',284,'Novice','{"baseAccuracy":0.44,"easyAccuracyBonus":0.09,"hardAccuracyPenalty":0.14,"minResponseTimeMs":9800,"maxResponseTimeMs":18500,"skipProbability":0.17,"stallProbability":0.2,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_novice_4','practice_novice_4','Novice Practice Opponent 4',317,'Novice','{"baseAccuracy":0.44,"easyAccuracyBonus":0.09,"hardAccuracyPenalty":0.14,"minResponseTimeMs":9800,"maxResponseTimeMs":18500,"skipProbability":0.17,"stallProbability":0.2,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_novice_5','practice_novice_5','Novice Practice Opponent 5',350,'Novice','{"baseAccuracy":0.44,"easyAccuracyBonus":0.09,"hardAccuracyPenalty":0.14,"minResponseTimeMs":9800,"maxResponseTimeMs":18500,"skipProbability":0.17,"stallProbability":0.2,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_novice_6','practice_novice_6','Novice Practice Opponent 6',383,'Novice','{"baseAccuracy":0.44,"easyAccuracyBonus":0.09,"hardAccuracyPenalty":0.14,"minResponseTimeMs":9800,"maxResponseTimeMs":18500,"skipProbability":0.17,"stallProbability":0.2,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_learner_1','practice_learner_1','Learner Practice Opponent 1',417,'Learner','{"baseAccuracy":0.52,"easyAccuracyBonus":0.1,"hardAccuracyPenalty":0.14,"minResponseTimeMs":8500,"maxResponseTimeMs":16200,"skipProbability":0.14,"stallProbability":0.16,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_learner_2','practice_learner_2','Learner Practice Opponent 2',450,'Learner','{"baseAccuracy":0.52,"easyAccuracyBonus":0.1,"hardAccuracyPenalty":0.14,"minResponseTimeMs":8500,"maxResponseTimeMs":16200,"skipProbability":0.14,"stallProbability":0.16,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_learner_3','practice_learner_3','Learner Practice Opponent 3',483,'Learner','{"baseAccuracy":0.52,"easyAccuracyBonus":0.1,"hardAccuracyPenalty":0.14,"minResponseTimeMs":8500,"maxResponseTimeMs":16200,"skipProbability":0.14,"stallProbability":0.16,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_learner_4','practice_learner_4','Learner Practice Opponent 4',516,'Learner','{"baseAccuracy":0.52,"easyAccuracyBonus":0.1,"hardAccuracyPenalty":0.14,"minResponseTimeMs":8500,"maxResponseTimeMs":16200,"skipProbability":0.14,"stallProbability":0.16,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_learner_5','practice_learner_5','Learner Practice Opponent 5',549,'Learner','{"baseAccuracy":0.52,"easyAccuracyBonus":0.1,"hardAccuracyPenalty":0.14,"minResponseTimeMs":8500,"maxResponseTimeMs":16200,"skipProbability":0.14,"stallProbability":0.16,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_learner_6','practice_learner_6','Learner Practice Opponent 6',582,'Learner','{"baseAccuracy":0.52,"easyAccuracyBonus":0.1,"hardAccuracyPenalty":0.14,"minResponseTimeMs":8500,"maxResponseTimeMs":16200,"skipProbability":0.14,"stallProbability":0.16,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_intermediate_1','practice_intermediate_1','Intermediate Practice Opponent 1',617,'Intermediate','{"baseAccuracy":0.6,"easyAccuracyBonus":0.1,"hardAccuracyPenalty":0.13,"minResponseTimeMs":7200,"maxResponseTimeMs":13800,"skipProbability":0.1,"stallProbability":0.12,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_intermediate_2','practice_intermediate_2','Intermediate Practice Opponent 2',650,'Intermediate','{"baseAccuracy":0.6,"easyAccuracyBonus":0.1,"hardAccuracyPenalty":0.13,"minResponseTimeMs":7200,"maxResponseTimeMs":13800,"skipProbability":0.1,"stallProbability":0.12,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_intermediate_3','practice_intermediate_3','Intermediate Practice Opponent 3',683,'Intermediate','{"baseAccuracy":0.6,"easyAccuracyBonus":0.1,"hardAccuracyPenalty":0.13,"minResponseTimeMs":7200,"maxResponseTimeMs":13800,"skipProbability":0.1,"stallProbability":0.12,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_intermediate_4','practice_intermediate_4','Intermediate Practice Opponent 4',716,'Intermediate','{"baseAccuracy":0.6,"easyAccuracyBonus":0.1,"hardAccuracyPenalty":0.13,"minResponseTimeMs":7200,"maxResponseTimeMs":13800,"skipProbability":0.1,"stallProbability":0.12,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_intermediate_5','practice_intermediate_5','Intermediate Practice Opponent 5',749,'Intermediate','{"baseAccuracy":0.6,"easyAccuracyBonus":0.1,"hardAccuracyPenalty":0.13,"minResponseTimeMs":7200,"maxResponseTimeMs":13800,"skipProbability":0.1,"stallProbability":0.12,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_intermediate_6','practice_intermediate_6','Intermediate Practice Opponent 6',782,'Intermediate','{"baseAccuracy":0.6,"easyAccuracyBonus":0.1,"hardAccuracyPenalty":0.13,"minResponseTimeMs":7200,"maxResponseTimeMs":13800,"skipProbability":0.1,"stallProbability":0.12,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_advanced_1','practice_advanced_1','Advanced Practice Opponent 1',817,'Advanced','{"baseAccuracy":0.67,"easyAccuracyBonus":0.09,"hardAccuracyPenalty":0.12,"minResponseTimeMs":6000,"maxResponseTimeMs":11800,"skipProbability":0.08,"stallProbability":0.1,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_advanced_2','practice_advanced_2','Advanced Practice Opponent 2',850,'Advanced','{"baseAccuracy":0.67,"easyAccuracyBonus":0.09,"hardAccuracyPenalty":0.12,"minResponseTimeMs":6000,"maxResponseTimeMs":11800,"skipProbability":0.08,"stallProbability":0.1,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_advanced_3','practice_advanced_3','Advanced Practice Opponent 3',883,'Advanced','{"baseAccuracy":0.67,"easyAccuracyBonus":0.09,"hardAccuracyPenalty":0.12,"minResponseTimeMs":6000,"maxResponseTimeMs":11800,"skipProbability":0.08,"stallProbability":0.1,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_advanced_4','practice_advanced_4','Advanced Practice Opponent 4',916,'Advanced','{"baseAccuracy":0.67,"easyAccuracyBonus":0.09,"hardAccuracyPenalty":0.12,"minResponseTimeMs":6000,"maxResponseTimeMs":11800,"skipProbability":0.08,"stallProbability":0.1,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_advanced_5','practice_advanced_5','Advanced Practice Opponent 5',949,'Advanced','{"baseAccuracy":0.67,"easyAccuracyBonus":0.09,"hardAccuracyPenalty":0.12,"minResponseTimeMs":6000,"maxResponseTimeMs":11800,"skipProbability":0.08,"stallProbability":0.1,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_advanced_6','practice_advanced_6','Advanced Practice Opponent 6',982,'Advanced','{"baseAccuracy":0.67,"easyAccuracyBonus":0.09,"hardAccuracyPenalty":0.12,"minResponseTimeMs":6000,"maxResponseTimeMs":11800,"skipProbability":0.08,"stallProbability":0.1,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_skilled_1','practice_skilled_1','Skilled Practice Opponent 1',1021,'Skilled','{"baseAccuracy":0.74,"easyAccuracyBonus":0.08,"hardAccuracyPenalty":0.1,"minResponseTimeMs":5000,"maxResponseTimeMs":10000,"skipProbability":0.06,"stallProbability":0.08,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_skilled_2','practice_skilled_2','Skilled Practice Opponent 2',1062,'Skilled','{"baseAccuracy":0.74,"easyAccuracyBonus":0.08,"hardAccuracyPenalty":0.1,"minResponseTimeMs":5000,"maxResponseTimeMs":10000,"skipProbability":0.06,"stallProbability":0.08,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_skilled_3','practice_skilled_3','Skilled Practice Opponent 3',1104,'Skilled','{"baseAccuracy":0.74,"easyAccuracyBonus":0.08,"hardAccuracyPenalty":0.1,"minResponseTimeMs":5000,"maxResponseTimeMs":10000,"skipProbability":0.06,"stallProbability":0.08,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_skilled_4','practice_skilled_4','Skilled Practice Opponent 4',1145,'Skilled','{"baseAccuracy":0.74,"easyAccuracyBonus":0.08,"hardAccuracyPenalty":0.1,"minResponseTimeMs":5000,"maxResponseTimeMs":10000,"skipProbability":0.06,"stallProbability":0.08,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_skilled_5','practice_skilled_5','Skilled Practice Opponent 5',1187,'Skilled','{"baseAccuracy":0.74,"easyAccuracyBonus":0.08,"hardAccuracyPenalty":0.1,"minResponseTimeMs":5000,"maxResponseTimeMs":10000,"skipProbability":0.06,"stallProbability":0.08,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_skilled_6','practice_skilled_6','Skilled Practice Opponent 6',1228,'Skilled','{"baseAccuracy":0.74,"easyAccuracyBonus":0.08,"hardAccuracyPenalty":0.1,"minResponseTimeMs":5000,"maxResponseTimeMs":10000,"skipProbability":0.06,"stallProbability":0.08,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_expert_1','practice_expert_1','Expert Practice Opponent 1',1271,'Expert','{"baseAccuracy":0.8,"easyAccuracyBonus":0.07,"hardAccuracyPenalty":0.09,"minResponseTimeMs":4200,"maxResponseTimeMs":8600,"skipProbability":0.04,"stallProbability":0.06,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_expert_2','practice_expert_2','Expert Practice Opponent 2',1312,'Expert','{"baseAccuracy":0.8,"easyAccuracyBonus":0.07,"hardAccuracyPenalty":0.09,"minResponseTimeMs":4200,"maxResponseTimeMs":8600,"skipProbability":0.04,"stallProbability":0.06,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_expert_3','practice_expert_3','Expert Practice Opponent 3',1354,'Expert','{"baseAccuracy":0.8,"easyAccuracyBonus":0.07,"hardAccuracyPenalty":0.09,"minResponseTimeMs":4200,"maxResponseTimeMs":8600,"skipProbability":0.04,"stallProbability":0.06,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_expert_4','practice_expert_4','Expert Practice Opponent 4',1395,'Expert','{"baseAccuracy":0.8,"easyAccuracyBonus":0.07,"hardAccuracyPenalty":0.09,"minResponseTimeMs":4200,"maxResponseTimeMs":8600,"skipProbability":0.04,"stallProbability":0.06,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_expert_5','practice_expert_5','Expert Practice Opponent 5',1437,'Expert','{"baseAccuracy":0.8,"easyAccuracyBonus":0.07,"hardAccuracyPenalty":0.09,"minResponseTimeMs":4200,"maxResponseTimeMs":8600,"skipProbability":0.04,"stallProbability":0.06,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_expert_6','practice_expert_6','Expert Practice Opponent 6',1478,'Expert','{"baseAccuracy":0.8,"easyAccuracyBonus":0.07,"hardAccuracyPenalty":0.09,"minResponseTimeMs":4200,"maxResponseTimeMs":8600,"skipProbability":0.04,"stallProbability":0.06,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_professional_1','practice_professional_1','Professional Practice Opponent 1',1525,'Professional','{"baseAccuracy":0.85,"easyAccuracyBonus":0.06,"hardAccuracyPenalty":0.08,"minResponseTimeMs":3600,"maxResponseTimeMs":7400,"skipProbability":0.03,"stallProbability":0.04,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_professional_2','practice_professional_2','Professional Practice Opponent 2',1575,'Professional','{"baseAccuracy":0.85,"easyAccuracyBonus":0.06,"hardAccuracyPenalty":0.08,"minResponseTimeMs":3600,"maxResponseTimeMs":7400,"skipProbability":0.03,"stallProbability":0.04,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_professional_3','practice_professional_3','Professional Practice Opponent 3',1625,'Professional','{"baseAccuracy":0.85,"easyAccuracyBonus":0.06,"hardAccuracyPenalty":0.08,"minResponseTimeMs":3600,"maxResponseTimeMs":7400,"skipProbability":0.03,"stallProbability":0.04,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_professional_4','practice_professional_4','Professional Practice Opponent 4',1674,'Professional','{"baseAccuracy":0.85,"easyAccuracyBonus":0.06,"hardAccuracyPenalty":0.08,"minResponseTimeMs":3600,"maxResponseTimeMs":7400,"skipProbability":0.03,"stallProbability":0.04,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_professional_5','practice_professional_5','Professional Practice Opponent 5',1724,'Professional','{"baseAccuracy":0.85,"easyAccuracyBonus":0.06,"hardAccuracyPenalty":0.08,"minResponseTimeMs":3600,"maxResponseTimeMs":7400,"skipProbability":0.03,"stallProbability":0.04,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_professional_6','practice_professional_6','Professional Practice Opponent 6',1774,'Professional','{"baseAccuracy":0.85,"easyAccuracyBonus":0.06,"hardAccuracyPenalty":0.08,"minResponseTimeMs":3600,"maxResponseTimeMs":7400,"skipProbability":0.03,"stallProbability":0.04,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_master_1','practice_master_1','Master Practice Opponent 1',1825,'Master','{"baseAccuracy":0.89,"easyAccuracyBonus":0.05,"hardAccuracyPenalty":0.06,"minResponseTimeMs":3000,"maxResponseTimeMs":6400,"skipProbability":0.02,"stallProbability":0.03,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_master_2','practice_master_2','Master Practice Opponent 2',1875,'Master','{"baseAccuracy":0.89,"easyAccuracyBonus":0.05,"hardAccuracyPenalty":0.06,"minResponseTimeMs":3000,"maxResponseTimeMs":6400,"skipProbability":0.02,"stallProbability":0.03,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_master_3','practice_master_3','Master Practice Opponent 3',1925,'Master','{"baseAccuracy":0.89,"easyAccuracyBonus":0.05,"hardAccuracyPenalty":0.06,"minResponseTimeMs":3000,"maxResponseTimeMs":6400,"skipProbability":0.02,"stallProbability":0.03,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_master_4','practice_master_4','Master Practice Opponent 4',1974,'Master','{"baseAccuracy":0.89,"easyAccuracyBonus":0.05,"hardAccuracyPenalty":0.06,"minResponseTimeMs":3000,"maxResponseTimeMs":6400,"skipProbability":0.02,"stallProbability":0.03,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_master_5','practice_master_5','Master Practice Opponent 5',2024,'Master','{"baseAccuracy":0.89,"easyAccuracyBonus":0.05,"hardAccuracyPenalty":0.06,"minResponseTimeMs":3000,"maxResponseTimeMs":6400,"skipProbability":0.02,"stallProbability":0.03,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_master_6','practice_master_6','Master Practice Opponent 6',2074,'Master','{"baseAccuracy":0.89,"easyAccuracyBonus":0.05,"hardAccuracyPenalty":0.06,"minResponseTimeMs":3000,"maxResponseTimeMs":6400,"skipProbability":0.02,"stallProbability":0.03,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_elite_1','practice_elite_1','Elite Practice Opponent 1',2129,'Elite','{"baseAccuracy":0.93,"easyAccuracyBonus":0.04,"hardAccuracyPenalty":0.05,"minResponseTimeMs":2500,"maxResponseTimeMs":5400,"skipProbability":0.015,"stallProbability":0.02,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_elite_2','practice_elite_2','Elite Practice Opponent 2',2188,'Elite','{"baseAccuracy":0.93,"easyAccuracyBonus":0.04,"hardAccuracyPenalty":0.05,"minResponseTimeMs":2500,"maxResponseTimeMs":5400,"skipProbability":0.015,"stallProbability":0.02,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_elite_3','practice_elite_3','Elite Practice Opponent 3',2246,'Elite','{"baseAccuracy":0.93,"easyAccuracyBonus":0.04,"hardAccuracyPenalty":0.05,"minResponseTimeMs":2500,"maxResponseTimeMs":5400,"skipProbability":0.015,"stallProbability":0.02,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_elite_4','practice_elite_4','Elite Practice Opponent 4',2304,'Elite','{"baseAccuracy":0.93,"easyAccuracyBonus":0.04,"hardAccuracyPenalty":0.05,"minResponseTimeMs":2500,"maxResponseTimeMs":5400,"skipProbability":0.015,"stallProbability":0.02,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_elite_5','practice_elite_5','Elite Practice Opponent 5',2363,'Elite','{"baseAccuracy":0.93,"easyAccuracyBonus":0.04,"hardAccuracyPenalty":0.05,"minResponseTimeMs":2500,"maxResponseTimeMs":5400,"skipProbability":0.015,"stallProbability":0.02,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_elite_6','practice_elite_6','Elite Practice Opponent 6',2421,'Elite','{"baseAccuracy":0.93,"easyAccuracyBonus":0.04,"hardAccuracyPenalty":0.05,"minResponseTimeMs":2500,"maxResponseTimeMs":5400,"skipProbability":0.015,"stallProbability":0.02,"historyAdaptationWeight":0.04}'::jsonb,true)
ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION public._advance_virtual_knockout_answers(p_match_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql SECURITY DEFINER
SET search_path=public,pg_catalog
AS $$
DECLARE
  v_match public.league_matches%ROWTYPE;
  v_profile JSONB;
  v_bot_key TEXT;
  v_due INTEGER:=0;
  v_idx INTEGER;
  v_qid TEXT;
  v_correct TEXT;
  v_difficulty TEXT;
  v_elapsed INTEGER:=0;
  v_duration INTEGER;
  v_min INTEGER;
  v_max INTEGER;
  v_accuracy NUMERIC;
  v_skip NUMERIC;
  v_stall NUMERIC;
  v_base_accuracy NUMERIC;
  v_easy_bonus NUMERIC;
  v_hard_penalty NUMERIC;
  v_seed TEXT;
  v_a INTEGER;
  v_b INTEGER;
  v_c INTEGER;
  v_d INTEGER;
  v_e INTEGER;
  v_choice TEXT;
  v_is_correct BOOLEAN;
  v_points INTEGER;
  v_bonus INTEGER;
  v_count INTEGER:=0;
BEGIN
  SELECT * INTO v_match FROM public.league_matches WHERE id=p_match_id FOR UPDATE;
  IF NOT FOUND OR v_match.status<>'in_progress' OR NOT v_match.is_virtual_opponent THEN
    RETURN 0;
  END IF;
  IF clock_timestamp()<v_match.started_at THEN RETURN 0; END IF;
  SELECT vo.skill_profile INTO v_profile FROM public.virtual_opponents vo
  WHERE vo.id=v_match.virtual_opponent_id AND vo.is_active=true;
  IF v_profile IS NULL THEN
    RAISE EXCEPTION 'No active server skill profile for this virtual opponent';
  END IF;
  v_min:=GREATEST(1800,COALESCE((v_profile->>'minResponseTimeMs')::INTEGER,8500));
  v_max:=GREATEST(v_min+800,COALESCE((v_profile->>'maxResponseTimeMs')::INTEGER,16200));
  v_base_accuracy:=COALESCE((v_profile->>'baseAccuracy')::NUMERIC,0.52);
  v_easy_bonus:=COALESCE((v_profile->>'easyAccuracyBonus')::NUMERIC,0.1);
  v_hard_penalty:=COALESCE((v_profile->>'hardAccuracyPenalty')::NUMERIC,0.14);
  v_skip:=COALESCE((v_profile->>'skipProbability')::NUMERIC,0.14);
  v_stall:=COALESCE((v_profile->>'stallProbability')::NUMERIC,0.16);
  v_bot_key:=v_match.virtual_opponent_id;

  -- Reproduce a cumulative deterministic schedule from the assigned 15
  -- questions. Skips consume time; later questions remain unanswered if the
  -- opponent runs out of time. Re-running never creates duplicate answers.
  FOR v_idx IN 0..(jsonb_array_length(v_match.question_ids)-1) LOOP
    v_qid:=v_match.question_ids->>v_idx;
    SELECT q.correct_option,q.difficulty INTO v_correct,v_difficulty
    FROM public.league_questions q WHERE q.id=v_qid
      AND q.bank_id='knockout_1v1' AND q.status='published';
    IF v_correct IS NULL THEN
      RAISE EXCEPTION 'Virtual match has an unscorable assigned question';
    END IF;
    v_seed:=md5(p_match_id::TEXT||':'||v_bot_key||':'||v_idx::TEXT);
    v_a:=get_byte(decode(substr(v_seed,1,2),'hex'),0);
    v_b:=get_byte(decode(substr(v_seed,3,2),'hex'),0);
    v_c:=get_byte(decode(substr(v_seed,5,2),'hex'),0);
    v_d:=get_byte(decode(substr(v_seed,7,2),'hex'),0);
    v_e:=get_byte(decode(substr(v_seed,9,2),'hex'),0);
    v_duration:=ROUND(
      (v_min+((v_a+v_b)::NUMERIC/510)*(v_max-v_min))
      *CASE WHEN v_difficulty='easy' THEN 0.92
            WHEN v_difficulty='hard' THEN 1.38 ELSE 1.08 END
    )::INTEGER;
    IF v_c::NUMERIC/256 < v_stall *
       CASE WHEN v_difficulty='hard' THEN 1.5
            WHEN v_difficulty='easy' THEN 0.6 ELSE 1 END THEN
      v_duration:=v_duration+2400+v_e*12;
    END IF;
    v_duration:=GREATEST(1800,v_duration);
    IF v_elapsed+v_duration>120000 THEN EXIT; END IF;
    v_elapsed:=v_elapsed+v_duration;
    -- Nothing is recorded until the scheduled answer's server time.
    IF v_match.started_at+(v_elapsed*INTERVAL '1 millisecond') >
       LEAST(clock_timestamp(),v_match.ends_at) THEN EXIT; END IF;

    v_choice:=NULL;
    v_is_correct:=FALSE;
    IF v_d::NUMERIC/256 >= LEAST(0.55,v_skip *
       CASE WHEN v_difficulty='hard' THEN 1.55
            WHEN v_difficulty='easy' THEN 0.65 ELSE 1 END) THEN
      v_accuracy:=LEAST(0.95,GREATEST(0.20,v_base_accuracy +
        CASE WHEN v_difficulty='easy' THEN v_easy_bonus
             WHEN v_difficulty='hard' THEN -v_hard_penalty ELSE 0 END));
      v_is_correct:=get_byte(decode(substr(v_seed,11,2),'hex'),0)::NUMERIC/256<v_accuracy;
      IF v_is_correct THEN
        v_choice:=v_correct;
      ELSE
        v_choice:=substr('ABCD',
          ((strpos('ABCD',v_correct)+get_byte(decode(substr(v_seed,13,2),'hex'),0)%3)%4)+1,1);
      END IF;
    END IF;
    v_bonus:=CASE WHEN v_is_correct AND v_duration<=3000 THEN 15
                  WHEN v_is_correct AND v_duration<=6000 THEN 10 ELSE 0 END;
    v_points:=CASE WHEN v_choice IS NULL THEN 0
                   WHEN v_is_correct THEN 100 ELSE -25 END;
    INSERT INTO public.league_match_answers(
      match_id,participant_id,is_virtual,question_id,question_index,
      selected_option_id,is_correct,response_time_ms,
      base_points,speed_bonus,points_awarded,submitted_at)
    VALUES(p_match_id,v_bot_key,true,v_qid,v_idx,v_choice,v_is_correct,v_duration,
      v_points,v_bonus,v_points+v_bonus,
      v_match.started_at+v_elapsed*INTERVAL '1 millisecond')
    ON CONFLICT(match_id,participant_id,question_id) DO NOTHING;
    v_count:=v_count+1;
  END LOOP;
  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public._advance_virtual_knockout_answers(UUID) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public._advance_virtual_knockout_answers(UUID) TO service_role;

CREATE OR REPLACE FUNCTION public.poll_knockout_matchmaking(
  p_queue_id UUID,
  p_question_ids JSONB DEFAULT '[]'::jsonb,
  p_fallback_bot_id TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_catalog
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_now TIMESTAMPTZ := timezone('utc', now());
  v_countdown_end TIMESTAMPTZ := v_now + interval '3 seconds';
  v_match_end TIMESTAMPTZ := v_countdown_end + interval '2 minutes';
  v_queue public.matchmaking_queue%ROWTYPE;
  v_peer public.matchmaking_queue%ROWTYPE;
  v_match public.league_matches%ROWTYPE;
  v_bot public.virtual_opponents%ROWTYPE;
  v_has_bot BOOLEAN := false;
  v_elapsed NUMERIC := 0;
  v_qids JSONB;
  v_bot_student_id TEXT := 'vo_calibrated';
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('zustudy_knockout_matchmaking_v1'));

  SELECT *
  INTO v_queue
  FROM public.matchmaking_queue
  WHERE id = p_queue_id
    AND user_id = v_uid
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'status', 'expired',
      'match_type', NULL,
      'queue_id', p_queue_id,
      'elapsed_seconds', 0,
      'real_only_window', false,
      'match', NULL
    );
  END IF;

  v_elapsed := GREATEST(0, EXTRACT(EPOCH FROM (v_now - v_queue.created_at)));

  -- Already matched (e.g., paired by a second real player)
  IF v_queue.status = 'matched' AND v_queue.matched_match_id IS NOT NULL THEN
    SELECT * INTO v_match
    FROM public.league_matches
    WHERE id = v_queue.matched_match_id;

    RETURN jsonb_build_object(
      'status', 'matched',
      'match_type', CASE WHEN COALESCE(v_match.is_virtual_opponent, false) THEN 'bot' ELSE 'real' END,
      'queue_id', v_queue.id,
      'match_id', v_queue.matched_match_id,
      'elapsed_seconds', FLOOR(v_elapsed)::INTEGER,
      'real_only_window', (v_elapsed < 15),
      'match', to_jsonb(v_match)
    );
  END IF;

  IF v_queue.status IN ('cancelled', 'expired') THEN
    RETURN jsonb_build_object(
      'status', v_queue.status,
      'match_type', NULL,
      'queue_id', v_queue.id,
      'elapsed_seconds', FLOOR(v_elapsed)::INTEGER,
      'real_only_window', false,
      'match', NULL
    );
  END IF;

  -- Check for a real waiting opponent FIRST in both 0-15s and 15-20s windows
  SELECT mq.*
  INTO v_peer
  FROM public.matchmaking_queue mq
  WHERE mq.status = 'searching'
    AND mq.id <> v_queue.id
    AND mq.user_id <> v_uid
    AND mq.expires_at > v_now
    AND NOT EXISTS (
      SELECT 1
      FROM public.league_matches lm
      WHERE (lm.participant_one_id = mq.user_id OR lm.participant_two_id = mq.user_id)
        AND lm.status = 'in_progress'
        AND lm.ends_at > v_now
    )
  ORDER BY
    CASE WHEN ABS(mq.rating_snapshot - v_queue.rating_snapshot) <= 150 THEN 0 ELSE 1 END ASC,
    ABS(mq.rating_snapshot - v_queue.rating_snapshot) ASC,
    mq.created_at ASC
  LIMIT 1
  FOR UPDATE SKIP LOCKED;

  IF FOUND THEN
    v_qids := public._pick_knockout_question_ids(p_question_ids);

    INSERT INTO public.league_matches (
      participant_one_id,
      participant_one_student_id,
      participant_two_id,
      participant_two_student_id,
      is_virtual_opponent,
      question_ids,
      status,
      lifecycle_state,
      countdown_ends_at,
      started_at,
      ends_at,
      bank_id
    )
    VALUES (
      v_queue.user_id,
      v_queue.student_id,
      v_peer.user_id,
      v_peer.student_id,
      false,
      v_qids,
      'in_progress',
      'countdown',
      v_countdown_end,
      v_countdown_end,
      v_match_end,
      'knockout_1v1'
    )
    RETURNING * INTO v_match;

    UPDATE public.matchmaking_queue
    SET status = 'matched',
        matched_match_id = v_match.id
    WHERE id IN (v_queue.id, v_peer.id);

    RETURN jsonb_build_object(
      'status', 'matched',
      'match_type', 'real',
      'queue_id', v_queue.id,
      'match_id', v_match.id,
      'elapsed_seconds', FLOOR(v_elapsed)::INTEGER,
      'real_only_window', (v_elapsed < 15),
      'match', to_jsonb(v_match)
    );
  END IF;

  -- STRICT 0-15s SERVER GUARD: NEVER assign a bot before 15 full seconds elapsed!
  IF v_elapsed < 15 THEN
    RETURN jsonb_build_object(
      'status', 'searching',
      'match_type', NULL,
      'queue_id', v_queue.id,
      'elapsed_seconds', FLOOR(v_elapsed)::INTEGER,
      'real_only_window', true,
      'match', NULL
    );
  END IF;

  -- 15s+ window: select calibrated virtual opponent validated against public.virtual_opponents
  -- The client can no longer pick a weaker/stronger bot via a supplied ID.
  -- Only an active server bot from the authenticated player's rating tier
  -- is eligible. Seeded tier profiles have 6 distinct rating bands each.
  SELECT * INTO v_bot FROM public.virtual_opponents
  WHERE is_active = true AND tier = v_queue.tier_snapshot
  ORDER BY ABS(rating-v_queue.rating_snapshot) ASC,
           md5(v_queue.id::TEXT || id) ASC
  LIMIT 1;
  v_has_bot := FOUND;
  IF NOT v_has_bot THEN
    RAISE EXCEPTION 'No active virtual opponents for League tier %',v_queue.tier_snapshot;
  END IF;
  v_bot_student_id := v_bot.student_id;

  v_qids := public._pick_knockout_question_ids(p_question_ids);

  -- Never fabricate a nonexistent virtual_opponent_id FK; pass NULL when no virtual_opponents row exists
  INSERT INTO public.league_matches (
    participant_one_id,
    participant_one_student_id,
    participant_two_id,
    virtual_opponent_id,
    participant_two_student_id,
    is_virtual_opponent,
    question_ids,
    status,
    lifecycle_state,
    countdown_ends_at,
    started_at,
    ends_at,
    bank_id
  )
  VALUES (
    v_queue.user_id,
    v_queue.student_id,
    NULL,
    v_bot.id,
    v_bot_student_id,
    true,
    v_qids,
    'in_progress',
    'countdown',
    v_countdown_end,
    v_countdown_end,
    v_match_end,
    'knockout_1v1'
  )
  RETURNING * INTO v_match;

  UPDATE public.matchmaking_queue
  SET status = 'matched',
      matched_match_id = v_match.id
  WHERE id = v_queue.id;

  RETURN jsonb_build_object(
    'status', 'matched',
    'match_type', 'bot',
    'queue_id', v_queue.id,
    'match_id', v_match.id,
    'elapsed_seconds', FLOOR(v_elapsed)::INTEGER,
    'real_only_window', false,
    'bot_profile', CASE WHEN v_has_bot THEN to_jsonb(v_bot) ELSE NULL END,
    'match', to_jsonb(v_match)
  );
END;
$$;


REVOKE ALL ON FUNCTION public.poll_knockout_matchmaking(UUID,JSONB,TEXT) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.poll_knockout_matchmaking(UUID,JSONB,TEXT) TO authenticated,service_role;

CREATE OR REPLACE FUNCTION public.get_knockout_live_state(p_match_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_catalog
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_m public.league_matches%ROWTYPE;
  v_p1 JSONB;
  v_p2 JSONB;
  v_p1_rating INTEGER;
  v_p2_rating INTEGER;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501'; END IF;
  SELECT * INTO v_m FROM public.league_matches WHERE id=p_match_id;
  IF NOT FOUND OR (v_uid IS DISTINCT FROM v_m.participant_one_id AND v_uid IS DISTINCT FROM v_m.participant_two_id) THEN
    RAISE EXCEPTION 'Not a match participant' USING ERRCODE = '42501';
  END IF;
  IF v_m.status = 'in_progress' AND v_m.is_virtual_opponent THEN
    PERFORM public._advance_virtual_knockout_answers(p_match_id);
  END IF;
  IF v_m.status = 'in_progress' AND timezone('utc',now()) >= v_m.ends_at THEN
    PERFORM public.finish_knockout_match_server(p_match_id,false);
    SELECT * INTO v_m FROM public.league_matches WHERE id=p_match_id;
  END IF;
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id',a.id,'question_id',a.question_id,'question_index',a.question_index,
    'selected_option_id',CASE WHEN v_uid = v_m.participant_one_id THEN a.selected_option_id ELSE NULL END,
    'did_answer',a.selected_option_id IS NOT NULL,'is_virtual',a.is_virtual,
    'is_correct',a.is_correct,'response_time_ms',a.response_time_ms,
    'base_points',a.base_points,'speed_bonus',a.speed_bonus,'points_awarded',a.points_awarded,
    'submitted_at',a.submitted_at) ORDER BY a.question_index),'[]'::jsonb)
    INTO v_p1 FROM public.league_match_answers a WHERE a.match_id=p_match_id AND a.participant_id=v_m.participant_one_id::TEXT;
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id',a.id,'question_id',a.question_id,'question_index',a.question_index,
    'selected_option_id',CASE WHEN v_uid = v_m.participant_two_id THEN a.selected_option_id ELSE NULL END,
    'did_answer',a.selected_option_id IS NOT NULL,'is_virtual',a.is_virtual,
    'is_correct',a.is_correct,'response_time_ms',a.response_time_ms,
    'base_points',a.base_points,'speed_bonus',a.speed_bonus,'points_awarded',a.points_awarded,
    'submitted_at',a.submitted_at) ORDER BY a.question_index),'[]'::jsonb)
    INTO v_p2 FROM public.league_match_answers a WHERE a.match_id=p_match_id AND a.participant_id=CASE WHEN v_m.is_virtual_opponent
      THEN COALESCE(v_m.virtual_opponent_id,'virtual_'||v_m.id::TEXT)
      ELSE v_m.participant_two_id::TEXT END;
  SELECT rating INTO v_p1_rating FROM public.league_profiles WHERE user_id=v_m.participant_one_id;
  IF v_m.is_virtual_opponent THEN
    SELECT rating INTO v_p2_rating FROM public.virtual_opponents
      WHERE id=v_m.virtual_opponent_id;
    v_p2_rating:=COALESCE(v_p2_rating,400);
  ELSE
    SELECT rating INTO v_p2_rating FROM public.league_profiles WHERE user_id=v_m.participant_two_id;
  END IF;
  RETURN jsonb_build_object('match',to_jsonb(v_m),'participant_one_answers',v_p1,
    'participant_two_answers',v_p2,'participant_one_rating',v_p1_rating,
    'participant_two_rating',v_p2_rating);
END;
$$;


REVOKE ALL ON FUNCTION public.get_knockout_live_state(UUID) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.get_knockout_live_state(UUID) TO authenticated,service_role;
COMMIT;
