# Community Database Schema

## Migration Files
- `supabase/migrations/20261107000004_community_circles_and_rooms_schema.sql`
- `supabase/migrations/20261107000005_community_rls_and_realtime.sql`

## Normalized Tables (16 Tables)
1. `public.community_profiles`: Public/semi-public opt-in student identity (`user_id`, `display_name`, `avatar_id`, `bio`, `exam_interests`, `subject_interests`, `visibility`, `is_discoverable`, `allow_friend_requests`, `show_online_presence`).
2. `public.user_blocks`: Directional block relationships (`blocker_id`, `blocked_id`, `reason`), preventing self-blocks via `CHECK (blocker_id <> blocked_id)`.
3. `public.friend_requests`: Peer connection requests (`sender_id`, `recipient_id`, `status`, `message`) with a partial unique index preventing duplicate pending requests.
4. `public.friendships`: Normalized bidirectional friendships (`user_a_id`, `user_b_id`) with canonical ordering `CHECK (user_a_id < user_b_id)`.
5. `public.study_circles`: Academic peer groups (`owner_id`, `name`, `description`, `target_exam`, `subject_tags`, `visibility`, `join_policy`, `max_members`, `group_rules`, `weekly_study_target_minutes`).
6. `public.study_circle_members`: Membership roster and roles (`circle_id`, `user_id`, `role` in `owner|admin|moderator|member`, `status`, `share_goal_contributions`).
7. `public.study_circle_invitations`: Circle invitations (`circle_id`, `inviter_id`, `invitee_id`, `status`).
8. `public.study_circle_join_requests`: Approval queue for `approval_required` circles (`circle_id`, `requester_id`, `status`, `reviewed_by`).
9. `public.study_circle_messages`: Moderated circle text messages (`circle_id`, `sender_id`, `content`, `is_edited`, `is_deleted`, `deleted_by`, `deletion_reason`) with `CHECK (char_length(trim(content)) BETWEEN 1 AND 2000)`.
10. `public.study_circle_goals`: Shared group accountability goals (`circle_id`, `title`, `unit`, `target_value`, `current_value`, `member_contributions`).
11. `public.study_rooms`: Collaborative focus rooms (`host_id`, `circle_id`, `name`, `room_type`, `access_policy`, `max_participants`, `focus_duration_minutes`, `break_duration_minutes`, `is_locked`, `chat_enabled`, `status`).
12. `public.study_room_members`: Room participant roster (`room_id`, `user_id`, `role` in `host|moderator|participant`, `status`, `personal_study_goal`).
13. `public.study_room_sessions`: Authoritative shared timer state (`room_id`, `host_id`, `phase`, `previous_active_phase`, `cycle_number`, `phase_started_at`, `phase_ends_at`, `remaining_ms_when_paused`, `version`).
14. `public.study_room_messages`: Focus room check-in messages (`room_id`, `sender_id`, `content`, `is_deleted`).
15. `public.community_reports`: Confidential abuse reports (`reporter_id`, `target_type`, `target_id`, `reason`, `description`, `status`).
16. `public.community_moderation_actions`: Immutable moderation audit trail (`actor_id`, `target_type`, `target_id`, `action_type`, `reason`).
