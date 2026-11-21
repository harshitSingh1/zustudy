-- Bring server identities in line with the 100 x 100 Indian name pools.
-- Preserve every bot's stable ID, League tier, rating, skill profile, activation,
-- and match history; only prospective student IDs and display identities change.
-- The previous 00020 migration must have populated 60 bots before this upgrade.
BEGIN;
SELECT pg_advisory_xact_lock(hashtext('zustudy_league_student_ids_v1'));
DO $$
DECLARE
  v_rec RECORD;
  v_candidate TEXT;
  v_suffix INTEGER;
  v_attempt INTEGER;
  v_rows INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_rows FROM public.virtual_opponents
    WHERE id LIKE 'vopp_%';
  IF v_rows < 60 THEN
    RAISE EXCEPTION 'Expected the 60 calibrated virtual opponents from migration 00020; found %',v_rows;
  END IF;

  FOR v_rec IN
    SELECT * FROM (VALUES
      ('vopp_beginner_1','Aarav','Patel',927),
      ('vopp_beginner_2','Atharv','Mukherjee',247),
      ('vopp_beginner_3','Pranav','Choudhary',190),
      ('vopp_beginner_4','Ira','Chawla',160),
      ('vopp_beginner_5','Meera','Singhal',710),
      ('vopp_beginner_6','Manav','Krishnan',989),
      ('vopp_novice_1','Ayaan','Kulkarni',729),
      ('vopp_novice_2','Veer','Bansal',781),
      ('vopp_novice_3','Kiara','Grover',826),
      ('vopp_novice_4','Neha','Chaudhary',561),
      ('vopp_novice_5','Ravi','Dave',667),
      ('vopp_novice_6','Lakshya','Mehta',170),
      ('vopp_learner_1','Ritvik','Sethi',547),
      ('vopp_learner_2','Ananya','Goswami',737),
      ('vopp_learner_3','Avni','Toor',317),
      ('vopp_learner_4','Abhishek','Trivedi',438),
      ('vopp_learner_5','Omkar','Patil',285),
      ('vopp_learner_6','Raj','Iyer',138),
      ('vopp_intermediate_1','Kartik','Tripathi',486),
      ('vopp_intermediate_2','Riya','Narang',569),
      ('vopp_intermediate_3','Tanvi','Sinha',635),
      ('vopp_intermediate_4','Anshuman','Shetty',818),
      ('vopp_intermediate_5','Harsh','Yadav',649),
      ('vopp_intermediate_6','Ritesh','Chopra',316),
      ('vopp_advanced_1','Aadhya','Puri',171),
      ('vopp_advanced_2','Shreya','Goel',456),
      ('vopp_advanced_3','Nishant','Subramanian',767),
      ('vopp_advanced_4','Samarth','Mishra',373),
      ('vopp_advanced_5','Aman','Kapoor',985),
      ('vopp_advanced_6','Shivani','Bhardwaj',692),
      ('vopp_skilled_1','Navya','Kashyap',418),
      ('vopp_skilled_2','Siddharth','Thakkar',529),
      ('vopp_skilled_3','Shivam','Singh',999),
      ('vopp_skilled_4','Sahil','Banerjee',132),
      ('vopp_skilled_5','Ishita','Jain',970),
      ('vopp_skilled_6','Radhika','Ahluwalia',755),
      ('vopp_expert_1','Sneha','Modi',277),
      ('vopp_expert_2','Ansh','Sharma',757),
      ('vopp_expert_3','Arnav','Menon',355),
      ('vopp_expert_4','Aniket','Agarwal',502),
      ('vopp_expert_5','Kriti','Sood',438),
      ('vopp_expert_6','Khushi','Malik',237),
      ('vopp_professional_1','Mayank','Bhat',240),
      ('vopp_professional_2','Parth','Rathore',786),
      ('vopp_professional_3','Kunal','Arora',712),
      ('vopp_professional_4','Simran','Upadhyay',594),
      ('vopp_professional_5','Divya','Brar',687),
      ('vopp_professional_6','Arjun','Desai',709),
      ('vopp_master_1','Ayush','Pandey',729),
      ('vopp_master_2','Mohit','Malhotra',386),
      ('vopp_master_3','Anushka','Dwivedi',647),
      ('vopp_master_4','Priya','Tandon',891),
      ('vopp_master_5','Aarav','Prasad',401),
      ('vopp_master_6','Atharv','Hegde',483),
      ('vopp_elite_1','Advik','Mukherjee',420),
      ('vopp_elite_2','Sachin','Choudhary',689),
      ('vopp_elite_3','Palak','Chawla',641),
      ('vopp_elite_4','Vaishnavi','Singhal',398),
      ('vopp_elite_5','Ayaan','Krishnan',241),
      ('vopp_elite_6','Veer','Joshi',164)
    ) AS seeds(bot_id,first_name,last_name,initial_suffix)
  LOOP
    IF NOT EXISTS (SELECT 1 FROM public.virtual_opponents WHERE id=v_rec.bot_id) THEN
      RAISE EXCEPTION 'Missing calibrated bot %',v_rec.bot_id;
    END IF;

    v_suffix:=v_rec.initial_suffix;
    FOR v_attempt IN 0..8999 LOOP
      v_candidate:=lower(v_rec.first_name||v_rec.last_name||v_suffix::TEXT);
      EXIT WHEN NOT EXISTS (
        SELECT 1 FROM public.league_profiles lp
        WHERE lower(lp.student_id)=v_candidate
      ) AND NOT EXISTS (
        SELECT 1 FROM public.virtual_opponents vo
        WHERE lower(vo.student_id)=v_candidate AND vo.id<>v_rec.bot_id
      );
      -- Retry from the 3-4 digit suffix range, never adopt a student's ID.
      v_suffix:=100+((v_rec.initial_suffix+v_attempt*37+19)%9900);
    END LOOP;
    IF EXISTS (SELECT 1 FROM public.league_profiles WHERE lower(student_id)=v_candidate)
      OR EXISTS (SELECT 1 FROM public.virtual_opponents
                 WHERE lower(student_id)=v_candidate AND id<>v_rec.bot_id) THEN
      RAISE EXCEPTION 'Unable to create unique virtual opponent Student ID for %',v_rec.bot_id;
    END IF;
    UPDATE public.virtual_opponents
       SET student_id=v_candidate,
           display_identity=v_rec.first_name||' '||v_rec.last_name||' '||v_suffix::TEXT
     WHERE id=v_rec.bot_id;
  END LOOP;
END;
$$;

-- Serialize cross-table Student ID changes so authenticated human accounts
-- and virtual opponents can never acquire the same Student ID on future writes.
CREATE OR REPLACE FUNCTION public.enforce_unique_league_student_id_across_pools()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER
SET search_path=public,pg_catalog
AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('zustudy_league_student_ids_v1'));
  IF TG_TABLE_NAME='league_profiles' THEN
    IF EXISTS (SELECT 1 FROM public.virtual_opponents v
               WHERE lower(v.student_id)=lower(NEW.student_id)) THEN
      RAISE EXCEPTION 'Student ID is reserved for an existing practice opponent' USING ERRCODE='23505';
    END IF;
  ELSIF TG_TABLE_NAME='virtual_opponents' THEN
    IF EXISTS (SELECT 1 FROM public.league_profiles p
               WHERE lower(p.student_id)=lower(NEW.student_id)) THEN
      RAISE EXCEPTION 'Student ID is already assigned to a registered student' USING ERRCODE='23505';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_guard_league_profile_student_ids ON public.league_profiles;
CREATE TRIGGER trg_guard_league_profile_student_ids
BEFORE INSERT OR UPDATE OF student_id ON public.league_profiles
FOR EACH ROW EXECUTE FUNCTION public.enforce_unique_league_student_id_across_pools();
DROP TRIGGER IF EXISTS trg_guard_virtual_opponent_student_ids ON public.virtual_opponents;
CREATE TRIGGER trg_guard_virtual_opponent_student_ids
BEFORE INSERT OR UPDATE OF student_id ON public.virtual_opponents
FOR EACH ROW EXECUTE FUNCTION public.enforce_unique_league_student_id_across_pools();
REVOKE ALL ON FUNCTION public.enforce_unique_league_student_id_across_pools()
  FROM PUBLIC,anon,authenticated;
COMMIT;
