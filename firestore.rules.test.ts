/**
 * Security Rules Verification Checklist (Dirty Dozen)
 * Run with @firebase/rules-unit-testing against the Firestore Emulator.
 */
export const DIRTY_DOZEN_CASES = [
  { id: 1, name: 'Cross-user read on profile', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Cross-user list on profiles', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Unverified email create on /users/{uid}', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Spoofed ownerUid on ChildProfile', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Shadow field isAdmin on create', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Shadow field fullName on update', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Invalid ID with special chars / >128 chars', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Out-of-range surahNumber (outside 78..114)', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Oversized nickname (>24 chars)', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Client-forged createdAt timestamp', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Oversized setoran note (>300 chars)', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Mutate immutable setoran document', expected: 'PERMISSION_DENIED' },
] as const;
