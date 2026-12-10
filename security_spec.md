# Rimline Firestore Security Specification (Phase 0)

## 1. Data Invariants

1. **Strict Owner Isolation**: Every document in `/users/{userId}` and its subcollections (`workoutLogs`, `shootingLogs`, `metricLogs`, `recoveryLogs`) belongs strictly to `userId == request.auth.uid` and stores `ownerId == request.auth.uid`. No cross-user reads or writes are permitted.
2. **Master Gate Parent Existence**: Subcollection records (`workoutLogs`, `shootingLogs`, `metricLogs`, `recoveryLogs`) may only be created, read, or deleted if the parent `/users/{userId}` document exists.
3. **Verified Email Mandate**: All write operations require `request.auth.token.email_verified == true`.
4. **No PII in Firestore**: Email, phone, and address are never persisted in `/users/{userId}`; authentication identity remains solely inside Firebase Auth.
5. **Immutable Audit Fields & Server Timestamps**: `ownerId` and `createdAt` are immutable after creation; `createdAt == request.time` on create and `updatedAt == request.time` on profile create/update.
6. **Strict Schema & Bounds**: Every string validates `.size()` and regex where applicable; every numeric field enforces physiological bounds; no extra shadow fields are allowed (`keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update).

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Cross-User Profile Read**: User B attempts `get` on `/users/userA`. Expected: `PERMISSION_DENIED`.
2. **OwnerId Spoofing on Create**: User A writes `/users/userA/workoutLogs/log1` with `ownerId: "userB"`. Expected: `PERMISSION_DENIED`.
3. **Shadow Field Injection on Profile Create**: User A writes `/users/userA` with extra key `isAdmin: true`. Expected: `PERMISSION_DENIED`.
4. **Unverified Email Write**: Authenticated user with `email_verified: false` writes `/users/userA`. Expected: `PERMISSION_DENIED`.
5. **Client-Forged Timestamp**: User A writes `/users/userA/metricLogs/m1` with a past client timestamp instead of `request.time`. Expected: `PERMISSION_DENIED`.
6. **Orphaned Subcollection Write**: User A writes `/users/userA/workoutLogs/w1` when `/users/userA` does not exist. Expected: `PERMISSION_DENIED`.
7. **Immutable Field Tampering**: User A updates `/users/userA` attempting to alter `ownerId` or `createdAt`. Expected: `PERMISSION_DENIED`.
8. **Path ID Poisoning**: User A writes `/users/userA/workoutLogs/../../../evil$id` or >128 char ID. Expected: `PERMISSION_DENIED`.
9. **Value Poisoning on Update**: User A updates `/users/userA` with `heightCm: 9999` or `injurySite: "invalid_site"`. Expected: `PERMISSION_DENIED`.
10. **Oversized Note String (Denial of Wallet)**: User A writes `/users/userA/workoutLogs/w2` with `notes` of 10,000 chars (>500 max). Expected: `PERMISSION_DENIED`.
11. **Invalid Shot Ratio**: User A writes `/users/userA/shootingLogs/s1` with `totalMade > totalAtt` or `totalAtt == 0`. Expected: `PERMISSION_DENIED`.
12. **Blanket List Scraping**: User B attempts `list` on `/users/userA/recoveryLogs`. Expected: `PERMISSION_DENIED`.
