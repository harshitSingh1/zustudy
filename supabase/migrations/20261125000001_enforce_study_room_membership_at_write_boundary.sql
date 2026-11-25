-- ZUSTUDY staging release blocker: enforce Study Room entitlement at the write boundary.
-- Keep the existing migrations immutable; install as a new additive migration.
-- Free: one active/scheduled public room, no new private room.
-- Pro: five active/scheduled rooms. Existing rooms are not deleted or changed.

CREATE OR REPLACE FUNCTION public.check_user_study_room_creation_quota(
  p_requested_privacy text DEFAULT 'public'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $quota$
DECLARE
  v_user_id uuid := auth.uid();
  v_membership jsonb;
  v_is_pro boolean;
  v_active_count integer;
  v_privacy text := lower(coalesce(p_requested_privacy, 'public'));
BEGIN
  IF v_user_id IS NULL THEN
    RETURN jsonb_build_object('allowed', false, 'reason', 'auth_required');
  END IF;
  IF v_privacy NOT IN ('public', 'private') THEN
    RETURN jsonb_build_object('allowed', false, 'reason', 'invalid_privacy');
  END IF;

  v_membership := public.get_current_user_membership();
  v_is_pro := coalesce((v_membership ->> 'isPro')::boolean, false);
  SELECT count(*)::integer INTO v_active_count
  FROM public.study_rooms
  WHERE host_id = v_user_id AND status IN ('active', 'scheduled');

  IF NOT v_is_pro AND v_privacy = 'private' THEN
    RETURN jsonb_build_object('allowed', false,
      'reason', 'private_room_requires_pro', 'tier', 'free',
      'maxAllowed', 1, 'activeCount', v_active_count);
  END IF;
  IF NOT v_is_pro AND v_active_count >= 1 THEN
    RETURN jsonb_build_object('allowed', false,
      'reason', 'free_room_limit_reached', 'tier', 'free',
      'maxAllowed', 1, 'activeCount', v_active_count);
  END IF;
  IF v_is_pro AND v_active_count >= 5 THEN
    RETURN jsonb_build_object('allowed', false,
      'reason', 'pro_room_limit_reached', 'tier', 'pro',
      'maxAllowed', 5, 'activeCount', v_active_count);
  END IF;
  RETURN jsonb_build_object('allowed', true, 'reason', null,
    'tier', CASE WHEN v_is_pro THEN 'pro' ELSE 'free' END,
    'maxAllowed', CASE WHEN v_is_pro THEN 5 ELSE 1 END,
    'activeCount', v_active_count);
END;
$quota$;

REVOKE ALL ON FUNCTION public.check_user_study_room_creation_quota(text)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.check_user_study_room_creation_quota(text)
  TO authenticated;

CREATE OR REPLACE FUNCTION public.enforce_study_room_membership_on_write()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $guard$
DECLARE
  v_member jsonb;
  v_pro boolean;
  v_other_active integer;
  v_limit integer;
BEGIN
  -- Keep edits to existing rooms working, including historical/grandfathered rooms.
  -- Check every creation of an active/scheduled room and relevant entitlement transitions.
  IF TG_OP = 'UPDATE' THEN
    IF NEW.status NOT IN ('active', 'scheduled') THEN RETURN NEW; END IF;
    IF OLD.status IN ('active', 'scheduled')
       AND OLD.host_id IS NOT DISTINCT FROM NEW.host_id
       AND OLD.room_type IS NOT DISTINCT FROM NEW.room_type
       AND OLD.access_policy IS NOT DISTINCT FROM NEW.access_policy
    THEN
      RETURN NEW;
    END IF;
  ELSIF NEW.status NOT IN ('active', 'scheduled') THEN
    RETURN NEW;
  END IF;

  -- Admin-managed rooms retain their existing exemption. Normal clients
  -- cannot self-assign admin via a frontend flag.
  IF auth.uid() IS NOT NULL AND public.is_admin() THEN
    RETURN NEW;
  END IF;

  -- Serialize every concurrent creation/reactivation for the same host.
  PERFORM pg_advisory_xact_lock(
    hashtextextended('zustudy:study_rooms:' || NEW.host_id::text, 0)
  );

  SELECT public.get_current_user_membership() INTO v_member;
  v_pro := coalesce((v_member ->> 'isPro')::boolean, false);
  v_limit := CASE WHEN v_pro THEN 5 ELSE 1 END;

  IF NOT v_pro AND (NEW.room_type = 'private'
      OR NEW.access_policy = 'invite_only') THEN
    RAISE EXCEPTION 'Private Study Rooms require Pro membership'
      USING ERRCODE = '42501';
  END IF;

  SELECT count(*)::integer INTO v_other_active
  FROM public.study_rooms
  WHERE host_id = NEW.host_id
    AND status IN ('active', 'scheduled')
    AND (TG_OP = 'INSERT' OR id <> NEW.id);

  IF v_other_active >= v_limit THEN
    RAISE EXCEPTION 'Study Room membership quota exceeded'
      USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$guard$;

REVOKE ALL ON FUNCTION public.enforce_study_room_membership_on_write()
  FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_enforce_study_room_membership_on_write
  ON public.study_rooms;
CREATE TRIGGER trg_enforce_study_room_membership_on_write
BEFORE INSERT OR UPDATE OF status, room_type, access_policy, host_id
ON public.study_rooms
FOR EACH ROW
EXECUTE FUNCTION public.enforce_study_room_membership_on_write();

COMMENT ON FUNCTION public.enforce_study_room_membership_on_write() IS
  'Enforces server-authoritative study room Free/Pro quotas with a per-host transaction lock; existing rooms remain intact.';
