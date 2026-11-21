-- Align actual server-assigned bots with ten-tiers user calibration and honest result counts.
BEGIN;

INSERT INTO public.virtual_opponents(id,student_id,display_identity,rating,tier,skill_profile,is_active)
VALUES
  ('vopp_beginner_1','aaravpatel21','Aarav Patel 21',17,'Beginner','{"baseAccuracy":0.36,"easyAccuracyBonus":0.08,"hardAccuracyPenalty":0.14,"minResponseTimeMs":11500,"maxResponseTimeMs":21500,"skipProbability":0.22,"stallProbability":0.25,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_beginner_2','atharvmukherjee90','Atharv Mukherjee 90',50,'Beginner','{"baseAccuracy":0.36,"easyAccuracyBonus":0.08,"hardAccuracyPenalty":0.14,"minResponseTimeMs":11500,"maxResponseTimeMs":21500,"skipProbability":0.22,"stallProbability":0.25,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_beginner_3','pranavchoudhary85','Pranav Choudhary 85',83,'Beginner','{"baseAccuracy":0.36,"easyAccuracyBonus":0.08,"hardAccuracyPenalty":0.14,"minResponseTimeMs":11500,"maxResponseTimeMs":21500,"skipProbability":0.22,"stallProbability":0.25,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_beginner_4','irakumar53','Ira Kumar 53',117,'Beginner','{"baseAccuracy":0.36,"easyAccuracyBonus":0.08,"hardAccuracyPenalty":0.14,"minResponseTimeMs":11500,"maxResponseTimeMs":21500,"skipProbability":0.22,"stallProbability":0.25,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_beginner_5','meeradas22','Meera Das 22',150,'Beginner','{"baseAccuracy":0.36,"easyAccuracyBonus":0.08,"hardAccuracyPenalty":0.14,"minResponseTimeMs":11500,"maxResponseTimeMs":21500,"skipProbability":0.22,"stallProbability":0.25,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_beginner_6','saithakur87','Sai Thakur 87',183,'Beginner','{"baseAccuracy":0.36,"easyAccuracyBonus":0.08,"hardAccuracyPenalty":0.14,"minResponseTimeMs":11500,"maxResponseTimeMs":21500,"skipProbability":0.22,"stallProbability":0.25,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_novice_1','ayaankulkarni50','Ayaan Kulkarni 50',218,'Novice','{"baseAccuracy":0.44,"easyAccuracyBonus":0.09,"hardAccuracyPenalty":0.14,"minResponseTimeMs":9800,"maxResponseTimeMs":18500,"skipProbability":0.17,"stallProbability":0.2,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_novice_2','veerbansal98','Veer Bansal 98',251,'Novice','{"baseAccuracy":0.44,"easyAccuracyBonus":0.09,"hardAccuracyPenalty":0.14,"minResponseTimeMs":9800,"maxResponseTimeMs":18500,"skipProbability":0.17,"stallProbability":0.2,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_novice_3','kiaragupta76','Kiara Gupta 76',284,'Novice','{"baseAccuracy":0.44,"easyAccuracyBonus":0.09,"hardAccuracyPenalty":0.14,"minResponseTimeMs":9800,"maxResponseTimeMs":18500,"skipProbability":0.17,"stallProbability":0.2,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_novice_4','nehadeshmukh11','Neha Deshmukh 11',317,'Novice','{"baseAccuracy":0.44,"easyAccuracyBonus":0.09,"hardAccuracyPenalty":0.14,"minResponseTimeMs":9800,"maxResponseTimeMs":18500,"skipProbability":0.17,"stallProbability":0.2,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_novice_5','vivaangarg49','Vivaan Garg 49',350,'Novice','{"baseAccuracy":0.44,"easyAccuracyBonus":0.09,"hardAccuracyPenalty":0.14,"minResponseTimeMs":9800,"maxResponseTimeMs":18500,"skipProbability":0.17,"stallProbability":0.2,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_novice_6','dhruvmehta26','Dhruv Mehta 26',383,'Novice','{"baseAccuracy":0.44,"easyAccuracyBonus":0.09,"hardAccuracyPenalty":0.14,"minResponseTimeMs":9800,"maxResponseTimeMs":18500,"skipProbability":0.17,"stallProbability":0.2,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_learner_1','ritviksethi70','Ritvik Sethi 70',417,'Learner','{"baseAccuracy":0.52,"easyAccuracyBonus":0.1,"hardAccuracyPenalty":0.14,"minResponseTimeMs":8500,"maxResponseTimeMs":16200,"skipProbability":0.14,"stallProbability":0.16,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_learner_2','ananyagoswami17','Ananya Goswami 17',450,'Learner','{"baseAccuracy":0.52,"easyAccuracyBonus":0.1,"hardAccuracyPenalty":0.14,"minResponseTimeMs":8500,"maxResponseTimeMs":16200,"skipProbability":0.14,"stallProbability":0.16,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_learner_3','avnireddy45','Avni Reddy 45',483,'Learner','{"baseAccuracy":0.52,"easyAccuracyBonus":0.1,"hardAccuracyPenalty":0.14,"minResponseTimeMs":8500,"maxResponseTimeMs":16200,"skipProbability":0.14,"stallProbability":0.16,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_learner_4','abhisheksaxena35','Abhishek Saxena 35',516,'Learner','{"baseAccuracy":0.52,"easyAccuracyBonus":0.1,"hardAccuracyPenalty":0.14,"minResponseTimeMs":8500,"maxResponseTimeMs":16200,"skipProbability":0.14,"stallProbability":0.16,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_learner_5','krishnarawat56','Krishna Rawat 56',549,'Learner','{"baseAccuracy":0.52,"easyAccuracyBonus":0.1,"hardAccuracyPenalty":0.14,"minResponseTimeMs":8500,"maxResponseTimeMs":16200,"skipProbability":0.14,"stallProbability":0.16,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_learner_6','harshitiyer71','Harshit Iyer 71',582,'Learner','{"baseAccuracy":0.52,"easyAccuracyBonus":0.1,"hardAccuracyPenalty":0.14,"minResponseTimeMs":8500,"maxResponseTimeMs":16200,"skipProbability":0.14,"stallProbability":0.16,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_intermediate_1','kartiktripathi74','Kartik Tripathi 74',617,'Intermediate','{"baseAccuracy":0.6,"easyAccuracyBonus":0.1,"hardAccuracyPenalty":0.13,"minResponseTimeMs":7200,"maxResponseTimeMs":13800,"skipProbability":0.1,"stallProbability":0.12,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_intermediate_2','riyachauhan63','Riya Chauhan 63',650,'Intermediate','{"baseAccuracy":0.6,"easyAccuracyBonus":0.1,"hardAccuracyPenalty":0.13,"minResponseTimeMs":7200,"maxResponseTimeMs":13800,"skipProbability":0.1,"stallProbability":0.12,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_intermediate_3','tanvibhatia35','Tanvi Bhatia 35',683,'Intermediate','{"baseAccuracy":0.6,"easyAccuracyBonus":0.1,"hardAccuracyPenalty":0.13,"minResponseTimeMs":7200,"maxResponseTimeMs":13800,"skipProbability":0.1,"stallProbability":0.12,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_intermediate_4','arjunpathak41','Arjun Pathak 41',716,'Intermediate','{"baseAccuracy":0.6,"easyAccuracyBonus":0.1,"hardAccuracyPenalty":0.13,"minResponseTimeMs":7200,"maxResponseTimeMs":13800,"skipProbability":0.1,"stallProbability":0.12,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_intermediate_5','aarushyadav48','Aarush Yadav 48',749,'Intermediate','{"baseAccuracy":0.6,"easyAccuracyBonus":0.1,"hardAccuracyPenalty":0.13,"minResponseTimeMs":7200,"maxResponseTimeMs":13800,"skipProbability":0.1,"stallProbability":0.12,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_intermediate_6','diyachopra84','Diya Chopra 84',782,'Intermediate','{"baseAccuracy":0.6,"easyAccuracyBonus":0.1,"hardAccuracyPenalty":0.13,"minResponseTimeMs":7200,"maxResponseTimeMs":13800,"skipProbability":0.1,"stallProbability":0.12,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_advanced_1','aadhyajoshi20','Aadhya Joshi 20',817,'Advanced','{"baseAccuracy":0.67,"easyAccuracyBonus":0.09,"hardAccuracyPenalty":0.12,"minResponseTimeMs":6000,"maxResponseTimeMs":11800,"skipProbability":0.08,"stallProbability":0.1,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_advanced_2','shreyabose65','Shreya Bose 65',850,'Advanced','{"baseAccuracy":0.67,"easyAccuracyBonus":0.09,"hardAccuracyPenalty":0.12,"minResponseTimeMs":6000,"maxResponseTimeMs":11800,"skipProbability":0.08,"stallProbability":0.1,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_advanced_3','aaravrajput89','Aarav Rajput 89',883,'Advanced','{"baseAccuracy":0.67,"easyAccuracyBonus":0.09,"hardAccuracyPenalty":0.12,"minResponseTimeMs":6000,"maxResponseTimeMs":11800,"skipProbability":0.08,"stallProbability":0.1,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_advanced_4','atharvmishra48','Atharv Mishra 48',916,'Advanced','{"baseAccuracy":0.67,"easyAccuracyBonus":0.09,"hardAccuracyPenalty":0.12,"minResponseTimeMs":6000,"maxResponseTimeMs":11800,"skipProbability":0.08,"stallProbability":0.1,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_advanced_5','pranavkapoor69','Pranav Kapoor 69',949,'Advanced','{"baseAccuracy":0.67,"easyAccuracyBonus":0.09,"hardAccuracyPenalty":0.12,"minResponseTimeMs":6000,"maxResponseTimeMs":11800,"skipProbability":0.08,"stallProbability":0.1,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_advanced_6','irabhardwaj84','Ira Bhardwaj 84',982,'Advanced','{"baseAccuracy":0.67,"easyAccuracyBonus":0.09,"hardAccuracyPenalty":0.12,"minResponseTimeMs":6000,"maxResponseTimeMs":11800,"skipProbability":0.08,"stallProbability":0.1,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_skilled_1','navyachatterjee88','Navya Chatterjee 88',1021,'Skilled','{"baseAccuracy":0.74,"easyAccuracyBonus":0.08,"hardAccuracyPenalty":0.1,"minResponseTimeMs":5000,"maxResponseTimeMs":10000,"skipProbability":0.06,"stallProbability":0.08,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_skilled_2','siddharthmittal59','Siddharth Mittal 59',1062,'Skilled','{"baseAccuracy":0.74,"easyAccuracyBonus":0.08,"hardAccuracyPenalty":0.1,"minResponseTimeMs":5000,"maxResponseTimeMs":10000,"skipProbability":0.06,"stallProbability":0.08,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_skilled_3','ayaansingh68','Ayaan Singh 68',1104,'Skilled','{"baseAccuracy":0.74,"easyAccuracyBonus":0.08,"hardAccuracyPenalty":0.1,"minResponseTimeMs":5000,"maxResponseTimeMs":10000,"skipProbability":0.06,"stallProbability":0.08,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_skilled_4','veerbanerjee12','Veer Banerjee 12',1145,'Skilled','{"baseAccuracy":0.74,"easyAccuracyBonus":0.08,"hardAccuracyPenalty":0.1,"minResponseTimeMs":5000,"maxResponseTimeMs":10000,"skipProbability":0.06,"stallProbability":0.08,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_skilled_5','kiarajain42','Kiara Jain 42',1187,'Skilled','{"baseAccuracy":0.74,"easyAccuracyBonus":0.08,"hardAccuracyPenalty":0.1,"minResponseTimeMs":5000,"maxResponseTimeMs":10000,"skipProbability":0.06,"stallProbability":0.08,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_skilled_6','nehapatel14','Neha Patel 14',1228,'Skilled','{"baseAccuracy":0.74,"easyAccuracyBonus":0.08,"hardAccuracyPenalty":0.1,"minResponseTimeMs":5000,"maxResponseTimeMs":10000,"skipProbability":0.06,"stallProbability":0.08,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_expert_1','snehasrivastava60','Sneha Srivastava 60',1271,'Expert','{"baseAccuracy":0.8,"easyAccuracyBonus":0.07,"hardAccuracyPenalty":0.09,"minResponseTimeMs":4200,"maxResponseTimeMs":8600,"skipProbability":0.04,"stallProbability":0.06,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_expert_2','vihaansharma44','Vihaan Sharma 44',1312,'Expert','{"baseAccuracy":0.8,"easyAccuracyBonus":0.07,"hardAccuracyPenalty":0.09,"minResponseTimeMs":4200,"maxResponseTimeMs":8600,"skipProbability":0.04,"stallProbability":0.06,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_expert_3','ritvikmenon49','Ritvik Menon 49',1354,'Expert','{"baseAccuracy":0.8,"easyAccuracyBonus":0.07,"hardAccuracyPenalty":0.09,"minResponseTimeMs":4200,"maxResponseTimeMs":8600,"skipProbability":0.04,"stallProbability":0.06,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_expert_4','ananyaagarwal54','Ananya Agarwal 54',1395,'Expert','{"baseAccuracy":0.8,"easyAccuracyBonus":0.07,"hardAccuracyPenalty":0.09,"minResponseTimeMs":4200,"maxResponseTimeMs":8600,"skipProbability":0.04,"stallProbability":0.06,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_expert_5','avniverma87','Avni Verma 87',1437,'Expert','{"baseAccuracy":0.8,"easyAccuracyBonus":0.07,"hardAccuracyPenalty":0.09,"minResponseTimeMs":4200,"maxResponseTimeMs":8600,"skipProbability":0.04,"stallProbability":0.06,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_expert_6','abhishekkulkarni30','Abhishek Kulkarni 30',1478,'Expert','{"baseAccuracy":0.8,"easyAccuracyBonus":0.07,"hardAccuracyPenalty":0.09,"minResponseTimeMs":4200,"maxResponseTimeMs":8600,"skipProbability":0.04,"stallProbability":0.06,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_professional_1','mayankshukla17','Mayank Shukla 17',1525,'Professional','{"baseAccuracy":0.85,"easyAccuracyBonus":0.06,"hardAccuracyPenalty":0.08,"minResponseTimeMs":3600,"maxResponseTimeMs":7400,"skipProbability":0.03,"stallProbability":0.04,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_professional_2','shauryarathore84','Shaurya Rathore 84',1575,'Professional','{"baseAccuracy":0.85,"easyAccuracyBonus":0.06,"hardAccuracyPenalty":0.08,"minResponseTimeMs":3600,"maxResponseTimeMs":7400,"skipProbability":0.03,"stallProbability":0.04,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_professional_3','kartikarora25','Kartik Arora 25',1625,'Professional','{"baseAccuracy":0.85,"easyAccuracyBonus":0.06,"hardAccuracyPenalty":0.08,"minResponseTimeMs":3600,"maxResponseTimeMs":7400,"skipProbability":0.03,"stallProbability":0.04,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_professional_4','riyaupadhyay47','Riya Upadhyay 47',1674,'Professional','{"baseAccuracy":0.85,"easyAccuracyBonus":0.06,"hardAccuracyPenalty":0.08,"minResponseTimeMs":3600,"maxResponseTimeMs":7400,"skipProbability":0.03,"stallProbability":0.04,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_professional_5','tanvinair54','Tanvi Nair 54',1724,'Professional','{"baseAccuracy":0.85,"easyAccuracyBonus":0.06,"hardAccuracyPenalty":0.08,"minResponseTimeMs":3600,"maxResponseTimeMs":7400,"skipProbability":0.03,"stallProbability":0.04,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_professional_6','arjunsethi84','Arjun Sethi 84',1774,'Professional','{"baseAccuracy":0.85,"easyAccuracyBonus":0.06,"hardAccuracyPenalty":0.08,"minResponseTimeMs":3600,"maxResponseTimeMs":7400,"skipProbability":0.03,"stallProbability":0.04,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_master_1','reyanshpandey25','Reyansh Pandey 25',1825,'Master','{"baseAccuracy":0.89,"easyAccuracyBonus":0.05,"hardAccuracyPenalty":0.06,"minResponseTimeMs":3000,"maxResponseTimeMs":6400,"skipProbability":0.02,"stallProbability":0.03,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_master_2','darshmalhotra55','Darsh Malhotra 55',1875,'Master','{"baseAccuracy":0.89,"easyAccuracyBonus":0.05,"hardAccuracyPenalty":0.06,"minResponseTimeMs":3000,"maxResponseTimeMs":6400,"skipProbability":0.02,"stallProbability":0.03,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_master_3','aadhyadwivedi39','Aadhya Dwivedi 39',1925,'Master','{"baseAccuracy":0.89,"easyAccuracyBonus":0.05,"hardAccuracyPenalty":0.06,"minResponseTimeMs":3000,"maxResponseTimeMs":6400,"skipProbability":0.02,"stallProbability":0.03,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_master_4','shreyatiwari57','Shreya Tiwari 57',1974,'Master','{"baseAccuracy":0.89,"easyAccuracyBonus":0.05,"hardAccuracyPenalty":0.06,"minResponseTimeMs":3000,"maxResponseTimeMs":6400,"skipProbability":0.02,"stallProbability":0.03,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_master_5','aaravkhanna44','Aarav Khanna 44',2024,'Master','{"baseAccuracy":0.89,"easyAccuracyBonus":0.05,"hardAccuracyPenalty":0.06,"minResponseTimeMs":3000,"maxResponseTimeMs":6400,"skipProbability":0.02,"stallProbability":0.03,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_master_6','atharvtripathi31','Atharv Tripathi 31',2074,'Master','{"baseAccuracy":0.89,"easyAccuracyBonus":0.05,"hardAccuracyPenalty":0.06,"minResponseTimeMs":3000,"maxResponseTimeMs":6400,"skipProbability":0.02,"stallProbability":0.03,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_elite_1','kabirmukherjee48','Kabir Mukherjee 48',2129,'Elite','{"baseAccuracy":0.93,"easyAccuracyBonus":0.04,"hardAccuracyPenalty":0.05,"minResponseTimeMs":2500,"maxResponseTimeMs":5400,"skipProbability":0.015,"stallProbability":0.02,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_elite_2','rudrachoudhary73','Rudra Choudhary 73',2188,'Elite','{"baseAccuracy":0.93,"easyAccuracyBonus":0.04,"hardAccuracyPenalty":0.05,"minResponseTimeMs":2500,"maxResponseTimeMs":5400,"skipProbability":0.015,"stallProbability":0.02,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_elite_3','navyakumar42','Navya Kumar 42',2246,'Elite','{"baseAccuracy":0.93,"easyAccuracyBonus":0.04,"hardAccuracyPenalty":0.05,"minResponseTimeMs":2500,"maxResponseTimeMs":5400,"skipProbability":0.015,"stallProbability":0.02,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_elite_4','siddharthdas83','Siddharth Das 83',2304,'Elite','{"baseAccuracy":0.93,"easyAccuracyBonus":0.04,"hardAccuracyPenalty":0.05,"minResponseTimeMs":2500,"maxResponseTimeMs":5400,"skipProbability":0.015,"stallProbability":0.02,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_elite_5','ayaanthakur79','Ayaan Thakur 79',2363,'Elite','{"baseAccuracy":0.93,"easyAccuracyBonus":0.04,"hardAccuracyPenalty":0.05,"minResponseTimeMs":2500,"maxResponseTimeMs":5400,"skipProbability":0.015,"stallProbability":0.02,"historyAdaptationWeight":0.04}'::jsonb,true),
  ('vopp_elite_6','veerjoshi40','Veer Joshi 40',2421,'Elite','{"baseAccuracy":0.93,"easyAccuracyBonus":0.04,"hardAccuracyPenalty":0.05,"minResponseTimeMs":2500,"maxResponseTimeMs":5400,"skipProbability":0.015,"stallProbability":0.02,"historyAdaptationWeight":0.04}'::jsonb,true)
ON CONFLICT DO NOTHING;

-- Explicit PL/pgSQL branches avoid SQL statement-splitter ambiguity in
-- nested inline CASE expressions while keeping scoring authoritative.
CREATE OR REPLACE FUNCTION public._advance_virtual_knockout_answers(p_match_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_catalog
AS $virtual_scoring$
DECLARE
  v_match public.league_matches%ROWTYPE;
  v_profile JSONB;
  v_bot_key TEXT;
  v_idx INTEGER;
  v_qid TEXT;
  v_correct TEXT;
  v_difficulty TEXT;
  v_elapsed INTEGER := 0;
  v_duration INTEGER;
  v_min INTEGER;
  v_max INTEGER;
  v_accuracy NUMERIC;
  v_skip NUMERIC;
  v_stall NUMERIC;
  v_multiplier NUMERIC;
  v_skip_multiplier NUMERIC;
  v_stall_multiplier NUMERIC;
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
  v_count INTEGER := 0;
BEGIN
  SELECT * INTO v_match
  FROM public.league_matches
  WHERE id = p_match_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN 0;
  END IF;
  IF v_match.status <> 'in_progress' OR NOT v_match.is_virtual_opponent THEN
    RETURN 0;
  END IF;
  IF clock_timestamp() < v_match.started_at THEN
    RETURN 0;
  END IF;

  SELECT vo.skill_profile INTO v_profile
  FROM public.virtual_opponents AS vo
  WHERE vo.id = v_match.virtual_opponent_id;
  IF v_profile IS NULL THEN
    RAISE EXCEPTION 'Virtual opponent is missing a server skill profile';
  END IF;

  v_min := GREATEST(1800, COALESCE((v_profile->>'minResponseTimeMs')::INTEGER, 8500));
  v_max := GREATEST(v_min + 800, COALESCE((v_profile->>'maxResponseTimeMs')::INTEGER, 16200));
  v_base_accuracy := COALESCE((v_profile->>'baseAccuracy')::NUMERIC, 0.52);
  v_easy_bonus := COALESCE((v_profile->>'easyAccuracyBonus')::NUMERIC, 0.1);
  v_hard_penalty := COALESCE((v_profile->>'hardAccuracyPenalty')::NUMERIC, 0.14);
  v_skip := COALESCE((v_profile->>'skipProbability')::NUMERIC, 0.14);
  v_stall := COALESCE((v_profile->>'stallProbability')::NUMERIC, 0.16);
  v_bot_key := v_match.virtual_opponent_id;

  FOR v_idx IN 0..(jsonb_array_length(v_match.question_ids) - 1) LOOP
    v_qid := v_match.question_ids->>v_idx;

    SELECT q.correct_option, q.difficulty
      INTO v_correct, v_difficulty
    FROM public.league_questions AS q
    WHERE q.id = v_qid
      AND q.bank_id = 'knockout_1v1'
      AND q.status = 'published';
    IF v_correct IS NULL THEN
      RAISE EXCEPTION 'Virtual match references an unscorable question';
    END IF;

    v_seed := md5(p_match_id::TEXT || ':' || v_bot_key || ':' || v_idx::TEXT);
    v_a := get_byte(decode(substr(v_seed, 1, 2), 'hex'), 0);
    v_b := get_byte(decode(substr(v_seed, 3, 2), 'hex'), 0);
    v_c := get_byte(decode(substr(v_seed, 5, 2), 'hex'), 0);
    v_d := get_byte(decode(substr(v_seed, 7, 2), 'hex'), 0);
    v_e := get_byte(decode(substr(v_seed, 9, 2), 'hex'), 0);

    v_multiplier := 1.08;
    v_stall_multiplier := 1;
    v_skip_multiplier := 1;
    IF v_difficulty = 'easy' THEN
      v_multiplier := 0.92;
      v_stall_multiplier := 0.6;
      v_skip_multiplier := 0.65;
    ELSIF v_difficulty = 'hard' THEN
      v_multiplier := 1.38;
      v_stall_multiplier := 1.5;
      v_skip_multiplier := 1.55;
    END IF;

    v_duration := ROUND(
      (v_min + ((v_a + v_b)::NUMERIC / 510) * (v_max - v_min)) * v_multiplier
    )::INTEGER;
    IF (v_c::NUMERIC / 256) < (v_stall * v_stall_multiplier) THEN
      v_duration := v_duration + 2400 + v_e * 12;
    END IF;
    v_duration := GREATEST(1800, v_duration);

    IF v_elapsed + v_duration > 120000 THEN
      EXIT;
    END IF;
    v_elapsed := v_elapsed + v_duration;
    IF v_match.started_at + v_elapsed * INTERVAL '1 millisecond'
       > LEAST(clock_timestamp(), v_match.ends_at) THEN
      EXIT;
    END IF;

    v_choice := NULL;
    v_is_correct := FALSE;
    IF (v_d::NUMERIC / 256) >= LEAST(0.55, v_skip * v_skip_multiplier) THEN
      v_accuracy := v_base_accuracy;
      IF v_difficulty = 'easy' THEN
        v_accuracy := v_accuracy + v_easy_bonus;
      ELSIF v_difficulty = 'hard' THEN
        v_accuracy := v_accuracy - v_hard_penalty;
      END IF;
      v_accuracy := LEAST(0.95, GREATEST(0.20, v_accuracy));
      v_is_correct :=
        (get_byte(decode(substr(v_seed, 11, 2), 'hex'), 0)::NUMERIC / 256)
          < v_accuracy;
      IF v_is_correct THEN
        v_choice := v_correct;
      ELSE
        v_choice := substr(
          'ABCD',
          ((strpos('ABCD', v_correct) +
             get_byte(decode(substr(v_seed, 13, 2), 'hex'), 0) % 3) % 4) + 1,
          1
        );
      END IF;
    END IF;

    v_bonus := 0;
    v_points := 0;
    IF v_choice IS NOT NULL THEN
      IF v_is_correct THEN
        v_points := 100;
        IF v_duration <= 3000 THEN
          v_bonus := 15;
        ELSIF v_duration <= 6000 THEN
          v_bonus := 10;
        END IF;
      ELSE
        v_points := -25;
      END IF;
    END IF;

    INSERT INTO public.league_match_answers(
      match_id, participant_id, is_virtual, question_id, question_index,
      selected_option_id, is_correct, response_time_ms,
      base_points, speed_bonus, points_awarded, submitted_at
    ) VALUES (
      p_match_id, v_bot_key, TRUE, v_qid, v_idx,
      v_choice, v_is_correct, v_duration,
      v_points, v_bonus, v_points + v_bonus,
      v_match.started_at + v_elapsed * INTERVAL '1 millisecond'
    )
    ON CONFLICT (match_id, participant_id, question_id) DO NOTHING;

    v_count := v_count + 1;
  END LOOP;

  RETURN v_count;
END;
$virtual_scoring$;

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
