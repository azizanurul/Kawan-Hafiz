import { useCallback, useEffect, useState } from 'react';
import {
  isSignInWithEmailLink,
  onAuthStateChanged,
  signInWithEmailLink,
  signOut,
  User,
} from 'firebase/auth';
import {
  Award,
  BookOpen,
  Gamepad2,
  Map as MapIcon,
  Settings2,
} from 'lucide-react';
import { auth } from './firebase';
import {
  AvatarId,
  BadgeId,
  ChildProfile,
  LearnStep,
  MainTab,
  MurajaahGameMode,
  MurajaahScheduleRecord,
  QariId,
  SetoranRating,
  SetoranRecord,
  SurahProgressRecord,
  SurahSummary,
  UserSettings,
} from './types';
import {
  FONT_SCALES,
  JUZ30_MAX,
  LOCAL_GUEST_KEY,
  MURAJAAH_INTERVALS_DAYS,
  PENDING_AVATAR_KEY,
  PENDING_CONSENT_KEY,
  PENDING_EMAIL_KEY,
  PENDING_NICKNAME_KEY,
} from './constants/game';
import { fetchJuz30List } from './services/quranApi';
import {
  addSetoranRecord,
  computeEarnedCrowns,
  createChildProfile,
  deleteEntireAccount,
  ensureUserAccount,
  listChildProfiles,
  listProfileMurajaah,
  listProfileProgress,
  listProfileSetoran,
  makeSafeProfileId,
  makeSafeSetoranId,
  recordMurajaahOutcome,
  saveSurahProgress,
  updateChildProfileFields,
  updateUserSettings,
} from './services/firestoreService';
import { ErrorBoundary } from './components/ErrorBoundary';
import { CharacterAvatar, LuluMascot, TamanLangitBackdrop } from './components/Scenery';
import { LoginView } from './components/LoginView';
import { SettingsModal } from './components/SettingsModal';
import { ProfileSwitcherModal } from './components/ProfileSwitcherModal';
import { MapView } from './components/MapView';
import { LearnView } from './components/LearnView';
import { MurajaahView } from './components/MurajaahView';
import { CollectionView } from './components/CollectionView';

const DEFAULT_SETTINGS: UserSettings = {
  nightMode: false,
  fontScale: 'normal',
  reduceMotion: false,
  defaultQari: '05',
};

interface GuestStore {
  settings: UserSettings;
  profiles: ChildProfile[];
  activeProfileId: string;
  progressByProfile: Record<string, Record<number, SurahProgressRecord>>;
  murajaahByProfile: Record<string, Record<number, MurajaahScheduleRecord>>;
  setoranByProfile: Record<string, SetoranRecord[]>;
}

function readGuestStore(): GuestStore | null {
  try {
    const raw = window.localStorage.getItem(LOCAL_GUEST_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as GuestStore;
  } catch {
    return null;
  }
}

function writeGuestStore(store: GuestStore) {
  try {
    window.localStorage.setItem(LOCAL_GUEST_KEY, JSON.stringify(store));
  } catch {
    // Ignore quota errors
  }
}

function AppContent() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isGuestMode, setIsGuestMode] = useState(false);
  const [verifyingLink, setVerifyingLink] = useState(false);
  const [needEmailConfirmForLink, setNeedEmailConfirmForLink] = useState(false);
  const [authError, setAuthError] = useState('');

  // Display & Qari settings
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  // Quran catalog from equran.id
  const [surahs, setSurahs] = useState<SurahSummary[]>([]);
  const [surahsLoading, setSurahsLoading] = useState(true);
  const [surahsError, setSurahsError] = useState('');

  // Profiles & active child state
  const [profiles, setProfiles] = useState<ChildProfile[]>([]);
  const [activeProfileId, setActiveProfileId] = useState('');
  const [progressMap, setProgressMap] = useState<Record<number, SurahProgressRecord>>({});
  const [murajaahMap, setMurajaahMap] = useState<Record<number, MurajaahScheduleRecord>>({});
  const [setoranHistory, setSetoranHistory] = useState<SetoranRecord[]>([]);

  // Navigation
  const [activeTab, setActiveTab] = useState<MainTab>('peta');
  const [collectionViewTab, setCollectionViewTab] = useState<'hadiah' | 'rekap'>('hadiah');
  const [learnSurahNumber, setLearnSurahNumber] = useState(JUZ30_MAX);
  const [learnInitialStep, setLearnInitialStep] = useState<LearnStep>('kenalan');
  const [murajaahSurahNumber, setMurajaahSurahNumber] = useState(JUZ30_MAX);
  const [murajaahMode, setMurajaahMode] = useState<MurajaahGameMode>('menu');
  const [toast, setToast] = useState('');

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? '' : curr));
    }, 3600);
  }, []);

  // Apply Night Mode, Font Scale, and Reduce Motion to root document
  useEffect(() => {
    const root = document.documentElement;
    if (settings.nightMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    if (settings.reduceMotion) {
      root.classList.add('reduce-motion');
    } else {
      root.classList.remove('reduce-motion');
    }
    const scaleDef =
      FONT_SCALES.find((f) => f.id === settings.fontScale) || FONT_SCALES[1];
    root.style.setProperty('--ui-scale', scaleDef.uiScale);
    root.style.setProperty('--quran-size', scaleDef.quranSize);
  }, [settings.nightMode, settings.fontScale, settings.reduceMotion]);

  // Fetch Juz 30 catalog from equran.id
  const loadCatalog = useCallback(async () => {
    setSurahsLoading(true);
    setSurahsError('');
    try {
      const list = await fetchJuz30List();
      setSurahs(list);
    } catch (err) {
      setSurahsError(err instanceof Error ? err.message : 'Koneksi gagal');
    } finally {
      setSurahsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  // Complete Email Link sign-in if URL contains a sign-in link
  const completeEmailLink = useCallback(async (emailToUse: string) => {
    setVerifyingLink(true);
    setAuthError('');
    try {
      await signInWithEmailLink(auth, emailToUse.trim().toLowerCase(), window.location.href);
      setNeedEmailConfirmForLink(false);
      // Clean URL query params
      window.history.replaceState({}, document.title, window.location.pathname);
    } catch {
      setAuthError('Tautan masuk sudah kedaluwarsa atau email tidak cocok. Silakan kirim tautan baru.');
    } finally {
      setVerifyingLink(false);
    }
  }, []);

  useEffect(() => {
    if (isSignInWithEmailLink(auth, window.location.href)) {
      const storedEmail = window.localStorage.getItem(PENDING_EMAIL_KEY);
      if (storedEmail) {
        void completeEmailLink(storedEmail);
      } else {
        setNeedEmailConfirmForLink(true);
      }
    }
  }, [completeEmailLink]);

  // Load Firestore data for a given profile
  const loadProfileSubdata = useCallback(async (uid: string, profileId: string) => {
    const [prog, mur, setor] = await Promise.all([
      listProfileProgress(uid, profileId),
      listProfileMurajaah(uid, profileId),
      listProfileSetoran(uid, profileId),
    ]);
    setProgressMap(prog);
    setMurajaahMap(mur);
    setSetoranHistory(setor);
  }, []);

  // Load authenticated user's account & child profiles
  const hydrateCloudUser = useCallback(
    async (firebaseUser: User) => {
      const uid = firebaseUser.uid;
      try {
        let existingProfiles = await listChildProfiles(uid);
        let chosenProfileId = existingProfiles[0]?.id || '';

        if (existingProfiles.length === 0) {
          const pendingName = window.localStorage.getItem(PENDING_NICKNAME_KEY) || 'Sahabat';
          const pendingAvatar = (window.localStorage.getItem(PENDING_AVATAR_KEY) || 'hafiz') as AvatarId;
          const first = await createChildProfile(uid, pendingName, pendingAvatar);
          existingProfiles = [first];
          chosenProfileId = first.id;
          window.localStorage.removeItem(PENDING_NICKNAME_KEY);
          window.localStorage.removeItem(PENDING_AVATAR_KEY);
          window.localStorage.removeItem(PENDING_EMAIL_KEY);
          window.localStorage.removeItem(PENDING_CONSENT_KEY);
        }

        const acct = await ensureUserAccount(uid, true, DEFAULT_SETTINGS, chosenProfileId);
        setSettings({
          nightMode: acct.nightMode,
          fontScale: acct.fontScale,
          reduceMotion: acct.reduceMotion,
          defaultQari: acct.defaultQari || '05',
        });

        if (acct.activeProfileId && existingProfiles.some((p) => p.id === acct.activeProfileId)) {
          chosenProfileId = acct.activeProfileId;
        }

        setProfiles(existingProfiles);
        setActiveProfileId(chosenProfileId);
        const activeProf = existingProfiles.find((p) => p.id === chosenProfileId) || existingProfiles[0];
        if (activeProf) {
          setLearnSurahNumber(activeProf.lastSurah);
          setLearnInitialStep(activeProf.lastStep);
          setMurajaahSurahNumber(activeProf.lastSurah);
          await loadProfileSubdata(uid, activeProf.id);
        }
      } catch (err) {
        console.error('Failed to hydrate user data:', err);
        setAuthError(
          'Akun berhasil masuk, namun database belum dapat dibaca. Pastikan aturan Firestore sudah dipublikasikan.'
        );
      }
    },
    [loadProfileSubdata]
  );

  // Subscribe to Firebase auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setUser(fbUser);
      if (fbUser) {
        setIsGuestMode(false);
        await hydrateCloudUser(fbUser);
      } else {
        const guest = readGuestStore();
        if (guest && guest.profiles.length > 0) {
          setIsGuestMode(true);
          setSettings(guest.settings);
          setProfiles(guest.profiles);
          setActiveProfileId(guest.activeProfileId);
          setProgressMap(guest.progressByProfile[guest.activeProfileId] || {});
          setMurajaahMap(guest.murajaahByProfile[guest.activeProfileId] || {});
          setSetoranHistory(guest.setoranByProfile[guest.activeProfileId] || []);
          const prof = guest.profiles.find((p) => p.id === guest.activeProfileId) || guest.profiles[0];
          if (prof) {
            setLearnSurahNumber(prof.lastSurah);
            setLearnInitialStep(prof.lastStep);
            setMurajaahSurahNumber(prof.lastSurah);
          }
        }
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, [hydrateCloudUser]);

  // Helper to persist guest store on changes
  const persistGuest = useCallback(
    (
      nextProfiles: ChildProfile[],
      nextActiveId: string,
      nextProgress: Record<number, SurahProgressRecord>,
      nextMurajaah: Record<number, MurajaahScheduleRecord>,
      nextSetoran: SetoranRecord[],
      nextSettings: UserSettings
    ) => {
      const existing = readGuestStore() || {
        settings: nextSettings,
        profiles: nextProfiles,
        activeProfileId: nextActiveId,
        progressByProfile: {},
        murajaahByProfile: {},
        setoranByProfile: {},
      };
      existing.settings = nextSettings;
      existing.profiles = nextProfiles;
      existing.activeProfileId = nextActiveId;
      existing.progressByProfile[nextActiveId] = nextProgress;
      existing.murajaahByProfile[nextActiveId] = nextMurajaah;
      existing.setoranByProfile[nextActiveId] = nextSetoran;
      writeGuestStore(existing);
    },
    []
  );

  const activeProfile = profiles.find((p) => p.id === activeProfileId) || profiles[0] || null;

  const handleStartLocalGuest = (nickname: string, avatarId: AvatarId) => {
    const id = makeSafeProfileId();
    const first: ChildProfile = {
      id,
      ownerUid: 'local_guest',
      nickname,
      avatarId,
      lastSurah: JUZ30_MAX,
      lastAyah: 1,
      lastStep: 'kenalan',
      badges: [],
      crowns: [],
      totalSessions: 0,
    };
    setIsGuestMode(true);
    setProfiles([first]);
    setActiveProfileId(id);
    setProgressMap({});
    setMurajaahMap({});
    setSetoranHistory([]);
    setLearnSurahNumber(JUZ30_MAX);
    setLearnInitialStep('kenalan');
    setMurajaahSurahNumber(JUZ30_MAX);
    persistGuest([first], id, {}, {}, [], settings);
  };

  const handleUpdateSettings = async (partial: Partial<UserSettings>) => {
    const next = { ...settings, ...partial };
    setSettings(next);
    if (user) {
      await updateUserSettings(user.uid, partial).catch(() => {});
    } else if (isGuestMode && activeProfile) {
      persistGuest(profiles, activeProfile.id, progressMap, murajaahMap, setoranHistory, next);
    }
  };

  const handleSelectProfile = async (id: string) => {
    setActiveProfileId(id);
    const chosen = profiles.find((p) => p.id === id);
    if (chosen) {
      setLearnSurahNumber(chosen.lastSurah);
      setLearnInitialStep(chosen.lastStep);
      setMurajaahSurahNumber(chosen.lastSurah);
    }
    if (user) {
      await updateUserSettings(user.uid, { activeProfileId: id }).catch(() => {});
      await loadProfileSubdata(user.uid, id);
    } else if (isGuestMode) {
      const store = readGuestStore();
      if (store) {
        const nextP = store.progressByProfile[id] || {};
        const nextM = store.murajaahByProfile[id] || {};
        const nextS = store.setoranByProfile[id] || [];
        setProgressMap(nextP);
        setMurajaahMap(nextM);
        setSetoranHistory(nextS);
        persistGuest(profiles, id, nextP, nextM, nextS, settings);
      }
    }
    setProfileModalOpen(false);
    showToast(`Halo, ${chosen?.nickname || 'Sahabat'}!`);
  };

  const handleAddProfile = async (nickname: string, avatarId: AvatarId) => {
    if (user) {
      const created = await createChildProfile(user.uid, nickname, avatarId);
      const next = [...profiles, created];
      setProfiles(next);
      setActiveProfileId(created.id);
      setProgressMap({});
      setMurajaahMap({});
      setSetoranHistory([]);
      await updateUserSettings(user.uid, { activeProfileId: created.id }).catch(() => {});
    } else if (isGuestMode) {
      const created: ChildProfile = {
        id: makeSafeProfileId(),
        ownerUid: 'local_guest',
        nickname,
        avatarId,
        lastSurah: JUZ30_MAX,
        lastAyah: 1,
        lastStep: 'kenalan',
        badges: [],
        crowns: [],
        totalSessions: 0,
      };
      const next = [...profiles, created];
      setProfiles(next);
      setActiveProfileId(created.id);
      setProgressMap({});
      setMurajaahMap({});
      setSetoranHistory([]);
      persistGuest(next, created.id, {}, {}, [], settings);
    }
    showToast(`Profil ${nickname} berhasil ditambahkan!`);
  };

  const handleChangeAvatar = async (profileId: string, avatarId: AvatarId) => {
    const nextProfiles = profiles.map((p) => (p.id === profileId ? { ...p, avatarId } : p));
    setProfiles(nextProfiles);
    if (user) {
      await updateChildProfileFields(user.uid, profileId, { avatarId }).catch(() => {});
    } else if (isGuestMode) {
      persistGuest(nextProfiles, activeProfileId, progressMap, murajaahMap, setoranHistory, settings);
    }
    showToast('Teman belajar berhasil diganti!');
  };

  const handleSignOut = async () => {
    setProfileModalOpen(false);
    if (user) {
      await signOut(auth);
    }
    setIsGuestMode(false);
    setProfiles([]);
    setActiveProfileId('');
    setProgressMap({});
    setMurajaahMap({});
    setSetoranHistory([]);
    window.localStorage.removeItem(LOCAL_GUEST_KEY);
  };

  const handleDeleteAccount = async () => {
    if (user) {
      await deleteEntireAccount(user);
    }
    window.localStorage.removeItem(LOCAL_GUEST_KEY);
    setIsGuestMode(false);
    setProfiles([]);
    setActiveProfileId('');
    setProgressMap({});
    setMurajaahMap({});
    setSetoranHistory([]);
    showToast('Seluruh data berhasil dihapus.');
  };

  // Update last reading position
  const handleStepChange = (surahNumber: number, step: LearnStep, ayah?: number) => {
    if (!activeProfile) return;
    const nextAyah = ayah ?? activeProfile.lastAyah;
    if (
      activeProfile.lastSurah === surahNumber &&
      activeProfile.lastStep === step &&
      activeProfile.lastAyah === nextAyah
    ) {
      return;
    }
    const nextProfiles = profiles.map((p) =>
      p.id === activeProfile.id
        ? { ...p, lastSurah: surahNumber, lastStep: step, lastAyah: nextAyah }
        : p
    );
    setProfiles(nextProfiles);
    if (user) {
      void updateChildProfileFields(user.uid, activeProfile.id, {
        lastSurah: surahNumber,
        lastStep: step,
        lastAyah: nextAyah,
      }).catch(() => {});
    } else if (isGuestMode) {
      persistGuest(nextProfiles, activeProfile.id, progressMap, murajaahMap, setoranHistory, settings);
    }
  };

  // Mark learning step complete + award badge & recalculate crowns
  const handleCompleteStep = (
    surahNumber: number,
    step: 'kenalan' | 'dengar' | 'pahami',
    awardBadge?: BadgeId
  ) => {
    if (!activeProfile) return;
    const prev = progressMap[surahNumber] || {
      surahNumber,
      ownerUid: user?.uid || 'local_guest',
      profileId: activeProfile.id,
      kenalanDone: false,
      dengarDone: false,
      pahamiDone: false,
      murajaahDone: false,
      setorDone: false,
      status: 'belajar' as const,
      lastAyah: 1,
      bestScore: 0,
    };

    const nextRecord: SurahProgressRecord = {
      ...prev,
      kenalanDone: step === 'kenalan' ? true : prev.kenalanDone,
      dengarDone: step === 'dengar' ? true : prev.dengarDone,
      pahamiDone: step === 'pahami' ? true : prev.pahamiDone,
      status: prev.status === 'belum' ? 'belajar' : prev.status,
    };

    const nextProgress = { ...progressMap, [surahNumber]: nextRecord };
    setProgressMap(nextProgress);

    const nextBadges =
      awardBadge && !activeProfile.badges.includes(awardBadge)
        ? [...activeProfile.badges, awardBadge]
        : activeProfile.badges;
    const nextCrowns = computeEarnedCrowns(nextProgress, activeProfile.crowns);

    const nextProfiles = profiles.map((p) =>
      p.id === activeProfile.id
        ? { ...p, badges: nextBadges, crowns: nextCrowns }
        : p
    );
    setProfiles(nextProfiles);

    if (user) {
      void saveSurahProgress(user.uid, activeProfile.id, nextRecord).catch(() => {});
      if (
        nextBadges.length !== activeProfile.badges.length ||
        nextCrowns.length !== activeProfile.crowns.length
      ) {
        void updateChildProfileFields(user.uid, activeProfile.id, {
          badges: nextBadges,
          crowns: nextCrowns,
        }).catch(() => {});
      }
    } else if (isGuestMode) {
      persistGuest(nextProfiles, activeProfile.id, nextProgress, murajaahMap, setoranHistory, settings);
    }

    if (awardBadge && !activeProfile.badges.includes(awardBadge)) {
      showToast('Lencana baru diraih! Cek di Koleksiku.');
    }
  };

  // Record Murajaah game outcome (updates spaced-repetition schedule 1,3,7,14,30)
  const handleRecordMurajaah = (
    surahNumber: number,
    isCorrect: boolean,
    mode: Exclude<MurajaahGameMode, 'menu'>,
    scorePct: number
  ) => {
    if (!activeProfile) return;

    const prevProg = progressMap[surahNumber] || {
      surahNumber,
      ownerUid: user?.uid || 'local_guest',
      profileId: activeProfile.id,
      kenalanDone: true,
      dengarDone: false,
      pahamiDone: false,
      murajaahDone: false,
      setorDone: false,
      status: 'belajar' as const,
      lastAyah: 1,
      bestScore: 0,
    };

    const nextProgRec: SurahProgressRecord = {
      ...prevProg,
      murajaahDone: true,
      status: prevProg.status === 'lancar' ? 'lancar' : isCorrect ? 'belajar' : 'ulangi',
      bestScore: Math.max(prevProg.bestScore, scorePct),
    };
    const nextProgress = { ...progressMap, [surahNumber]: nextProgRec };
    setProgressMap(nextProgress);

    // Badge checks
    const earnedSet = new Set<BadgeId>(activeProfile.badges);
    earnedSet.add('rajin_murajaah');
    if (mode === 'mushaf' && isCorrect) {
      earnedSet.add('penyusun_ayat');
    }
    const nextBadges = Array.from(earnedSet);
    const nextCrowns = computeEarnedCrowns(nextProgress, activeProfile.crowns);
    const nextProfiles = profiles.map((p) =>
      p.id === activeProfile.id
        ? {
            ...p,
            badges: nextBadges,
            crowns: nextCrowns,
            totalSessions: p.totalSessions + 1,
          }
        : p
    );
    setProfiles(nextProfiles);

    const currentSchedule = murajaahMap[surahNumber];
    const nextStage = isCorrect
      ? Math.min(MURAJAAH_INTERVALS_DAYS.length - 1, currentSchedule ? currentSchedule.stage + 1 : 0)
      : 0;
    const days = MURAJAAH_INTERVALS_DAYS[nextStage];
    const optimisticSchedule: MurajaahScheduleRecord = {
      surahNumber,
      ownerUid: user?.uid || 'local_guest',
      profileId: activeProfile.id,
      stage: nextStage,
      nextReviewAtMs: Date.now() + days * 24 * 60 * 60 * 1000,
      lastResult: isCorrect ? 'benar' : 'ulangi',
      totalReviews: (currentSchedule?.totalReviews ?? 0) + 1,
    };
    const nextMurajaah = { ...murajaahMap, [surahNumber]: optimisticSchedule };
    setMurajaahMap(nextMurajaah);

    if (user) {
      void saveSurahProgress(user.uid, activeProfile.id, nextProgRec).catch(() => {});
      void recordMurajaahOutcome(user.uid, activeProfile.id, surahNumber, isCorrect, currentSchedule).catch(() => {});
      void updateChildProfileFields(user.uid, activeProfile.id, {
        badges: nextBadges,
        crowns: nextCrowns,
        totalSessions: activeProfile.totalSessions + 1,
      }).catch(() => {});
    } else if (isGuestMode) {
      persistGuest(nextProfiles, activeProfile.id, nextProgress, nextMurajaah, setoranHistory, settings);
    }

    if (mode === 'mushaf' && isCorrect) {
      showToast('MasyaAllah! Lencana Penyusun Ayat diraih.');
    } else if (nextCrowns.length > activeProfile.crowns.length) {
      showToast('Alhamdulillah! Mahkota baru terbuka di Koleksiku.');
    }
  };

  // Save parent/teacher Setor Hafalan evaluation (audio is never uploaded)
  const handleSaveSetoran = async (
    surahNumber: number,
    ayahRange: string,
    rating: SetoranRating,
    note: string
  ) => {
    if (!activeProfile) return;
    let newRec: SetoranRecord;
    if (user) {
      newRec = await addSetoranRecord(user.uid, activeProfile.id, surahNumber, ayahRange, rating, note);
    } else {
      newRec = {
        id: makeSafeSetoranId(),
        ownerUid: 'local_guest',
        profileId: activeProfile.id,
        surahNumber,
        ayahRange,
        rating,
        note,
        createdAtMs: Date.now(),
      };
    }

    const nextSetoran = [newRec, ...setoranHistory];
    setSetoranHistory(nextSetoran);

    const prev = progressMap[surahNumber] || {
      surahNumber,
      ownerUid: user?.uid || 'local_guest',
      profileId: activeProfile.id,
      kenalanDone: true,
      dengarDone: false,
      pahamiDone: false,
      murajaahDone: false,
      setorDone: false,
      status: 'belajar' as const,
      lastAyah: 1,
      bestScore: 0,
    };

    const nextProgRec: SurahProgressRecord = {
      ...prev,
      setorDone: true,
      status: rating === 'lancar' ? 'lancar' : rating === 'ulangi' ? 'ulangi' : 'belajar',
    };
    const nextProgress = { ...progressMap, [surahNumber]: nextProgRec };
    setProgressMap(nextProgress);

    const earnedSet = new Set<BadgeId>(activeProfile.badges);
    if (rating === 'lancar') earnedSet.add('hafal_surah');
    const nextBadges = Array.from(earnedSet);
    const nextCrowns = computeEarnedCrowns(nextProgress, activeProfile.crowns);

    const nextProfiles = profiles.map((p) =>
      p.id === activeProfile.id ? { ...p, badges: nextBadges, crowns: nextCrowns } : p
    );
    setProfiles(nextProfiles);

    if (user) {
      void saveSurahProgress(user.uid, activeProfile.id, nextProgRec).catch(() => {});
      void updateChildProfileFields(user.uid, activeProfile.id, {
        badges: nextBadges,
        crowns: nextCrowns,
      }).catch(() => {});
    } else if (isGuestMode) {
      persistGuest(nextProfiles, activeProfile.id, nextProgress, murajaahMap, nextSetoran, settings);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[#fbf7ec] dark:bg-[#1c2838] text-[#2e4466] dark:text-[#eef2f7]">
        <LuluMascot size={68} />
        <p className="font-display text-xl font-bold">Membuka Taman Langit Kawan Hafiz...</p>
      </div>
    );
  }

  if (!user && !isGuestMode) {
    return (
      <>
        <LoginView
          nightMode={settings.nightMode}
          onOpenSettings={() => setSettingsOpen(true)}
          onStartLocalGuest={handleStartLocalGuest}
          verifyingLink={verifyingLink}
          needEmailConfirmForLink={needEmailConfirmForLink}
          onConfirmLinkEmail={(em) => void completeEmailLink(em)}
          authError={authError}
        />
        <SettingsModal
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          settings={settings}
          onUpdate={(partial) => void handleUpdateSettings(partial)}
        />
      </>
    );
  }

  if (!activeProfile) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[#fbf7ec] dark:bg-[#1c2838] text-[#2e4466] dark:text-[#eef2f7] p-6 text-center">
        <LuluMascot size={68} />
        <p className="font-display text-xl font-bold">Menyiapkan profil anak...</p>
        {authError && (
          <p className="text-sm text-[#b55d45] dark:text-[#f0a893] max-w-md">{authError}</p>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen relative flex flex-col">
      <TamanLangitBackdrop nightMode={settings.nightMode} />

      {/* Compact Sticky Top Bar */}
      <header className="sticky top-0 z-30 backdrop-blur-md bg-[#fbf7ec]/85 dark:bg-[#1c2838]/85 border-b border-[#dfd5be]/80 dark:border-[#374b66]/80">
        <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setActiveTab('peta')}
            className="flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <LuluMascot size={32} quiet />
            <span className="font-display text-xl font-bold text-[#2e4466] dark:text-[#eef2f7]">
              Kawan Hafiz
            </span>
          </button>

          {/* Desktop concise nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-bold text-[#556a88] dark:text-[#b9c8dc]">
            {(
              [
                { id: 'peta', label: 'Peta' },
                { id: 'belajar', label: 'Belajar' },
                { id: 'murajaah', label: 'Murajaah' },
                { id: 'koleksiku', label: 'Koleksiku' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  if (item.id === 'koleksiku') setCollectionViewTab('hadiah');
                }}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                  activeTab === item.id
                    ? 'border-[#3b6b94] text-[#2e4466] dark:text-[#eef2f7] dark:border-[#7fb3db]'
                    : 'border-transparent hover:text-[#2e4466] dark:hover:text-[#eef2f7]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="min-w-[44px] min-h-[44px] rounded-2xl bg-[#f4eedf] dark:bg-[#223044] border border-[#dfd5be] dark:border-[#374b66] flex items-center justify-center text-[#2e4466] dark:text-[#eef2f7]"
              aria-label="Pengaturan tampilan dan qari"
            >
              <Settings2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setProfileModalOpen(true)}
              className="min-h-[44px] pl-1.5 pr-3 rounded-2xl bg-[#f4eedf] dark:bg-[#223044] border border-[#dfd5be] dark:border-[#374b66] flex items-center gap-2 whitespace-nowrap shrink-0"
              aria-label="Ganti profil anak"
            >
              <CharacterAvatar avatarId={activeProfile.avatarId} size="xs" />
              <span className="hidden sm:inline text-sm font-bold text-[#2e4466] dark:text-[#eef2f7] max-w-[100px] truncate">
                {activeProfile.nickname}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-24 md:pb-12">
        {isGuestMode && (
          <div className="mb-4 rounded-2xl px-4 py-2.5 bg-[#fff4cf]/90 dark:bg-[#3f3622]/90 border border-[#e6cf8b] dark:border-[#6e5f36] text-xs font-bold text-[#7a5a18] dark:text-[#f0cf7d] flex flex-wrap items-center justify-between gap-2">
            <span>Mode Tamu Lokal aktif — progres hanya tersimpan di perangkat ini.</span>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="underline whitespace-nowrap"
            >
              Masuk akun cloud
            </button>
          </div>
        )}

        {activeTab === 'peta' && (
          <MapView
            surahs={surahs}
            loading={surahsLoading}
            error={surahsError}
            onRetry={() => void loadCatalog()}
            profile={activeProfile}
            progressMap={progressMap}
            murajaahMap={murajaahMap}
            onOpenSurah={(num, step) => {
              setLearnSurahNumber(num);
              setLearnInitialStep(step || 'kenalan');
              setActiveTab('belajar');
              handleStepChange(num, step || 'kenalan');
            }}
            onOpenMurajaahDue={() => {
              const due = Object.values(murajaahMap).find((m) => m.nextReviewAtMs <= Date.now());
              setMurajaahSurahNumber(due?.surahNumber || activeProfile.lastSurah);
              setMurajaahMode('menu');
              setActiveTab('murajaah');
            }}
            onOpenRekap={() => {
              setCollectionViewTab('rekap');
              setActiveTab('koleksiku');
            }}
          />
        )}

        {activeTab === 'belajar' && (
          <LearnView
            surahs={surahs}
            surahNumber={learnSurahNumber}
            initialStep={learnInitialStep}
            profile={activeProfile}
            progress={progressMap[learnSurahNumber]}
            setoranHistory={setoranHistory}
            qariId={settings.defaultQari}
            onChangeQari={(q: QariId) => void handleUpdateSettings({ defaultQari: q })}
            onSelectSurah={(num) => {
              setLearnSurahNumber(num);
              setLearnInitialStep('kenalan');
              handleStepChange(num, 'kenalan', 1);
            }}
            onBackToMap={() => setActiveTab('peta')}
            onStepChange={handleStepChange}
            onCompleteStep={handleCompleteStep}
            onLaunchMurajaah={(m, num) => {
              setMurajaahSurahNumber(num);
              setMurajaahMode(m);
              setActiveTab('murajaah');
            }}
            onSaveSetoran={handleSaveSetoran}
          />
        )}

        {activeTab === 'murajaah' && (
          <MurajaahView
            surahs={surahs}
            initialSurahNumber={murajaahSurahNumber}
            initialMode={murajaahMode}
            qariId={settings.defaultQari}
            murajaahMap={murajaahMap}
            onRecordMurajaah={handleRecordMurajaah}
          />
        )}

        {activeTab === 'koleksiku' && (
          <CollectionView
            key={collectionViewTab}
            initialView={collectionViewTab}
            profile={activeProfile}
            surahs={surahs}
            progressMap={progressMap}
            setoranHistory={setoranHistory}
            onChangeAvatar={(av) => void handleChangeAvatar(activeProfile.id, av)}
            onOpenSurah={(num, step) => {
              setLearnSurahNumber(num);
              setLearnInitialStep(step || 'kenalan');
              setActiveTab('belajar');
            }}
          />
        )}
      </main>

      {/* Gentle Toast Banner */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-40 px-5 py-3 rounded-2xl bg-[#2e4466] dark:bg-[#f0cf7d] text-[#fbf7ec] dark:text-[#1c2838] font-bold text-sm shadow-lg max-w-[92vw] text-center"
        >
          {toast}
        </div>
      )}

      {/* Mobile Fixed Bottom Navigation: Peta, Belajar, Murajaah, Koleksiku */}
      <nav
        aria-label="Menu Utama"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#fbf7ec]/95 dark:bg-[#1c2838]/95 backdrop-blur-md border-t border-[#dfd5be] dark:border-[#374b66] pb-safe"
      >
        <div className="grid grid-cols-4 h-16 items-center">
          {(
            [
              { id: 'peta', label: 'Peta', Icon: MapIcon },
              { id: 'belajar', label: 'Belajar', Icon: BookOpen },
              { id: 'murajaah', label: 'Murajaah', Icon: Gamepad2 },
              { id: 'koleksiku', label: 'Koleksiku', Icon: Award },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveTab(id);
                  if (id === 'koleksiku') setCollectionViewTab('hadiah');
                }}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  active
                    ? 'text-[#3b6b94] dark:text-[#f0cf7d] font-bold'
                    : 'text-[#556a88] dark:text-[#b9c8dc] font-semibold'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] leading-none">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals */}
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onUpdate={(partial) => void handleUpdateSettings(partial)}
      />

      <ProfileSwitcherModal
        open={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        profiles={profiles}
        activeProfileId={activeProfile.id}
        isGuestMode={isGuestMode}
        parentEmail={user?.email || null}
        onSelectProfile={(id) => void handleSelectProfile(id)}
        onAddProfile={handleAddProfile}
        onChangeAvatar={handleChangeAvatar}
        onSignOut={() => void handleSignOut()}
        onDeleteAccount={handleDeleteAccount}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
