-- User-owned, per-module snapshots for preferences that were previously
-- browser-only. Never store official scores, XP, membership or purchases here.
BEGIN;

CREATE TABLE IF NOT EXISTS public.user_module_snapshots (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  module_key TEXT NOT NULL CHECK (
    module_key IN ('consistency.preferences','consistency.comeback')
  ),
  payload JSONB NOT NULL CHECK (jsonb_typeof(payload) = 'object' AND pg_column_size(payload) <= 65536),
  client_updated_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, module_key)
);

ALTER TABLE public.user_module_snapshots ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS user_module_snapshots_select_self ON public.user_module_snapshots;
CREATE POLICY user_module_snapshots_select_self
ON public.user_module_snapshots FOR SELECT TO authenticated
USING (user_id = auth.uid());

DROP POLICY IF EXISTS user_module_snapshots_insert_self ON public.user_module_snapshots;
CREATE POLICY user_module_snapshots_insert_self
ON public.user_module_snapshots FOR INSERT TO authenticated
WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS user_module_snapshots_update_self ON public.user_module_snapshots;
CREATE POLICY user_module_snapshots_update_self
ON public.user_module_snapshots FOR UPDATE TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

REVOKE ALL ON TABLE public.user_module_snapshots FROM PUBLIC,anon;
GRANT SELECT,INSERT,UPDATE ON TABLE public.user_module_snapshots TO authenticated;

CREATE OR REPLACE FUNCTION public.guard_user_module_snapshot_version()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_catalog
AS $module_guard$
BEGIN
  -- Out-of-order offline retries must not overwrite a more recent snapshot.
  IF TG_OP = 'UPDATE' AND NEW.client_updated_at < OLD.client_updated_at THEN
    RETURN OLD;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$module_guard$;

DROP TRIGGER IF EXISTS trg_guard_user_module_snapshot_version
  ON public.user_module_snapshots;
CREATE TRIGGER trg_guard_user_module_snapshot_version
BEFORE UPDATE ON public.user_module_snapshots
FOR EACH ROW EXECUTE FUNCTION public.guard_user_module_snapshot_version();

COMMIT;
