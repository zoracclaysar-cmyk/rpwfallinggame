# Falling Game RPW — Security Specification

## 1. Data Invariants
1. **PII Isolation**: User email addresses and privacy shield preferences live exclusively in `/users/{userId}`, readable and writable only by `request.auth.uid == userId`. `/profiles/{userId}` contains zero email, phone, real-name, or address fields.
2. **Owner Integrity**: A user can only create or update their own `/users/{userId}` or `/profiles/{userId}` document (`ownerId == request.auth.uid`). `ownerId` and `createdAt` are immutable after creation.
3. **Discoverability Gate**: `/profiles` list queries are enforced server-side with `resource.data.discoverable == true`. Users who hide their profile cannot be scraped.
4. **Interaction Integrity**: A user can only create `/likes` with `fromUid == request.auth.uid` and `toUid != request.auth.uid`, and the target profile must exist.
5. **Match Membership Gate**: Messages under `/matches/{matchId}/messages/{messageId}` require `get()` on the parent `/matches/{matchId}` document proving `request.auth.uid` is `userA` or `userB`.
6. **Temporal Integrity**: `createdAt` and `updatedAt` fields must equal `request.time` on write.
7. **Strict Keys & Size Bounds**: Every document enforces `hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update, and explicit `.size()` checks on every string.

## 2. The Dirty Dozen Payloads (Expected: PERMISSION_DENIED)
1. **Read another user's private `/users/{otherId}`**: Attempt to read PII (`email`) owned by another UID.
2. **Write shadow field to `/users/{uid}`**: Add `isAdmin: true` on account creation.
3. **Inject PII email field into `/profiles/{uid}`**: Attempt to publish `email` onto the public RPW profile.
4. **Spoof `ownerId` on `/profiles/{uid}`**: Create profile with `ownerId: "victimUid"`.
5. **Oversized `bio` poisoning**: Submit a 5,000-character bio exceeding the 320-character limit.
6. **Invalid ID poisoning**: Create `/profiles/bad$id%20name` violating `^[a-zA-Z0-9_\-]+$`.
7. **Forged `createdAt` timestamp**: Provide a backdated client timestamp instead of `request.time`.
8. **Self-like interaction**: Create `/likes/{uid}_{uid}` with `fromUid == toUid`.
9. **Spoofed like sender**: Create `/likes` with `fromUid: "otherUser"`.
10. **Non-member message read**: List `/matches/{otherMatchId}/messages` when not `userA` or `userB`.
11. **Message impersonation**: Create a message inside a match with `senderId` set to the other participant.
12. **Mutate immutable match participants**: Update `/matches/{matchId}` changing `userA` or `userB`.
