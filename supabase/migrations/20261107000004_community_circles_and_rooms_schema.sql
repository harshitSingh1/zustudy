-- =============================================================================
-- ZUSTUDY — Migration 004: Student Community, Study Circles & Collaborative
--                          Focus Rooms Schema (Prompt 23)
-- Timestamp: 2026-11-07
-- Purpose: Creates normalized tables, constraints, and indexes for:
--   - Privacy-first Community Profiles (`community_profiles`)
--   - Friend Requests, Canonical Friendships & User Blocks
--   - Study Circles, Role-Based Memberships, Invitations, Join Requests,
--     Moderated Messages & Group Goals
--   - Collaborative Focus Rooms, Room Members, Authoritative Timestamp Sessions
--     & Room Messages
--   - Abuse Reports & Moderation Audit Trail
-- =============================================================================

BEGIN;

-- 1. Privacy-Conscious Community Profiles (Separate from private academic_profiles)
CREATE TABLE IF NOT EXISTS public.community_profiles (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL CHECK (char_length(display_name) BETWEEN 2 AND 80),
  avatar_id TEXT,
  bio TEXT CHECK (bio IS NULL OR char_length(bio) <= 280),
  exam_interests TEXT[] NOT NULL DEFAULT '{}',
  subject_interests TEXT[] NOT NULL DEFAULT '{}',
  study_goals_summary TEXT CHECK (study_goals_summary IS NULL OR char_length(study_goals_summary) <= 200),
  preferred_language TEXT NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'hi', 'hinglish')),
  study_availability TEXT CHECK (study_availability IS NULL OR char_length(study_availability) <= 120),
  visibility TEXT NOT NULL DEFAULT 'members_only' CHECK (visibility IN ('opt_out', 'friends_only', 'members_only')),
  is_discoverable BOOLEAN NOT NULL DEFAULT false,
  allow_friend_requests TEXT NOT NULL DEFAULT 'everyone' CHECK (allow_friend_requests IN ('everyone', 'circle_members', 'nobody')),
  show_online_presence BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_community_profiles_discoverable
  ON public.community_profiles(is_discoverable, visibility);

-- 2. User Blocks (Enforced server-side across friends, invitations, and discovery)
CREATE TABLE IF NOT EXISTS public.user_blocks (
  blocker_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  blocked_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (blocker_id, blocked_id),
  CONSTRAINT chk_no_self_block CHECK (blocker_id <> blocked_id)
);

CREATE INDEX IF NOT EXISTS idx_user_blocks_blocked
  ON public.user_blocks(blocked_id);

-- 3. Friend Requests & Canonical Friendships
CREATE TABLE IF NOT EXISTS public.friend_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  recipient_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined', 'cancelled')),
  message TEXT CHECK (message IS NULL OR char_length(message) <= 200),
  responded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_no_self_friend_request CHECK (sender_id <> recipient_id)
);

-- Prevent duplicate active pending requests between the same two users
CREATE UNIQUE INDEX IF NOT EXISTS idx_friend_requests_unique_pending_pair
  ON public.friend_requests (
    LEAST(sender_id, recipient_id),
    GREATEST(sender_id, recipient_id)
  )
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS idx_friend_requests_recipient_status
  ON public.friend_requests(recipient_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_friend_requests_sender_status
  ON public.friend_requests(sender_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS public.friendships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_a_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  user_b_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_canonical_friendship_order CHECK (user_a_id < user_b_id),
  UNIQUE (user_a_id, user_b_id)
);

CREATE INDEX IF NOT EXISTS idx_friendships_user_a ON public.friendships(user_a_id);
CREATE INDEX IF NOT EXISTS idx_friendships_user_b ON public.friendships(user_b_id);

-- 4. Study Circles & Role-Based Memberships
CREATE TABLE IF NOT EXISTS public.study_circles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 3 AND 90),
  description TEXT NOT NULL DEFAULT '' CHECK (char_length(description) <= 600),
  avatar_key TEXT NOT NULL DEFAULT 'cyan',
  target_exam TEXT,
  subject_tags TEXT[] NOT NULL DEFAULT '{}',
  preferred_language TEXT NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'hi', 'hinglish')),
  study_objective TEXT CHECK (study_objective IS NULL OR char_length(study_objective) <= 240),
  visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'private', 'unlisted')),
  join_policy TEXT NOT NULL DEFAULT 'open' CHECK (join_policy IN ('open', 'approval_required', 'invite_only')),
  max_members INTEGER NOT NULL DEFAULT 50 CHECK (max_members BETWEEN 2 AND 500),
  group_rules TEXT CHECK (group_rules IS NULL OR char_length(group_rules) <= 800),
  weekly_study_target_minutes INTEGER CHECK (weekly_study_target_minutes IS NULL OR weekly_study_target_minutes > 0),
  meeting_schedule TEXT CHECK (meeting_schedule IS NULL OR char_length(meeting_schedule) <= 160),
  allow_member_invites BOOLEAN NOT NULL DEFAULT true,
  is_archived BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_study_circles_discovery
  ON public.study_circles(visibility, is_archived, created_at DESC);

CREATE TABLE IF NOT EXISTS public.study_circle_members (
  circle_id UUID NOT NULL REFERENCES public.study_circles(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'moderator', 'member')),
  status TEXT NOT NULL DEFAULT 'active' CONSTRAINT study_circle_members_status_check CHECK (status IN ('active', 'restricted', 'removed')),
  share_goal_contributions BOOLEAN NOT NULL DEFAULT false,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (circle_id, user_id)
);

-- Guarantee at most one active owner row per circle
CREATE UNIQUE INDEX IF NOT EXISTS idx_study_circle_single_active_owner
  ON public.study_circle_members(circle_id)
  WHERE role = 'owner' AND status = 'active';

CREATE INDEX IF NOT EXISTS idx_study_circle_members_user
  ON public.study_circle_members(user_id, status);

CREATE TABLE IF NOT EXISTS public.study_circle_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  circle_id UUID NOT NULL REFERENCES public.study_circles(id) ON DELETE CASCADE,
  inviter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  invitee_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined', 'cancelled', 'expired')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  responded_at TIMESTAMPTZ,
  CONSTRAINT chk_no_self_circle_invite CHECK (inviter_id <> invitee_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_study_circle_invitations_pending
  ON public.study_circle_invitations(circle_id, invitee_id)
  WHERE status = 'pending';

CREATE TABLE IF NOT EXISTS public.study_circle_join_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  circle_id UUID NOT NULL REFERENCES public.study_circles(id) ON DELETE CASCADE,
  requester_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  note TEXT CHECK (note IS NULL OR char_length(note) <= 240),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled')),
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_study_circle_join_requests_pending
  ON public.study_circle_join_requests(circle_id, requester_id)
  WHERE status = 'pending';

-- 5. Study Circle Group Discussions & Shared Accountability Goals
CREATE TABLE IF NOT EXISTS public.study_circle_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  circle_id UUID NOT NULL REFERENCES public.study_circles(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL CHECK (char_length(content) BETWEEN 1 AND 2000),
  is_edited BOOLEAN NOT NULL DEFAULT false,
  edited_at TIMESTAMPTZ,
  is_deleted BOOLEAN NOT NULL DEFAULT false,
  deleted_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  deletion_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_study_circle_messages_pagination
  ON public.study_circle_messages(circle_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.study_circle_goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  circle_id UUID NOT NULL REFERENCES public.study_circles(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 3 AND 140),
  description TEXT CHECK (description IS NULL OR char_length(description) <= 400),
  unit TEXT NOT NULL DEFAULT 'sessions' CHECK (unit IN ('sessions', 'minutes', 'questions', 'topics', 'days')),
  target_value INTEGER NOT NULL CHECK (target_value > 0),
  current_value INTEGER NOT NULL DEFAULT 0 CHECK (current_value >= 0),
  deadline_date TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'archived')),
  member_contributions JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_study_circle_goals_circle
  ON public.study_circle_goals(circle_id, status, created_at DESC);

-- 6. Collaborative Focus Rooms & Authoritative Timestamp Sessions
CREATE TABLE IF NOT EXISTS public.study_rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  host_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  circle_id UUID REFERENCES public.study_circles(id) ON DELETE SET NULL,
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 3 AND 90),
  description TEXT NOT NULL DEFAULT '' CHECK (char_length(description) <= 400),
  subject_or_exam TEXT,
  room_type TEXT NOT NULL DEFAULT 'public' CHECK (room_type IN ('public', 'private', 'circle', 'scheduled')),
  access_policy TEXT NOT NULL DEFAULT 'open' CHECK (access_policy IN ('open', 'invite_only', 'circle_members')),
  max_participants INTEGER NOT NULL DEFAULT 25 CHECK (max_participants BETWEEN 2 AND 100),
  session_duration_minutes INTEGER NOT NULL DEFAULT 50 CHECK (session_duration_minutes BETWEEN 5 AND 240),
  focus_duration_minutes INTEGER NOT NULL DEFAULT 25 CHECK (focus_duration_minutes BETWEEN 5 AND 180),
  break_duration_minutes INTEGER NOT NULL DEFAULT 5 CHECK (break_duration_minutes BETWEEN 1 AND 60),
  scheduled_start_at TIMESTAMPTZ,
  room_rules TEXT CHECK (room_rules IS NULL OR char_length(room_rules) <= 500),
  is_locked BOOLEAN NOT NULL DEFAULT false,
  chat_enabled BOOLEAN NOT NULL DEFAULT true,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('scheduled', 'active', 'ended', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_study_rooms_discovery
  ON public.study_rooms(status, room_type, created_at DESC);

CREATE TABLE IF NOT EXISTS public.study_room_members (
  room_id UUID NOT NULL REFERENCES public.study_rooms(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'participant' CHECK (role IN ('host', 'moderator', 'participant')),
  status TEXT NOT NULL DEFAULT 'joined' CONSTRAINT study_room_members_status_check CHECK (status IN ('joined', 'left', 'removed')),
  personal_study_goal TEXT CHECK (personal_study_goal IS NULL OR char_length(personal_study_goal) <= 120),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  left_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (room_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_study_room_members_active
  ON public.study_room_members(room_id, status);

CREATE TABLE IF NOT EXISTS public.study_room_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL UNIQUE REFERENCES public.study_rooms(id) ON DELETE CASCADE,
  host_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  phase TEXT NOT NULL DEFAULT 'idle' CHECK (phase IN ('idle', 'focus', 'break', 'paused', 'completed')),
  previous_active_phase TEXT CHECK (previous_active_phase IS NULL OR previous_active_phase IN ('focus', 'break')),
  cycle_number INTEGER NOT NULL DEFAULT 1 CHECK (cycle_number >= 1),
  phase_started_at TIMESTAMPTZ,
  phase_ends_at TIMESTAMPTZ,
  remaining_ms_when_paused BIGINT CHECK (remaining_ms_when_paused IS NULL OR remaining_ms_when_paused >= 0),
  focus_duration_minutes INTEGER NOT NULL DEFAULT 25 CHECK (focus_duration_minutes BETWEEN 5 AND 180),
  break_duration_minutes INTEGER NOT NULL DEFAULT 5 CHECK (break_duration_minutes BETWEEN 1 AND 60),
  status TEXT NOT NULL DEFAULT 'idle' CHECK (status IN ('idle', 'running', 'paused', 'completed')),
  version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.study_room_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES public.study_rooms(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL CHECK (char_length(content) BETWEEN 1 AND 1500),
  is_deleted BOOLEAN NOT NULL DEFAULT false,
  deleted_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_study_room_messages_pagination
  ON public.study_room_messages(room_id, created_at DESC);

-- 7. Abuse Reports & Moderation Audit Trail
CREATE TABLE IF NOT EXISTS public.community_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_type TEXT NOT NULL CHECK (target_type IN ('profile', 'circle', 'message', 'room', 'participant')),
  target_id TEXT NOT NULL,
  reason TEXT NOT NULL CHECK (reason IN ('spam', 'harassment', 'inappropriate_content', 'impersonation', 'suspicious_activity', 'other')),
  description TEXT CHECK (description IS NULL OR char_length(description) <= 600),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'dismissed', 'action_taken')),
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  moderator_notes TEXT,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_community_reports_status
  ON public.community_reports(status, created_at DESC);

CREATE TABLE IF NOT EXISTS public.community_moderation_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  target_type TEXT NOT NULL CHECK (target_type IN ('profile', 'circle', 'message', 'room', 'participant', 'report')),
  target_id TEXT NOT NULL,
  action_type TEXT NOT NULL CHECK (action_type IN ('hide_message', 'remove_member', 'restrict_member', 'lock_room', 'resolve_report', 'dismiss_report')),
  reason TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMIT;
