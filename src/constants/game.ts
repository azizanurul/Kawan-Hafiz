import {
  BadgeId,
  CharacterInfo,
  CrownId,
  CrownTierInfo,
  FontScaleId,
  QariId,
} from '../types';

export const JUZ30_MIN = 78;
export const JUZ30_MAX = 114;

export const MURAJAAH_INTERVALS_DAYS = [1, 3, 7, 14, 30] as const;

export const CHARACTERS: CharacterInfo[] = [
  {
    id: 'hafiz',
    name: 'Hafiz',
    description: 'Peci putih dan koko hijau lembut',
    image: '/src/assets/images/char_hafiz_1798546756556.jpg',
    accentBg: 'bg-[#e0f3e1] dark:bg-[#223c32]',
    accentBorder: 'border-[#8bc290] dark:border-[#4b7d60]',
    greeting: 'Ayo kita dengarkan dan hafalkan perlahan bersama!',
  },
  {
    id: 'hana',
    name: 'Hana',
    description: 'Hijab peach dan gamis biru muda',
    image: '/src/assets/images/char_hana_1798546757757.jpg',
    accentBg: 'bg-[#ffe5da] dark:bg-[#432d27]',
    accentBorder: 'border-[#e6a488] dark:border-[#7d5246]',
    greeting: 'Semoga bacaan kita makin lancar hari ini ya!',
  },
  {
    id: 'rafi',
    name: 'Rafi',
    description: 'Peci biru dan kacamata bundar',
    image: '/src/assets/images/char_rafi_1798546758494.jpg',
    accentBg: 'bg-[#dceefa] dark:bg-[#22354e]',
    accentBorder: 'border-[#88b9dc] dark:border-[#4a6f96]',
    greeting: 'Aku suka membaca arti dan cerita tiap surah!',
  },
  {
    id: 'salma',
    name: 'Salma',
    description: 'Hijab hijau mint yang rapi',
    image: '/src/assets/images/char_salma_1798546757559.jpg',
    accentBg: 'bg-[#e0f3e1] dark:bg-[#223c32]',
    accentBorder: 'border-[#8bc290] dark:border-[#4b7d60]',
    greeting: 'Kita ulangi sedikit demi sedikit biar makin melekat.',
  },
  {
    id: 'bima',
    name: 'Bima',
    description: 'Rambut ikal dan sarung tenun pastel',
    image: '/src/assets/images/char_bima_1798546758217.jpg',
    accentBg: 'bg-[#fff4cf] dark:bg-[#3f3622]',
    accentBorder: 'border-[#dec16c] dark:border-[#7a6638]',
    greeting: 'Siap bermain Susun Mushaf hari ini?',
  },
  {
    id: 'naya',
    name: 'Naya',
    description: 'Hijab kuning lembut dan gamis sage',
    image: '/src/assets/images/char_naya_1798546758197.jpg',
    accentBg: 'bg-[#fff4cf] dark:bg-[#3f3622]',
    accentBorder: 'border-[#dec16c] dark:border-[#7a6638]',
    greeting: 'Yuk jaga adab dan dengarkan tilawah dengan tenang.',
  },
];

export const CHARACTER_MAP: Record<string, CharacterInfo> = Object.fromEntries(
  CHARACTERS.map((c) => [c.id, c])
);

export const QARI_OPTIONS: { id: QariId; name: string; label: string }[] = [
  { id: '05', name: 'Misyari Rasyid Al-Afasi', label: 'Misyari Rasyid Al-Afasi (Utama)' },
  { id: '01', name: 'Abdullah Al-Juhany', label: 'Abdullah Al-Juhany' },
  { id: '02', name: 'Abdul Muhsin Al-Qasim', label: 'Abdul Muhsin Al-Qasim' },
  { id: '03', name: 'Abdurrahman as-Sudais', label: 'Abdurrahman as-Sudais' },
  { id: '04', name: 'Ibrahim Al-Dossari', label: 'Ibrahim Al-Dossari' },
  { id: '06', name: 'Yasser Al-Dosari', label: 'Yasser Al-Dosari' },
];

export const FONT_SCALES: {
  id: FontScaleId;
  label: string;
  uiScale: string;
  quranSize: string;
}[] = [
  { id: 'small', label: 'Kecil', uiScale: '0.94', quranSize: '1.75rem' },
  { id: 'normal', label: 'Sedang', uiScale: '1', quranSize: '2.1rem' },
  { id: 'large', label: 'Besar', uiScale: '1.08', quranSize: '2.45rem' },
  { id: 'xlarge', label: 'Ekstra', uiScale: '1.15', quranSize: '2.8rem' },
];

export const BADGE_META: Record<
  BadgeId,
  { title: string; subtitle: string; color: string; bg: string }
> = {
  telinga_cermat: {
    title: 'Telinga Cermat',
    subtitle: 'Selesai menyimak tilawah satu surah dengan tenang',
    color: '#3b6b94',
    bg: '#dceefa',
  },
  sahabat_makna: {
    title: 'Sahabat Makna',
    subtitle: 'Membaca arti, cerita, dan amalan hari ini',
    color: '#3f7a53',
    bg: '#e0f3e1',
  },
  penyusun_ayat: {
    title: 'Penyusun Ayat',
    subtitle: 'Berhasil menuntaskan permainan Susun Mushaf',
    color: '#a87624',
    bg: '#fff4cf',
  },
  rajin_murajaah: {
    title: 'Rajin Murajaah',
    subtitle: 'Menyelesaikan latihan Murajaah dengan baik',
    color: '#b55d45',
    bg: '#ffe5da',
  },
  hafal_surah: {
    title: 'Hafal Surah',
    subtitle: 'Mendapat nilai Lancar saat Setor Hafalan',
    color: '#5a5f94',
    bg: '#e8e9f8',
  },
};

export const CROWN_TIERS: CrownTierInfo[] = [
  {
    id: 'perunggu',
    name: 'Mahkota Perunggu',
    rangeLabel: 'Surah 105–114',
    start: 105,
    end: 114,
    color: '#a86b42',
    softBg: '#f6e6d8',
    border: '#d6a98a',
  },
  {
    id: 'perak',
    name: 'Mahkota Perak',
    rangeLabel: 'Surah 93–104',
    start: 93,
    end: 104,
    color: '#5e738a',
    softBg: '#e4edf4',
    border: '#9fb4c7',
  },
  {
    id: 'emas',
    name: 'Mahkota Emas',
    rangeLabel: 'Surah 85–92',
    start: 85,
    end: 92,
    color: '#a87f24',
    softBg: '#fff2cc',
    border: '#dec06b',
  },
  {
    id: 'permata',
    name: 'Mahkota Permata',
    rangeLabel: 'Surah 78–84',
    start: 78,
    end: 84,
    color: '#467d6c',
    softBg: '#daf0e8',
    border: '#89c4ae',
  },
];

export const ALL_CROWN_META: Record<
  CrownId,
  { title: string; range: string; description: string }
> = {
  perunggu: {
    title: 'Mahkota Perunggu',
    range: 'Surah 105–114',
    description: 'Menyelesaikan 10 surah pertama dari Al-Fil hingga An-Nas.',
  },
  perak: {
    title: 'Mahkota Perak',
    range: 'Surah 93–104',
    description: 'Menyelesaikan 12 surah dari Ad-Duha hingga Al-Humazah.',
  },
  emas: {
    title: 'Mahkota Emas',
    range: 'Surah 85–92',
    description: 'Menyelesaikan 8 surah dari Al-Buruj hingga Al-Lail.',
  },
  permata: {
    title: 'Mahkota Permata',
    range: 'Surah 78–84',
    description: 'Menyelesaikan 7 surah dari An-Naba hingga Al-Insyiqaq.',
  },
  juz30: {
    title: 'Mahkota Juz 30',
    range: 'Surah 78–114',
    description: 'Hadiah istimewa saat keempat mahkota telah terkumpul!',
  },
};

export function toArabicIndic(num: number): string {
  const digits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(num)
    .split('')
    .map((ch) => {
      const code = ch.charCodeAt(0) - 48;
      return code >= 0 && code <= 9 ? digits[code] : ch;
    })
    .join('');
}

export function formatShortDate(ms: number): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
    }).format(new Date(ms));
  } catch {
    return '';
  }
}

export const FIREBASE_CONSOLE_STEPS = [
  'Buka Firebase Console pada proyek Anda, lalu masuk ke menu Authentication → Sign-in method.',
  'Pilih penyedia Email/Password, aktifkan sakelar "Enable", lalu aktifkan juga "Email link (passwordless sign-in)" dan tekan Save.',
  'Masuk ke Authentication → Settings → Authorized domains, lalu tambahkan domain pratinjau aplikasi ini jika belum ada.',
  'Buka Firestore Database dan pastikan aturan keamanan (firestore.rules) sudah ditinjau dan dipublikasikan.',
];

// Regex & volumetric bounds synchronized verbatim with firebase-blueprint.json
export const BLUEPRINT_LIMITS = {
  NICKNAME_MIN: 2,
  NICKNAME_MAX: 24,
  NOTE_MAX: 300,
  AYAH_RANGE_MAX: 40,
  ID_PATTERN: /^[a-zA-Z0-9_-]{1,128}$/,
};

export const LOCAL_GUEST_KEY = 'kawan_hafiz_guest_state_v1';
export const PENDING_EMAIL_KEY = 'kawan_hafiz_pending_email_v1';
export const PENDING_NICKNAME_KEY = 'kawan_hafiz_pending_nickname_v1';
export const PENDING_CONSENT_KEY = 'kawan_hafiz_pending_consent_v1';
export const PENDING_AVATAR_KEY = 'kawan_hafiz_pending_avatar_v1';
