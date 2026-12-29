# Security Spec — Kawan Hafiz Firestore Rules (Phase 0 TDD)

## 1. Data Invariants
1. **Strict Ownership Isolation**: Every document inside `/users/{userId}` and its subcollections (`profiles`, `surahProgress`, `murajaah`, `setoran`) may ONLY be read, listed, created, updated, or deleted by the authenticated, email-verified user whose `request.auth.uid == userId` AND whose document `ownerUid == request.auth.uid`.
2. **Parent Existence Gate**: Subcollection documents (`surahProgress`, `murajaah`, `setoran`) must reference an existing parent profile document owned by `request.auth.uid`, and `profileId` must match the path parameter `{profileId}`.
3. **Minimal Child Data (No PII)**: Child profiles only store `nickname` (2–24 chars), `avatarId` enum, and learning progress—no full name, photo URL, address, birth date, or audio recordings.
4. **Strict Keys & Immutable Ownership**: `ownerUid`, `profileId`, `surahNumber`, and `createdAt` cannot be modified after creation. Unknown shadow fields are rejected via `hasOnly()`.
5. **Bounded Arrays & Numbers**: `badges` and `crowns` are capped at `<= 10` elements; `surahNumber` / `lastSurah` are constrained to `78..114`; `stage` is `0..4`.
6. **Temporal Integrity**: `createdAt` and `updatedAt` must equal `request.time`.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Cross-user read**: Authenticated user `uid_B` reads `/users/uid_A/profiles/anak_1`.
2. **Cross-user list**: Authenticated user `uid_B` queries `/users/uid_A/profiles`.
3. **Unverified email write**: User with `email_verified: false` creates `/users/uid_A`.
4. **Spoofed ownerUid**: User `uid_A` creates profile with `ownerUid: "uid_B"`.
5. **Shadow field on create**: User `uid_A` creates profile with extra field `isAdmin: true`.
6. **Shadow field on update**: User `uid_A` updates profile adding `fullName: "Secret"`.
7. **ID poisoning**: User `uid_A` writes `/users/uid_A/profiles/bad$id!with*spaces` or >128 chars.
8. **Out-of-range surah**: User `uid_A` sets `lastSurah: 1` or `surahNumber: 200` (outside Juz 30 `78..114`).
9. **Oversized nickname**: User `uid_A` sets `nickname` with 100 characters (`> 24`).
10. **Client-forged timestamp**: User `uid_A` creates setoran with `createdAt: "2020-01-01"` instead of `serverTimestamp()`.
11. **Oversized note payload**: User `uid_A` writes setoran `note` with 5000 characters (`> 300`).
12. **Mutate immutable field**: User `uid_A` updates `ownerUid` or `createdAt` on an existing `setoran` document.
