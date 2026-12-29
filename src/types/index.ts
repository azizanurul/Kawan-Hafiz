export type AvatarId = 'hafiz' | 'hana' | 'rafi' | 'salma' | 'bima' | 'naya';

export type QariId = '01' | '02' | '03' | '04' | '05' | '06';

export type FontScaleId = 'small' | 'normal' | 'large' | 'xlarge';

export type MainTab = 'peta' | 'belajar' | 'murajaah' | 'koleksiku';

export type LearnStep = 'kenalan' | 'dengar' | 'pahami' | 'murajaah' | 'setor';

export type MurajaahGameMode = 'menu' | 'sambung' | 'arti' | 'tebak' | 'mushaf';

export type BadgeId =
  | 'telinga_cermat'
  | 'sahabat_makna'
  | 'penyusun_ayat'
  | 'rajin_murajaah'
  | 'hafal_surah';

export type CrownId = 'perunggu' | 'perak' | 'emas' | 'permata' | 'juz30';

export type SetoranRating = 'lancar' | 'cukup' | 'ulangi';

export interface SurahSummary {
  nomor: number;
  nama: string;
  namaLatin: string;
  jumlahAyat: number;
  tempatTurun: string;
  arti: string;
  deskripsi: string;
  audioFull: Record<string, string>;
}

export interface AyahItem {
  nomorAyat: number;
  teksArab: string;
  teksLatin: string;
  teksIndonesia: string;
  audio: Record<string, string>;
}

export interface SurahDetail extends SurahSummary {
  ayat: AyahItem[];
}

export interface TafsirAyah {
  ayat: number;
  teks: string;
}

export interface SurahTafsir {
  nomor: number;
  nama: string;
  namaLatin: string;
  jumlahAyat: number;
  deskripsi: string;
  tafsir: TafsirAyah[];
}

export interface BasmalahData {
  teksArab: string;
  teksLatin: string;
  teksIndonesia: string;
  audio: Record<string, string>;
}

export interface ChildProfile {
  id: string;
  ownerUid: string;
  nickname: string;
  avatarId: AvatarId;
  lastSurah: number;
  lastAyah: number;
  lastStep: LearnStep;
  badges: BadgeId[];
  crowns: CrownId[];
  totalSessions: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SurahProgressRecord {
  surahNumber: number;
  ownerUid: string;
  profileId: string;
  kenalanDone: boolean;
  dengarDone: boolean;
  pahamiDone: boolean;
  murajaahDone: boolean;
  setorDone: boolean;
  status: 'belum' | 'belajar' | 'lancar' | 'ulangi';
  lastAyah: number;
  bestScore: number;
  updatedAt?: unknown;
}

export interface MurajaahScheduleRecord {
  surahNumber: number;
  ownerUid: string;
  profileId: string;
  stage: number; // 0..4 => [1, 3, 7, 14, 30] days
  nextReviewAtMs: number;
  lastResult: 'benar' | 'ulangi';
  totalReviews: number;
  updatedAt?: unknown;
}

export interface SetoranRecord {
  id: string;
  ownerUid: string;
  profileId: string;
  surahNumber: number;
  ayahRange: string;
  rating: SetoranRating;
  note: string;
  createdAtMs: number;
  createdAt?: unknown;
}

export interface UserSettings {
  nightMode: boolean;
  fontScale: FontScaleId;
  reduceMotion: boolean;
  defaultQari: QariId;
}

export interface UserAccountDoc extends UserSettings {
  ownerUid: string;
  consentAccepted: boolean;
  consentAtMs: number;
  activeProfileId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CharacterInfo {
  id: AvatarId;
  name: string;
  description: string;
  image: string;
  accentBg: string;
  accentBorder: string;
  greeting: string;
}

export interface CrownTierInfo {
  id: Exclude<CrownId, 'juz30'>;
  name: string;
  rangeLabel: string;
  start: number;
  end: number;
  color: string;
  softBg: string;
  border: string;
}
