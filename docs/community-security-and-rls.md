# Community Security & Row Level Security (RLS)

## RLS Enforcement
All 16 community tables in `supabase/migrations/20261107000005_community_rls_and_realtime.sql` have `ENABLE ROW LEVEL SECURITY` enforced.

## Relationship & Role Helper Functions (`SECURITY DEFINER`)
- `public.is_blocked_between(user_a uuid, user_b uuid)`: Returns `true` if either user has blocked the other.
- `public.are_users_friends(user_a uuid, user_b uuid)`: Verifies accepted friendship using canonical `LEAST`/`GREATEST` ordering.
- `public.is_active_circle_member(target_circle_id uuid, target_user_id uuid)`: Checks active membership in a Study Circle.
- `public.has_circle_role(target_circle_id uuid, target_user_id uuid, allowed_roles text[])`: Verifies whether a member holds `owner`, `admin`, or `moderator` privileges.
- `public.is_joined_room_member(target_room_id uuid, target_user_id uuid)`: Checks active participation in a Focus Room.
- `public.can_control_room_timer(target_room_id uuid, target_user_id uuid)`: Restricts shared timer state transitions to the room host or designated room moderators.

## Privacy & Anti-Abuse Guarantees
- **Private Circle Isolation**: Non-members cannot query `study_circle_messages`, `study_circle_members`, or `study_circle_goals` of private circles.
- **Confidential Abuse Reports**: Regular users can `INSERT` and `SELECT` only their own rows in `community_reports` (`reporter_id = auth.uid()`). Reviewing or listing other users' reports is restricted to trusted moderators/admins.
- **Input Sanitization**: All user-submitted text (`displayName`, `bio`, circle descriptions, chat messages, report descriptions) passes through `sanitizeCommunityText` to strip raw HTML tags (`<script>`, `<img onerror=...>`, etc.) and enforce length bounds.
