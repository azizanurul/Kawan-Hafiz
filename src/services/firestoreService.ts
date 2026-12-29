import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { deleteUser, User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  AvatarId,
  BadgeId,
  ChildProfile,
  CrownId,
  LearnStep,
  MurajaahScheduleRecord,
  SetoranRating,
  SetoranRecord,
  SurahProgressRecord,
  UserAccountDoc,
  UserSettings,
} from '../types';
import {
  BLUEPRINT_LIMITS,
  CROWN_TIERS,
  JUZ30_MAX,
  JUZ30_MIN,
  MURAJAAH_INTERVALS_DAYS,
} from '../constants/game';

const VALID_AVATARS: AvatarId[] = ['hafiz', 'hana', 'rafi', 'salma', 'bima', 'naya'];
const VALID_STEPS: LearnStep[] = ['kenalan', 'dengar', 'pahami', 'murajaah', 'setor'];
const VALID_BADGES: BadgeId[] = [
  'telinga_cermat',
  'sahabat_makna',
  'penyusun_ayat',
  'rajin_murajaah',
  'hafal_surah',
];
const VALID_CROWNS: CrownId[] = ['perunggu', 'perak', 'emas', 'permata', 'juz30'];

export function sanitizeNickname(raw: string): string {
  const cleaned = raw.replace(/\s+/g, ' ').trim();
  return cleaned.slice(0, BLUEPRINT_LIMITS.NICKNAME_MAX);
}

export function sanitizeNote(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().slice(0, BLUEPRINT_LIMITS.NOTE_MAX);
}

export function makeSafeProfileId(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `anak_${Date.now().toString(36)}_${rand}`;
}

export function makeSafeSetoranId(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `setor_${Date.now().toString(36)}_${rand}`;
}

export function computeEarnedCrowns(
  progressMap: Record<number, SurahProgressRecord>,
  existing: CrownId[]
): CrownId[] {
  const earned = new Set<CrownId>(existing.filter((c) => VALID_CROWNS.includes(c)));
  for (const tier of CROWN_TIERS) {
    let allComplete = true;
    for (let s = tier.start; s <= tier.end; s++) {
      const p = progressMap[s];
      if (!p || !(p.status === 'lancar' || (p.dengarDone && p.pahamiDone && p.murajaahDone))) {
        allComplete = false;
        break;
      }
    }
    if (allComplete) {
      earned.add(tier.id);
    }
  }
  if (
    earned.has('perunggu') &&
    earned.has('perak') &&
    earned.has('emas') &&
    earned.has('permata')
  ) {
    earned.add('juz30');
  }
  return Array.from(earned).slice(0, 5);
}

export async function getUserAccount(uid: string): Promise<UserAccountDoc | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as UserAccountDoc;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function ensureUserAccount(
  uid: string,
  consentAccepted: boolean,
  settings: UserSettings,
  activeProfileId: string
): Promise<UserAccountDoc> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      const data = existing.data() as UserAccountDoc;
      return data;
    }
    const payload: UserAccountDoc = {
      ownerUid: uid,
      consentAccepted: Boolean(consentAccepted),
      consentAtMs: Date.now(),
      nightMode: settings.nightMode,
      fontScale: settings.fontScale,
      reduceMotion: settings.reduceMotion,
      defaultQari: settings.defaultQari,
      activeProfileId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, payload);
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserSettings(
  uid: string,
  settings: Partial<UserSettings> & { activeProfileId?: string }
): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  try {
    const updateData: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (typeof settings.nightMode === 'boolean') updateData.nightMode = settings.nightMode;
    if (settings.fontScale) updateData.fontScale = settings.fontScale;
    if (typeof settings.reduceMotion === 'boolean') updateData.reduceMotion = settings.reduceMotion;
    if (settings.defaultQari) updateData.defaultQari = settings.defaultQari;
    if (settings.activeProfileId && BLUEPRINT_LIMITS.ID_PATTERN.test(settings.activeProfileId)) {
      updateData.activeProfileId = settings.activeProfileId;
    }
    await updateDoc(ref, updateData);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function listChildProfiles(uid: string): Promise<ChildProfile[]> {
  const path = `users/${uid}/profiles`;
  try {
    const q = query(
      collection(db, 'users', uid, 'profiles'),
      where('ownerUid', '==', uid),
      limit(12)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<ChildProfile, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createChildProfile(
  uid: string,
  nickname: string,
  avatarId: AvatarId,
  forcedId?: string
): Promise<ChildProfile> {
  const safeName = sanitizeNickname(nickname);
  if (safeName.length < BLUEPRINT_LIMITS.NICKNAME_MIN) {
    throw new Error('Nickname minimal 2 huruf.');
  }
  const safeAvatar: AvatarId = VALID_AVATARS.includes(avatarId) ? avatarId : 'hafiz';
  const id = forcedId && BLUEPRINT_LIMITS.ID_PATTERN.test(forcedId) ? forcedId : makeSafeProfileId();
  const path = `users/${uid}/profiles/${id}`;

  const docData = {
    ownerUid: uid,
    nickname: safeName,
    avatarId: safeAvatar,
    lastSurah: JUZ30_MAX,
    lastAyah: 1,
    lastStep: 'kenalan' as LearnStep,
    badges: [] as BadgeId[],
    crowns: [] as CrownId[],
    totalSessions: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', uid, 'profiles', id), docData);
    return { ...docData, id };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateChildProfileFields(
  uid: string,
  profileId: string,
  updates: Partial<
    Pick<
      ChildProfile,
      'nickname' | 'avatarId' | 'lastSurah' | 'lastAyah' | 'lastStep' | 'badges' | 'crowns' | 'totalSessions'
    >
  >
): Promise<void> {
  const path = `users/${uid}/profiles/${profileId}`;
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };

  if (updates.nickname !== undefined) {
    const clean = sanitizeNickname(updates.nickname);
    if (clean.length >= BLUEPRINT_LIMITS.NICKNAME_MIN) payload.nickname = clean;
  }
  if (updates.avatarId && VALID_AVATARS.includes(updates.avatarId)) {
    payload.avatarId = updates.avatarId;
  }
  if (
    typeof updates.lastSurah === 'number' &&
    updates.lastSurah >= JUZ30_MIN &&
    updates.lastSurah <= JUZ30_MAX
  ) {
    payload.lastSurah = Math.floor(updates.lastSurah);
  }
  if (typeof updates.lastAyah === 'number' && updates.lastAyah >= 1 && updates.lastAyah <= 60) {
    payload.lastAyah = Math.floor(updates.lastAyah);
  }
  if (updates.lastStep && VALID_STEPS.includes(updates.lastStep)) {
    payload.lastStep = updates.lastStep;
  }
  if (Array.isArray(updates.badges)) {
    payload.badges = Array.from(new Set(updates.badges.filter((b) => VALID_BADGES.includes(b)))).slice(
      0,
      10
    );
  }
  if (Array.isArray(updates.crowns)) {
    payload.crowns = Array.from(new Set(updates.crowns.filter((c) => VALID_CROWNS.includes(c)))).slice(
      0,
      10
    );
  }
  if (typeof updates.totalSessions === 'number' && updates.totalSessions >= 0) {
    payload.totalSessions = Math.floor(updates.totalSessions);
  }

  try {
    await updateDoc(doc(db, 'users', uid, 'profiles', profileId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function listProfileProgress(
  uid: string,
  profileId: string
): Promise<Record<number, SurahProgressRecord>> {
  const path = `users/${uid}/profiles/${profileId}/surahProgress`;
  try {
    const q = query(
      collection(db, 'users', uid, 'profiles', profileId, 'surahProgress'),
      where('ownerUid', '==', uid),
      limit(45)
    );
    const snap = await getDocs(q);
    const map: Record<number, SurahProgressRecord> = {};
    snap.docs.forEach((d) => {
      const data = d.data() as SurahProgressRecord;
      map[data.surahNumber] = data;
    });
    return map;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveSurahProgress(
  uid: string,
  profileId: string,
  record: Omit<SurahProgressRecord, 'ownerUid' | 'profileId' | 'updatedAt'>
): Promise<void> {
  const docId = String(record.surahNumber);
  const path = `users/${uid}/profiles/${profileId}/surahProgress/${docId}`;
  const ref = doc(db, 'users', uid, 'profiles', profileId, 'surahProgress', docId);
  const payload = {
    surahNumber: record.surahNumber,
    ownerUid: uid,
    profileId,
    kenalanDone: Boolean(record.kenalanDone),
    dengarDone: Boolean(record.dengarDone),
    pahamiDone: Boolean(record.pahamiDone),
    murajaahDone: Boolean(record.murajaahDone),
    setorDone: Boolean(record.setorDone),
    status: record.status,
    lastAyah: Math.max(1, Math.min(60, Math.floor(record.lastAyah || 1))),
    bestScore: Math.max(0, Math.min(100, Math.floor(record.bestScore || 0))),
    updatedAt: serverTimestamp(),
  };

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      const { ownerUid: _o, profileId: _p, surahNumber: _s, ...updateFields } = payload;
      await updateDoc(ref, updateFields);
    } else {
      await setDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listProfileMurajaah(
  uid: string,
  profileId: string
): Promise<Record<number, MurajaahScheduleRecord>> {
  const path = `users/${uid}/profiles/${profileId}/murajaah`;
  try {
    const q = query(
      collection(db, 'users', uid, 'profiles', profileId, 'murajaah'),
      where('ownerUid', '==', uid),
      limit(45)
    );
    const snap = await getDocs(q);
    const map: Record<number, MurajaahScheduleRecord> = {};
    snap.docs.forEach((d) => {
      const data = d.data() as MurajaahScheduleRecord;
      map[data.surahNumber] = data;
    });
    return map;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function recordMurajaahOutcome(
  uid: string,
  profileId: string,
  surahNumber: number,
  isCorrect: boolean,
  current?: MurajaahScheduleRecord
): Promise<MurajaahScheduleRecord> {
  const nextStage = isCorrect
    ? Math.min(MURAJAAH_INTERVALS_DAYS.length - 1, current ? current.stage + 1 : 0)
    : 0; // If wrong, reset to day 1 (stage 0)!
  const days = MURAJAAH_INTERVALS_DAYS[nextStage];
  const nextReviewAtMs = Date.now() + days * 24 * 60 * 60 * 1000;
  const totalReviews = (current?.totalReviews ?? 0) + 1;

  const docId = String(surahNumber);
  const path = `users/${uid}/profiles/${profileId}/murajaah/${docId}`;
  const ref = doc(db, 'users', uid, 'profiles', profileId, 'murajaah', docId);

  const fullPayload = {
    surahNumber,
    ownerUid: uid,
    profileId,
    stage: nextStage,
    nextReviewAtMs,
    lastResult: isCorrect ? ('benar' as const) : ('ulangi' as const),
    totalReviews,
    updatedAt: serverTimestamp(),
  };

  try {
    if (current) {
      const { ownerUid: _o, profileId: _p, surahNumber: _s, ...updateFields } = fullPayload;
      await updateDoc(ref, updateFields);
    } else {
      await setDoc(ref, fullPayload);
    }
    return fullPayload;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listProfileSetoran(
  uid: string,
  profileId: string
): Promise<SetoranRecord[]> {
  const path = `users/${uid}/profiles/${profileId}/setoran`;
  try {
    const q = query(
      collection(db, 'users', uid, 'profiles', profileId, 'setoran'),
      where('ownerUid', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ ...(d.data() as Omit<SetoranRecord, 'id'>), id: d.id }))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addSetoranRecord(
  uid: string,
  profileId: string,
  surahNumber: number,
  ayahRange: string,
  rating: SetoranRating,
  note: string
): Promise<SetoranRecord> {
  const id = makeSafeSetoranId();
  const path = `users/${uid}/profiles/${profileId}/setoran/${id}`;
  const payload = {
    ownerUid: uid,
    profileId,
    surahNumber,
    ayahRange: ayahRange.trim().slice(0, BLUEPRINT_LIMITS.AYAH_RANGE_MAX),
    rating,
    note: sanitizeNote(note),
    createdAtMs: Date.now(),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', uid, 'profiles', profileId, 'setoran', id), payload);
    return { ...payload, id };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

/**
 * Deletes a child profile and all of its subcollection documents cleanly.
 */
export async function deleteChildProfileData(uid: string, profileId: string): Promise<void> {
  const subcollections = ['surahProgress', 'murajaah', 'setoran'] as const;
  for (const sub of subcollections) {
    const path = `users/${uid}/profiles/${profileId}/${sub}`;
    try {
      const q = query(
        collection(db, 'users', uid, 'profiles', profileId, sub),
        where('ownerUid', '==', uid),
        limit(100)
      );
      const snap = await getDocs(q);
      if (!snap.empty) {
        const batch = writeBatch(db);
        snap.docs.forEach((d) => batch.delete(d.ref));
        await batch.commit();
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }
  const profilePath = `users/${uid}/profiles/${profileId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'profiles', profileId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, profilePath);
  }
}

/**
 * Deletes all Firestore data for the signed-in account and removes the Auth user.
 */
export async function deleteEntireAccount(user: User): Promise<void> {
  const uid = user.uid;
  const profiles = await listChildProfiles(uid);
  for (const profile of profiles) {
    await deleteChildProfileData(uid, profile.id);
  }
  const userPath = `users/${uid}`;
  try {
    await deleteDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, userPath);
  }
  await deleteUser(user);
}
