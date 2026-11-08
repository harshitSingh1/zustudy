# Friend & Study Partner Connection System

## Connection States
Every student pair has a deterministic connection state computed by `communityRepository.getConnectionState(viewerId, targetUserId)`:
- `none`: No active friendship, pending request, or block.
- `pending_outgoing`: Viewer sent a pending friend request to target.
- `pending_incoming`: Target sent a pending friend request to viewer.
- `accepted`: Confirmed bidirectional study friendship.
- `declined` / `cancelled`: Historical request state.
- `blocked`: Interaction blocked in either direction.

## Enforcement Rules
1. **Self-Request Prevention**: `senderId === recipientId` is rejected both in TypeScript and via PostgreSQL `CHECK (sender_id <> recipient_id)`.
2. **Duplicate Pending Prevention**: A partial unique index on `LEAST(sender_id, recipient_id), GREATEST(sender_id, recipient_id) WHERE status = 'pending'` prevents duplicate or simultaneous cross-requests.
3. **Privacy Preferences**: Students can set `allowFriendRequests` to `everyone`, `circle_members`, or `nobody`.
4. **Block Cascade**: Blocking a user immediately removes any existing friendship, cancels pending friend requests in both directions, and cancels pending circle invitations between the two users.
