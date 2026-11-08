# Study Circles

## Visibility & Join Policies
- **Visibility**:
  - `public`: Discoverable in `/app/community/discover` and `/app/community/circles`.
  - `unlisted`: Accessible via direct link (`/app/community/circles/:circleId`) without appearing in public search.
  - `private`: Restricted strictly to active members and invited students.
- **Join Policies**:
  - `open`: Students can join immediately up to `maxMembers`.
  - `approval_required`: Students submit a join request reviewed by owners, admins, or moderators.
  - `invite_only`: Membership requires an explicit invitation.

## Role & Permission Matrix (`src/features/community/services/circlePermissions.ts`)
| Capability | Owner | Admin | Moderator | Member |
| --- | :---: | :---: | :---: | :---: |
| Edit Circle Details | Yes | Yes | No | No |
| Invite Members | Yes | Yes | Circle Setting | Circle Setting |
| Approve Join Requests | Yes | Yes | Yes | No |
| Remove Lower-Ranked Members | Yes | Yes | Yes | No |
| Manage Admins / Transfer Ownership | Yes | No | No | No |
| Delete / Archive Circle | Yes | No | No | No |
| Manage Shared Group Goals | Yes | Yes | No | No |
| Post Group Messages | Yes | Yes | Yes | Yes |

## Ownerless Circle Prevention
`assertOwnerCanLeaveCircle` prevents a circle owner from leaving an active Study Circle while other members remain unless ownership is first transferred via `transferCircleOwnership`.
