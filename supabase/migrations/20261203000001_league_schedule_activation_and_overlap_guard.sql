-- Automatic activation for reached/past-due League schedules (while deadline remains)
-- and server-enforced non-overlapping schedule guards per league type.

BEGIN;

-- 1. Helper: reject overlapping non-archived seasons or scheduled batches of the same league type
CREATE OR REPLACE FUNCTION public._assert_league_schedule_non_overlapping(
  p_season_type TEXT,
  p_start_at TIMESTAMPTZ,
  p_end_at TIMESTAMPTZ,
  p_exclude_season_id TEXT DEFAULT NULL,
  p_exclude_batch_id TEXT DEFAULT NULL,
  p_now TIMESTAMPTZ DEFAULT clock_timestamp()
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
DECLARE
  v_conflict_title TEXT;
  v_conflict_start TIMESTAMPTZ;
  v_conflict_end TIMESTAMPTZ;
BEGIN
  IF p_season_type NOT IN ('weekly', 'biweekly') THEN
    RAISE EXCEPTION 'Invalid league type: %', p_season_type USING ERRCODE = '22023';
  END IF;

  IF p_start_at IS NULL OR p_end_at IS NULL OR p_end_at <= p_start_at THEN
    RAISE EXCEPTION 'End time must be after start time.' USING ERRCODE = '22023';
  END IF;

  SELECT s.title, s.start_at, s.end_at
  INTO v_conflict_title, v_conflict_start, v_conflict_end
  FROM public.league_seasons s
  WHERE s.type = p_season_type
    AND s.status <> 'archived'
    AND (p_exclude_season_id IS NULL OR s.id <> p_exclude_season_id)
    AND s.start_at < p_end_at
    AND s.end_at > p_start_at
  ORDER BY s.end_at DESC
  LIMIT 1;

  IF FOUND THEN
    RAISE EXCEPTION 'Schedule overlaps existing % season "%" (% to %). Choose a start time on or after %.',
      p_season_type,
      v_conflict_title,
      to_char(v_conflict_start AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI" UTC"'),
      to_char(v_conflict_end AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI" UTC"'),
      to_char(v_conflict_end AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI" UTC"')
      USING ERRCODE = '23P01';
  END IF;

  SELECT b.title, b.season_start_at, b.season_end_at
  INTO v_conflict_title, v_conflict_start, v_conflict_end
  FROM public.league_scheduled_batches b
  WHERE b.season_type = p_season_type
    AND b.status = 'scheduled'
    AND b.season_end_at > p_now
    AND (p_exclude_batch_id IS NULL OR b.id <> p_exclude_batch_id)
    AND b.season_start_at < p_end_at
    AND b.season_end_at > p_start_at
  ORDER BY b.season_end_at DESC
  LIMIT 1;

  IF FOUND THEN
    RAISE EXCEPTION 'Schedule overlaps existing scheduled % batch "%" (% to %). Choose a start time on or after %.',
      p_season_type,
      v_conflict_title,
      to_char(v_conflict_start AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI" UTC"'),
      to_char(v_conflict_end AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI" UTC"'),
      to_char(v_conflict_end AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI" UTC"')
      USING ERRCODE = '23P01';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public._assert_league_schedule_non_overlapping(TEXT, TIMESTAMPTZ, TIMESTAMPTZ, TEXT, TEXT, TIMESTAMPTZ) FROM PUBLIC, anon, authenticated;

-- 2. Safe automatic activator:
--    - Expires ended active seasons
--    - Cancels unactivated scheduled batches whose deadline already passed
--    - Promotes due upcoming seasons (start_at <= now < end_at) to active
--    - Activates due scheduled batches (scheduled_at <= now < season_end_at) into active seasons
CREATE OR REPLACE FUNCTION public.activate_due_scheduled_league_content()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
DECLARE
  v_batch public.league_scheduled_batches%ROWTYPE;
  v_season public.league_seasons%ROWTYPE;
  v_now TIMESTAMPTZ := clock_timestamp();
  v_activated_count INTEGER := 0;
  v_max_num INTEGER := 0;
  v_target_num INTEGER := 1;
  v_season_id TEXT;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended('activate_due_scheduled_league_content', 0));

  -- 1. Mark expired active seasons as completed
  UPDATE public.league_seasons
  SET status = 'completed', updated_at = v_now
  WHERE status = 'active' AND end_at <= v_now;

  -- 2. Cancel stale scheduled batches whose season deadline already passed
  UPDATE public.league_scheduled_batches
  SET status = 'cancelled', updated_at = v_now
  WHERE status = 'scheduled' AND season_end_at <= v_now;

  -- 3. Activate any upcoming seasons whose start time has arrived while deadline remains
  FOR v_season IN
    SELECT *
    FROM public.league_seasons
    WHERE status = 'upcoming'
      AND start_at <= v_now
      AND end_at > v_now
    ORDER BY start_at ASC
    FOR UPDATE
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM public.league_seasons
      WHERE type = v_season.type
        AND status = 'active'
        AND end_at > v_now
    ) THEN
      UPDATE public.league_seasons
      SET status = 'active',
          published_at = COALESCE(published_at, v_now),
          updated_at = v_now
      WHERE id = v_season.id;

      v_activated_count := v_activated_count + 1;
    END IF;
  END LOOP;

  -- 4. Activate scheduled batches whose scheduled_at has arrived and whose deadline is still active
  FOR v_batch IN
    SELECT *
    FROM public.league_scheduled_batches
    WHERE status = 'scheduled'
      AND scheduled_at <= v_now
      AND season_end_at > v_now
    ORDER BY scheduled_at ASC, created_at ASC
    FOR UPDATE
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM public.league_seasons
      WHERE type = v_batch.season_type
        AND status = 'active'
        AND end_at > v_now
    ) THEN
      SELECT COALESCE(MAX(season_number), 0)
      INTO v_max_num
      FROM public.league_seasons
      WHERE type = v_batch.season_type;

      IF EXISTS (
        SELECT 1 FROM public.league_seasons
        WHERE type = v_batch.season_type
          AND season_number = v_batch.season_number
      ) THEN
        v_target_num := v_max_num + 1;
      ELSE
        v_target_num := v_batch.season_number;
      END IF;

      v_season_id := 'league_' || v_batch.season_type || '_s' || v_target_num::TEXT;
      IF EXISTS (SELECT 1 FROM public.league_seasons WHERE id = v_season_id) THEN
        v_season_id := v_season_id || '_' || EXTRACT(EPOCH FROM v_now)::BIGINT::TEXT;
      END IF;

      INSERT INTO public.league_seasons (
        id, type, season_number, title, start_at, end_at, status,
        question_ids, bank_id, scheduled_batch_id, published_at, is_locked
      ) VALUES (
        v_season_id, v_batch.season_type, v_target_num, v_batch.title,
        v_batch.season_start_at, v_batch.season_end_at, 'active',
        v_batch.question_ids, v_batch.bank_id, v_batch.id, v_now, false
      );

      UPDATE public.league_scheduled_batches
      SET status = 'activated',
          activated_season_id = v_season_id,
          season_number = v_target_num,
          updated_at = v_now
      WHERE id = v_batch.id;

      UPDATE public.league_questions
      SET status = 'published',
          published_at = COALESCE(published_at, v_now),
          updated_at = v_now
      WHERE bank_id = v_batch.bank_id
        AND (
          id IN (SELECT jsonb_array_elements_text(v_batch.question_ids))
          OR external_question_id IN (SELECT jsonb_array_elements_text(v_batch.question_ids))
        );

      v_activated_count := v_activated_count + 1;
    END IF;
  END LOOP;

  RETURN v_activated_count;
END;
$$;

REVOKE ALL ON FUNCTION public.activate_due_scheduled_league_content() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.activate_due_scheduled_league_content() TO authenticated, service_role;

-- 3. Admin RPC: Upsert bilingual League bank questions from Admin Center
CREATE OR REPLACE FUNCTION public.admin_upsert_league_questions(
  p_questions JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
DECLARE
  v_item JSONB;
  v_now TIMESTAMPTZ := clock_timestamp();
  v_bank_id TEXT;
  v_ext_id TEXT;
  v_qid TEXT;
  v_status TEXT;
  v_count INTEGER := 0;
  v_letter TEXT;
  v_opt JSONB;
BEGIN
  IF auth.uid() IS NULL OR NOT COALESCE(public.is_admin(), false) THEN
    RAISE EXCEPTION 'Admin permission required' USING ERRCODE = '42501';
  END IF;

  IF p_questions IS NULL OR jsonb_typeof(p_questions) <> 'array' THEN
    RAISE EXCEPTION 'Expected a JSON array of questions.' USING ERRCODE = '22023';
  END IF;

  FOR v_item IN SELECT jsonb_array_elements(p_questions) LOOP
    v_bank_id := trim(COALESCE(v_item->>'bank_id', ''));
    v_ext_id := trim(COALESCE(v_item->>'external_question_id', ''));
    v_status := COALESCE(NULLIF(trim(v_item->>'status'), ''), 'published');

    IF v_bank_id NOT IN ('knockout_1v1', 'weekly_league', 'biweekly_league') THEN
      RAISE EXCEPTION 'Invalid league bank_id: %', v_bank_id USING ERRCODE = '22023';
    END IF;
    IF v_ext_id = '' THEN
      RAISE EXCEPTION 'Question external_question_id is required.' USING ERRCODE = '22023';
    END IF;
    IF v_status NOT IN ('draft', 'published', 'scheduled', 'archived') THEN
      v_status := 'published';
    END IF;

    SELECT q.id INTO v_qid
    FROM public.league_questions q
    WHERE q.bank_id = v_bank_id
      AND (q.external_question_id = v_ext_id OR q.id = v_ext_id)
    ORDER BY (q.external_question_id = v_ext_id) DESC
    LIMIT 1;

    IF v_qid IS NULL THEN
      v_qid := v_bank_id || '__' || v_ext_id;
    END IF;

    INSERT INTO public.league_questions (
      id, bank_id, external_question_id, category, difficulty,
      correct_option, status, published_at, scheduled_at, created_by, updated_at
    ) VALUES (
      v_qid,
      v_bank_id,
      v_ext_id,
      COALESCE(NULLIF(trim(v_item->>'category'), ''), 'Quantitative Aptitude'),
      COALESCE(NULLIF(trim(v_item->>'difficulty'), ''), 'medium'),
      UPPER(trim(COALESCE(v_item->>'correct_option', 'A'))),
      v_status,
      CASE WHEN v_status = 'published' THEN v_now ELSE NULL END,
      NULLIF(trim(COALESCE(v_item->>'scheduled_at', '')), '')::TIMESTAMPTZ,
      auth.uid(),
      v_now
    )
    ON CONFLICT (bank_id, external_question_id) DO UPDATE
    SET category = EXCLUDED.category,
        difficulty = EXCLUDED.difficulty,
        correct_option = EXCLUDED.correct_option,
        status = EXCLUDED.status,
        published_at = COALESCE(public.league_questions.published_at, EXCLUDED.published_at),
        scheduled_at = COALESCE(EXCLUDED.scheduled_at, public.league_questions.scheduled_at),
        updated_at = v_now;

    INSERT INTO public.league_question_translations (question_id, lang, statement, explanation)
    VALUES
      (
        v_qid,
        'en',
        trim(COALESCE(v_item->>'question_en', '')),
        COALESCE(NULLIF(trim(v_item->>'explanation_en'), ''), trim(COALESCE(v_item->>'question_en', '')))
      ),
      (
        v_qid,
        'hi',
        COALESCE(NULLIF(trim(v_item->>'question_hi'), ''), trim(COALESCE(v_item->>'question_en', ''))),
        COALESCE(NULLIF(trim(v_item->>'explanation_hi'), ''), NULLIF(trim(v_item->>'explanation_en'), ''), trim(COALESCE(v_item->>'question_en', '')))
      )
    ON CONFLICT (question_id, lang) DO UPDATE
    SET statement = EXCLUDED.statement,
        explanation = EXCLUDED.explanation;

    FOREACH v_letter IN ARRAY ARRAY['A', 'B', 'C', 'D'] LOOP
      v_opt := COALESCE(v_item->'options'->v_letter, '{}'::jsonb);
      INSERT INTO public.league_question_options (question_id, option_letter, text_en, text_hi)
      VALUES (
        v_qid,
        v_letter,
        trim(COALESCE(v_opt->>'en', '')),
        COALESCE(NULLIF(trim(v_opt->>'hi'), ''), trim(COALESCE(v_opt->>'en', '')))
      )
      ON CONFLICT (question_id, option_letter) DO UPDATE
      SET text_en = EXCLUDED.text_en,
          text_hi = EXCLUDED.text_hi;
    END LOOP;

    v_count := v_count + 1;
  END LOOP;

  RETURN jsonb_build_object('upsertedCount', v_count);
END;
$$;

REVOKE ALL ON FUNCTION public.admin_upsert_league_questions(JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_upsert_league_questions(JSONB) TO authenticated;

-- 4. Admin RPC: List scheduled batches (after running due activation)
CREATE OR REPLACE FUNCTION public.admin_list_league_scheduled_batches()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
DECLARE
  v_rows JSONB;
BEGIN
  IF auth.uid() IS NULL OR NOT COALESCE(public.is_admin(), false) THEN
    RAISE EXCEPTION 'Admin permission required' USING ERRCODE = '42501';
  END IF;

  PERFORM public.activate_due_scheduled_league_content();

  SELECT COALESCE(jsonb_agg(to_jsonb(b) ORDER BY b.created_at DESC), '[]'::jsonb)
  INTO v_rows
  FROM public.league_scheduled_batches b;

  RETURN v_rows;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_list_league_scheduled_batches() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_league_scheduled_batches() TO authenticated;

-- 5. Admin RPC: Schedule a 40-MCQ League Batch (and activate immediately if scheduled_at <= now < season_end_at)
CREATE OR REPLACE FUNCTION public.admin_schedule_league_batch(
  p_batch_id TEXT,
  p_season_type TEXT,
  p_season_number INTEGER,
  p_title TEXT,
  p_scheduled_at TIMESTAMPTZ,
  p_season_start_at TIMESTAMPTZ,
  p_season_end_at TIMESTAMPTZ,
  p_question_ids JSONB,
  p_questions JSONB DEFAULT '[]'::jsonb
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
DECLARE
  v_now TIMESTAMPTZ := clock_timestamp();
  v_bank_id TEXT;
  v_admin_email TEXT;
  v_max_season_num INTEGER := 0;
  v_max_batch_num INTEGER := 0;
  v_effective_num INTEGER := 1;
  v_effective_title TEXT;
  v_batch_id TEXT;
  v_valid_q_count INTEGER := 0;
  v_batch public.league_scheduled_batches%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL OR NOT COALESCE(public.is_admin(), false) THEN
    RAISE EXCEPTION 'Admin permission required' USING ERRCODE = '42501';
  END IF;

  IF p_season_type NOT IN ('weekly', 'biweekly') THEN
    RAISE EXCEPTION 'Invalid season type: %', p_season_type USING ERRCODE = '22023';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended('league_schedule_' || p_season_type, 0));
  PERFORM public.activate_due_scheduled_league_content();

  IF p_season_end_at IS NULL OR p_season_start_at IS NULL OR p_season_end_at <= p_season_start_at THEN
    RAISE EXCEPTION 'Season end date must be after start date.' USING ERRCODE = '22023';
  END IF;

  IF p_season_end_at <= v_now THEN
    RAISE EXCEPTION 'Season end date/deadline has already passed. Choose a future end date.' USING ERRCODE = '22023';
  END IF;

  IF jsonb_typeof(p_question_ids) <> 'array' OR jsonb_array_length(p_question_ids) <> 40 THEN
    RAISE EXCEPTION 'A scheduled % season requires exactly 40 questions.', p_season_type USING ERRCODE = '22023';
  END IF;

  v_bank_id := CASE WHEN p_season_type = 'weekly' THEN 'weekly_league' ELSE 'biweekly_league' END;

  IF p_questions IS NOT NULL AND jsonb_typeof(p_questions) = 'array' AND jsonb_array_length(p_questions) > 0 THEN
    PERFORM public.admin_upsert_league_questions(p_questions);
  END IF;

  SELECT COUNT(DISTINCT q.id)
  INTO v_valid_q_count
  FROM jsonb_array_elements_text(p_question_ids) AS req(qid)
  JOIN LATERAL (
    SELECT x.id
    FROM public.league_questions x
    WHERE x.bank_id = v_bank_id
      AND x.status IN ('published', 'scheduled')
      AND (x.id = req.qid OR x.external_question_id = req.qid)
    ORDER BY (x.id = req.qid) DESC, x.id
    LIMIT 1
  ) q ON true
  JOIN public.league_question_translations en ON en.question_id = q.id AND en.lang = 'en'
  JOIN public.league_question_translations hi ON hi.question_id = q.id AND hi.lang = 'hi'
  WHERE (
    SELECT COUNT(*) FROM public.league_question_options o WHERE o.question_id = q.id
  ) = 4;

  IF v_valid_q_count <> 40 THEN
    RAISE EXCEPTION 'Expected 40 valid bilingual questions in % on the server (found %).', v_bank_id, v_valid_q_count USING ERRCODE = '22023';
  END IF;

  v_batch_id := COALESCE(NULLIF(trim(p_batch_id), ''), 'sched_' || v_bank_id || '_' || EXTRACT(EPOCH FROM v_now)::BIGINT::TEXT);

  PERFORM public._assert_league_schedule_non_overlapping(
    p_season_type,
    p_season_start_at,
    p_season_end_at,
    NULL,
    v_batch_id,
    v_now
  );

  SELECT COALESCE(MAX(season_number), 0) INTO v_max_season_num
  FROM public.league_seasons
  WHERE type = p_season_type;

  SELECT COALESCE(MAX(season_number), 0) INTO v_max_batch_num
  FROM public.league_scheduled_batches
  WHERE season_type = p_season_type AND status <> 'cancelled';

  v_effective_num := GREATEST(COALESCE(p_season_number, 1), v_max_season_num + 1, v_max_batch_num + 1);

  v_effective_title := NULLIF(trim(COALESCE(p_title, '')), '');
  IF v_effective_title IS NULL OR v_effective_title ~* '^(Weekly|Biweekly) League - Season [0-9]+$' THEN
    v_effective_title := CASE WHEN p_season_type = 'weekly' THEN 'Weekly League - Season ' ELSE 'Biweekly League - Season ' END || v_effective_num::TEXT;
  END IF;

  INSERT INTO public.league_scheduled_batches (
    id, bank_id, season_type, season_number, title, question_ids,
    scheduled_at, season_start_at, season_end_at, status, created_by, created_at, updated_at
  ) VALUES (
    v_batch_id, v_bank_id, p_season_type, v_effective_num, v_effective_title, p_question_ids,
    p_scheduled_at, p_season_start_at, p_season_end_at, 'scheduled', auth.uid(), v_now, v_now
  );

  PERFORM public.activate_due_scheduled_league_content();

  SELECT * INTO STRICT v_batch
  FROM public.league_scheduled_batches
  WHERE id = v_batch_id;

  SELECT COALESCE(u.email, 'admin@zustudy.com') INTO v_admin_email
  FROM auth.users u
  WHERE u.id = auth.uid();

  INSERT INTO public.admin_audit_logs (admin_id, admin_email, action_type, target_type, target_id, details, reason)
  VALUES (
    auth.uid(),
    COALESCE(v_admin_email, 'admin@zustudy.com'),
    'league_season_manage',
    'league_season',
    v_batch.id,
    jsonb_build_object(
      'bankId', v_batch.bank_id,
      'seasonNumber', v_batch.season_number,
      'status', v_batch.status,
      'scheduledAt', v_batch.scheduled_at,
      'seasonStartAt', v_batch.season_start_at,
      'seasonEndAt', v_batch.season_end_at,
      'activatedSeasonId', v_batch.activated_season_id
    ),
    'Scheduled 40-question batch for ' || v_batch.title
  );

  RETURN to_jsonb(v_batch);
END;
$$;

REVOKE ALL ON FUNCTION public.admin_schedule_league_batch(TEXT, TEXT, INTEGER, TEXT, TIMESTAMPTZ, TIMESTAMPTZ, TIMESTAMPTZ, JSONB, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_schedule_league_batch(TEXT, TEXT, INTEGER, TEXT, TIMESTAMPTZ, TIMESTAMPTZ, TIMESTAMPTZ, JSONB, JSONB) TO authenticated;

-- 6. Admin RPC: Cancel a pending scheduled batch
CREATE OR REPLACE FUNCTION public.admin_cancel_league_scheduled_batch(
  p_batch_id TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
DECLARE
  v_now TIMESTAMPTZ := clock_timestamp();
  v_batch public.league_scheduled_batches%ROWTYPE;
  v_admin_email TEXT;
BEGIN
  IF auth.uid() IS NULL OR NOT COALESCE(public.is_admin(), false) THEN
    RAISE EXCEPTION 'Admin permission required' USING ERRCODE = '42501';
  END IF;

  UPDATE public.league_scheduled_batches
  SET status = 'cancelled', updated_at = v_now
  WHERE id = p_batch_id AND status = 'scheduled'
  RETURNING * INTO v_batch;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Scheduled batch not found or already activated/cancelled.' USING ERRCODE = '22023';
  END IF;

  SELECT COALESCE(u.email, 'admin@zustudy.com') INTO v_admin_email
  FROM auth.users u
  WHERE u.id = auth.uid();

  INSERT INTO public.admin_audit_logs (admin_id, admin_email, action_type, target_type, target_id, details, reason)
  VALUES (
    auth.uid(),
    COALESCE(v_admin_email, 'admin@zustudy.com'),
    'league_season_manage',
    'league_season',
    v_batch.id,
    jsonb_build_object('status', 'cancelled', 'seasonNumber', v_batch.season_number),
    'Cancelled scheduled batch ' || v_batch.title
  );

  RETURN to_jsonb(v_batch);
END;
$$;

REVOKE ALL ON FUNCTION public.admin_cancel_league_scheduled_batch(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_cancel_league_scheduled_batch(TEXT) TO authenticated;

-- 7. Admin RPC: Create, update, or archive a League season directly
CREATE OR REPLACE FUNCTION public.admin_save_league_season(
  p_id TEXT,
  p_type TEXT,
  p_season_number INTEGER,
  p_title TEXT,
  p_start_at TIMESTAMPTZ,
  p_end_at TIMESTAMPTZ,
  p_status TEXT,
  p_question_ids JSONB,
  p_difficulty_distribution JSONB DEFAULT '{"easy":12,"medium":20,"hard":8}'::jsonb,
  p_questions JSONB DEFAULT '[]'::jsonb,
  p_reason TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
DECLARE
  v_now TIMESTAMPTZ := clock_timestamp();
  v_existing public.league_seasons%ROWTYPE;
  v_saved public.league_seasons%ROWTYPE;
  v_effective_status TEXT;
  v_bank_id TEXT;
  v_valid_q_count INTEGER := 0;
  v_admin_email TEXT;
BEGIN
  IF auth.uid() IS NULL OR NOT COALESCE(public.is_admin(), false) THEN
    RAISE EXCEPTION 'Admin permission required' USING ERRCODE = '42501';
  END IF;

  IF p_type NOT IN ('weekly', 'biweekly') THEN
    RAISE EXCEPTION 'Invalid league type: %', p_type USING ERRCODE = '22023';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended('league_schedule_' || p_type, 0));
  PERFORM public.activate_due_scheduled_league_content();

  SELECT * INTO v_existing FROM public.league_seasons WHERE id = p_id FOR UPDATE;

  IF p_status = 'archived' THEN
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Season not found.' USING ERRCODE = '22023';
    END IF;
    UPDATE public.league_seasons
    SET status = 'archived',
        archived_at = COALESCE(archived_at, v_now),
        updated_at = v_now
    WHERE id = p_id
    RETURNING * INTO v_saved;
  ELSE
    IF p_end_at IS NULL OR p_start_at IS NULL OR p_end_at <= p_start_at THEN
      RAISE EXCEPTION 'End time must be after start time.' USING ERRCODE = '22023';
    END IF;

    IF NOT FOUND AND p_end_at <= v_now THEN
      RAISE EXCEPTION 'Season end date/deadline has already passed. Choose a future end date.' USING ERRCODE = '22023';
    END IF;

    IF v_existing.id IS NOT NULL AND v_existing.is_locked AND v_existing.question_ids IS DISTINCT FROM p_question_ids THEN
      RAISE EXCEPTION 'Cannot modify question set of a locked league season after student participation has started.' USING ERRCODE = '42501';
    END IF;

    v_bank_id := CASE WHEN p_type = 'weekly' THEN 'weekly_league' ELSE 'biweekly_league' END;

    IF p_questions IS NOT NULL AND jsonb_typeof(p_questions) = 'array' AND jsonb_array_length(p_questions) > 0 THEN
      PERFORM public.admin_upsert_league_questions(p_questions);
    END IF;

    IF jsonb_typeof(p_question_ids) <> 'array' OR jsonb_array_length(p_question_ids) <> 40 THEN
      RAISE EXCEPTION 'League season requires exactly 40 questions.' USING ERRCODE = '22023';
    END IF;

    SELECT COUNT(DISTINCT q.id)
    INTO v_valid_q_count
    FROM jsonb_array_elements_text(p_question_ids) AS req(qid)
    JOIN LATERAL (
      SELECT x.id
      FROM public.league_questions x
      WHERE x.bank_id = v_bank_id
        AND x.status = 'published'
        AND (x.id = req.qid OR x.external_question_id = req.qid)
      ORDER BY (x.id = req.qid) DESC, x.id
      LIMIT 1
    ) q ON true
    JOIN public.league_question_translations en ON en.question_id = q.id AND en.lang = 'en'
    JOIN public.league_question_translations hi ON hi.question_id = q.id AND hi.lang = 'hi'
    WHERE (
      SELECT COUNT(*) FROM public.league_question_options o WHERE o.question_id = q.id
    ) = 4;

    IF v_valid_q_count <> 40 THEN
      RAISE EXCEPTION 'Expected 40 valid published bilingual questions in % (found %).', v_bank_id, v_valid_q_count USING ERRCODE = '22023';
    END IF;

    PERFORM public._assert_league_schedule_non_overlapping(
      p_type,
      p_start_at,
      p_end_at,
      p_id,
      NULL,
      v_now
    );

    v_effective_status := CASE
      WHEN p_end_at <= v_now THEN 'completed'
      WHEN p_start_at <= v_now THEN 'active'
      ELSE 'upcoming'
    END;

    INSERT INTO public.league_seasons (
      id, type, season_number, title, start_at, end_at, timezone, status,
      question_ids, difficulty_distribution, bank_id, published_at, is_locked, created_by, created_at, updated_at
    ) VALUES (
      p_id,
      p_type,
      p_season_number,
      trim(p_title),
      p_start_at,
      p_end_at,
      'Asia/Kolkata',
      v_effective_status,
      p_question_ids,
      COALESCE(p_difficulty_distribution, '{"easy":12,"medium":20,"hard":8}'::jsonb),
      v_bank_id,
      CASE WHEN v_effective_status = 'active' THEN v_now ELSE NULL END,
      false,
      auth.uid(),
      v_now,
      v_now
    )
    ON CONFLICT (id) DO UPDATE
    SET title = EXCLUDED.title,
        start_at = EXCLUDED.start_at,
        end_at = EXCLUDED.end_at,
        status = EXCLUDED.status,
        question_ids = EXCLUDED.question_ids,
        difficulty_distribution = EXCLUDED.difficulty_distribution,
        published_at = COALESCE(public.league_seasons.published_at, EXCLUDED.published_at),
        updated_at = v_now
    RETURNING * INTO v_saved;
  END IF;

  SELECT COALESCE(u.email, 'admin@zustudy.com') INTO v_admin_email
  FROM auth.users u
  WHERE u.id = auth.uid();

  INSERT INTO public.admin_audit_logs (admin_id, admin_email, action_type, target_type, target_id, details, reason)
  VALUES (
    auth.uid(),
    COALESCE(v_admin_email, 'admin@zustudy.com'),
    'league_season_manage',
    'league_season',
    v_saved.id,
    jsonb_build_object(
      'type', v_saved.type,
      'seasonNumber', v_saved.season_number,
      'status', v_saved.status,
      'startAt', v_saved.start_at,
      'endAt', v_saved.end_at
    ),
    COALESCE(NULLIF(trim(COALESCE(p_reason, '')), ''), 'Saved ' || v_saved.type || ' league season ' || v_saved.id)
  );

  RETURN to_jsonb(v_saved);
END;
$$;

REVOKE ALL ON FUNCTION public.admin_save_league_season(TEXT, TEXT, INTEGER, TEXT, TIMESTAMPTZ, TIMESTAMPTZ, TEXT, JSONB, JSONB, JSONB, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_save_league_season(TEXT, TEXT, INTEGER, TEXT, TIMESTAMPTZ, TIMESTAMPTZ, TEXT, JSONB, JSONB, JSONB, TEXT) TO authenticated;

COMMIT;
