# Community Safety, Blocking & Moderation

## Blocking (`user_blocks`)
- Students can block any peer from discovery, friend lists, or safety settings.
- Blocking immediately:
  1. Removes any existing friendship.
  2. Cancels pending friend requests in both directions.
  3. Cancels pending Study Circle invitations between the users.
  4. Hides messages from the blocked user in circles and focus rooms.
  5. Prevents future friend requests or circle invites in either direction.

## Abuse Reporting (`community_reports`)
- Students can report a `profile`, `circle`, `message`, `room`, or `participant`.
- Supported reasons: `spam`, `harassment`, `inappropriate_content`, `impersonation`, `suspicious_activity`, `other`.
- Reports are confidential: reporters can view their own submitted reports (`listMyReports`), while `listModerationQueue` and `reviewReport` require `isAdminOrModerator: true`.

## Moderation Audit Trail (`community_moderation_actions`)
- Every moderator message removal, member removal, room lock/unlock, or report resolution appends an immutable audit record in `community_moderation_actions`.
