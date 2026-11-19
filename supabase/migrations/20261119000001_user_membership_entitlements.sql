-- ============================================================================
-- ZUSTUDY 2.0 (PART 1): Membership Architecture & Server-Enforced Entitlements
-- ============================================================================

create table if not exists public.user_membership_entitlements (
  user_id uuid primary key references auth.users(id) on delete cascade,
  tier text not null default 'free' check (tier in ('free', 'pro')),
  status text not null default 'active' check (status in ('active', 'expired', 'cancelled', 'grace_period', 'pending_verification')),
  source text not null default 'default_free' check (source in ('default_free', 'manual_grant', 'promo_grant', 'future_subscription', 'future_coin_redemption', 'dev_override')),
  started_at timestamptz not null default now(),
  expires_at timestamptz null,
  cancelled_at timestamptz null,
  granted_by text null,
  notes text null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_user_membership_entitlements_tier_status
  on public.user_membership_entitlements (tier, status);

create index if not exists idx_user_membership_entitlements_expires_at
  on public.user_membership_entitlements (expires_at)
  where expires_at is not null;

-- Keep updated_at current on row modifications
create or replace function public.set_user_membership_entitlements_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_user_membership_entitlements_updated_at
  on public.user_membership_entitlements;

create trigger trg_user_membership_entitlements_updated_at
  before update on public.user_membership_entitlements
  for each row
  execute function public.set_user_membership_entitlements_updated_at();

-- Enable Row-Level Security
alter table public.user_membership_entitlements enable row level security;

-- Authenticated students can only SELECT their own membership row.
-- Direct INSERT / UPDATE / DELETE by authenticated clients is prohibited;
-- only trusted service_role / server functions may mutate membership state.
drop policy if exists "Users can read own membership entitlement"
  on public.user_membership_entitlements;

create policy "Users can read own membership entitlement"
  on public.user_membership_entitlements
  for select
  to authenticated
  using (auth.uid() = user_id);

-- ============================================================================
-- Helper RPC: Resolve effective membership tier for the current authenticated user
-- ============================================================================
create or replace function public.get_current_user_membership()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_row public.user_membership_entitlements%rowtype;
  v_effective_tier text := 'free';
  v_is_active_pro boolean := false;
begin
  if v_user_id is null then
    return jsonb_build_object(
      'userId', null,
      'tier', 'free',
      'effectiveTier', 'free',
      'status', 'active',
      'source', 'default_free',
      'isPro', false,
      'startedAt', now(),
      'expiresAt', null,
      'cancelledAt', null
    );
  end if;

  select *
    into v_row
    from public.user_membership_entitlements
   where user_id = v_user_id;

  if not found then
    return jsonb_build_object(
      'userId', v_user_id,
      'tier', 'free',
      'effectiveTier', 'free',
      'status', 'active',
      'source', 'default_free',
      'isPro', false,
      'startedAt', now(),
      'expiresAt', null,
      'cancelledAt', null
    );
  end if;

  if v_row.tier = 'pro'
     and v_row.status in ('active', 'grace_period')
     and (v_row.expires_at is null or v_row.expires_at > now()) then
    v_effective_tier := 'pro';
    v_is_active_pro := true;
  end if;

  return jsonb_build_object(
    'userId', v_row.user_id,
    'tier', v_row.tier,
    'effectiveTier', v_effective_tier,
    'status', v_row.status,
    'source', v_row.source,
    'isPro', v_is_active_pro,
    'startedAt', v_row.started_at,
    'expiresAt', v_row.expires_at,
    'cancelledAt', v_row.cancelled_at,
    'metadata', coalesce(v_row.metadata, '{}'::jsonb),
    'updatedAt', v_row.updated_at
  );
end;
$$;

grant execute on function public.get_current_user_membership() to authenticated;

-- ============================================================================
-- Helper RPC: Enforce Study Room creation quota & privacy rules on the backend
-- Free: max 1 active Public room, 0 new Private rooms (existing private rooms grandfathered)
-- Pro:  max 5 active rooms (any combination of Public or Private)
-- ============================================================================
create or replace function public.check_user_study_room_creation_quota(
  p_requested_privacy text default 'public'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_membership jsonb;
  v_is_pro boolean := false;
  v_total_active integer := 0;
  v_public_active integer := 0;
begin
  if v_user_id is null then
    return jsonb_build_object(
      'allowed', false,
      'reason', 'auth_required',
      'message', 'Please sign in to create a Study Room.'
    );
  end if;

  v_membership := public.get_current_user_membership();
  v_is_pro := coalesce((v_membership ->> 'isPro')::boolean, false);

  if to_regclass('public.community_study_rooms') is not null then
    execute 'select count(*)::int, count(*) filter (where coalesce(visibility, privacy, ''public'') = ''public'')::int from public.community_study_rooms where created_by = $1 and coalesce(status, ''active'') = ''active'''
      into v_total_active, v_public_active
      using v_user_id;
  end if;

  if not v_is_pro then
    if lower(coalesce(p_requested_privacy, 'public')) = 'private' then
      return jsonb_build_object(
        'allowed', false,
        'reason', 'private_room_requires_pro',
        'tier', 'free',
        'maxAllowed', 1,
        'activeCount', v_total_active,
        'message', 'Private Study Rooms are a ZUSTUDY Pro feature.'
      );
    end if;

    if v_public_active >= 1 then
      return jsonb_build_object(
        'allowed', false,
        'reason', 'free_room_limit_reached',
        'tier', 'free',
        'maxAllowed', 1,
        'activeCount', v_public_active,
        'message', 'Free accounts can create 1 active Public Study Room. Upgrade to Pro to create up to 5 Public or Private rooms.'
      );
    end if;

    return jsonb_build_object(
      'allowed', true,
      'reason', null,
      'tier', 'free',
      'maxAllowed', 1,
      'activeCount', v_public_active
    );
  end if;

  if v_total_active >= 5 then
    return jsonb_build_object(
      'allowed', false,
      'reason', 'pro_room_limit_reached',
      'tier', 'pro',
      'maxAllowed', 5,
      'activeCount', v_total_active,
      'message', 'You have reached the maximum of 5 active Study Rooms for ZUSTUDY Pro.'
    );
  end if;

  return jsonb_build_object(
    'allowed', true,
    'reason', null,
    'tier', 'pro',
    'maxAllowed', 5,
    'activeCount', v_total_active
  );
end;
$$;

grant execute on function public.check_user_study_room_creation_quota(text) to authenticated;

-- ============================================================================
-- Helper RPC: Return entitled topic questions count metadata for current user
-- ============================================================================
create or replace function public.get_entitled_topic_question_limit()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_membership jsonb;
  v_is_pro boolean := false;
begin
  v_membership := public.get_current_user_membership();
  v_is_pro := coalesce((v_membership ->> 'isPro')::boolean, false);
  if v_is_pro then
    return 50;
  end if;
  return 25;
end;
$$;

grant execute on function public.get_entitled_topic_question_limit() to authenticated;
