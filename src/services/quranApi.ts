import { BasmalahData, SurahDetail, SurahSummary, SurahTafsir } from '../types';
import { JUZ30_MAX, JUZ30_MIN } from '../constants/game';

const BASE_URL = 'https://equran.id/api/v2';
const CACHE_PREFIX = 'kawan_hafiz_equran_v1_';

const memoryListCache: { data: SurahSummary[] | null } = { data: null };
const memorySurahCache = new Map<number, SurahDetail>();
const memoryTafsirCache = new Map<number, SurahTafsir>();
const memoryBasmalahCache: { data: BasmalahData | null } = { data: null };

function readCache<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { ts: number; data: T };
    if (!parsed || typeof parsed !== 'object' || !('data' in parsed)) return null;
    return parsed.data;
  } catch {
    return null;
  }
}

function writeCache<T>(key: string, data: T): void {
  try {
    localStorage.setItem(CACHE_PREFIX + key, JSON.stringify({ ts: Date.now(), data }));
  } catch {
    // Ignore storage quota issues; memory cache still holds the data.
  }
}

async function fetchJson<T>(url: string): Promise<T> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const json = (await response.json()) as { code?: number; data?: T; message?: string };
    if (!json || typeof json !== 'object' || !json.data) {
      throw new Error(json?.message || 'Respons data tidak lengkap');
    }
    return json.data;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

/**
 * Strip HTML tags safely without using DOM injection / dangerouslySetInnerHTML.
 */
export function stripHtmlPlain(input: string): string {
  if (!input) return '';
  return input
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Fetch Juz 30 surah catalog (78–114) sorted descending from 114 to 78.
 */
export async function fetchJuz30List(): Promise<SurahSummary[]> {
  if (memoryListCache.data) return memoryListCache.data;
  const cached = readCache<SurahSummary[]>('juz30_list');
  if (cached && Array.isArray(cached) && cached.length === 37) {
    memoryListCache.data = cached;
    return cached;
  }

  const all = await fetchJson<SurahSummary[]>(`${BASE_URL}/surat`);
  const juz30 = all
    .filter((s) => s.nomor >= JUZ30_MIN && s.nomor <= JUZ30_MAX)
    .sort((a, b) => b.nomor - a.nomor);

  if (juz30.length === 0) {
    throw new Error('Daftar surah Juz 30 tidak ditemukan');
  }

  memoryListCache.data = juz30;
  writeCache('juz30_list', juz30);
  return juz30;
}

/**
 * Fetch full surah detail verbatim from equran.id API v2.
 */
export async function fetchSurahDetail(nomor: number): Promise<SurahDetail> {
  const fromMem = memorySurahCache.get(nomor);
  if (fromMem) return fromMem;

  const cached = readCache<SurahDetail>(`surat_${nomor}`);
  if (cached && Array.isArray(cached.ayat) && cached.ayat.length > 0) {
    memorySurahCache.set(nomor, cached);
    return cached;
  }

  const data = await fetchJson<SurahDetail>(`${BASE_URL}/surat/${nomor}`);
  if (!Array.isArray(data.ayat) || data.ayat.length === 0) {
    throw new Error('Ayat surah tidak tersedia');
  }

  memorySurahCache.set(nomor, data);
  writeCache(`surat_${nomor}`, data);
  return data;
}

/**
 * Fetch tafsir verbatim from equran.id API v2.
 */
export async function fetchSurahTafsir(nomor: number): Promise<SurahTafsir> {
  const fromMem = memoryTafsirCache.get(nomor);
  if (fromMem) return fromMem;

  const cached = readCache<SurahTafsir>(`tafsir_${nomor}`);
  if (cached && Array.isArray(cached.tafsir) && cached.tafsir.length > 0) {
    memoryTafsirCache.set(nomor, cached);
    return cached;
  }

  const data = await fetchJson<SurahTafsir>(`${BASE_URL}/tafsir/${nomor}`);
  if (!Array.isArray(data.tafsir) || data.tafsir.length === 0) {
    throw new Error('Tafsir surah tidak tersedia');
  }

  memoryTafsirCache.set(nomor, data);
  writeCache(`tafsir_${nomor}`, data);
  return data;
}

/**
 * Fetch Basmalah strictly from Al-Fatihah (surah 1) ayat 1 via API.
 * Never hardcoded.
 */
export async function fetchBasmalah(): Promise<BasmalahData> {
  if (memoryBasmalahCache.data) return memoryBasmalahCache.data;

  const cached = readCache<BasmalahData>('basmalah_fatihah_1');
  if (cached && cached.teksArab && cached.audio) {
    memoryBasmalahCache.data = cached;
    return cached;
  }

  const fatihah = await fetchJson<SurahDetail>(`${BASE_URL}/surat/1`);
  const ayat1 = fatihah.ayat?.find((a) => a.nomorAyat === 1);
  if (!ayat1) {
    throw new Error('Basmalah dari Al-Fatihah ayat 1 tidak ditemukan');
  }

  const basmalah: BasmalahData = {
    teksArab: ayat1.teksArab,
    teksLatin: ayat1.teksLatin,
    teksIndonesia: ayat1.teksIndonesia,
    audio: ayat1.audio,
  };

  memoryBasmalahCache.data = basmalah;
  writeCache('basmalah_fatihah_1', basmalah);
  return basmalah;
}

/**
 * Extract concise "Ceritanya" and "Amalan hari ini" purely from the API tafsir text
 * (extractive excerpts, no fabricated wording, labeled as draft for ustaz/guru review).
 */
export function buildDraftTafsirHighlights(tafsir: SurahTafsir): {
  ceritanya: string[];
  amalanHariIni: string[];
} {
  const combined = tafsir.tafsir
    .map((t) => stripHtmlPlain(t.teks))
    .join('\n\n');

  const sentences = combined
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.replace(/\s+/g, ' ').trim())
    .filter((s) => s.length >= 35 && s.length <= 280);

  const actionKeywords =
    /hendaklah|wajib|harus|beriman|bersyukur|memohon|berlindung|berbuat baik|menjauhi|mengingat|bertakwa|melaksanakan|salat|sedekah|sabar|jujur|tolong|ibadah|taat|memuliakan|membaca/i;

  const ceritanya: string[] = [];
  for (const s of sentences) {
    if (ceritanya.length >= 2) break;
    if (!ceritanya.includes(s)) ceritanya.push(s);
  }

  const amalanHariIni: string[] = [];
  for (const s of sentences) {
    if (amalanHariIni.length >= 2) break;
    if (actionKeywords.test(s) && !ceritanya.includes(s) && !amalanHariIni.includes(s)) {
      amalanHariIni.push(s);
    }
  }

  if (amalanHariIni.length === 0 && tafsir.tafsir.length > 0) {
    const lastText = stripHtmlPlain(tafsir.tafsir[tafsir.tafsir.length - 1].teks);
    const lastSentences = lastText
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.replace(/\s+/g, ' ').trim())
      .filter((s) => s.length >= 30 && s.length <= 280);
    if (lastSentences.length > 0) {
      amalanHariIni.push(lastSentences[lastSentences.length - 1]);
    }
  }

  return {
    ceritanya: ceritanya.length > 0 ? ceritanya : [stripHtmlPlain(tafsir.deskripsi)],
    amalanHariIni:
      amalanHariIni.length > 0
        ? amalanHariIni
        : ['Ringkasan amalan belum ditemukan otomatis dari teks tafsir. Silakan diskusikan bersama ustaz/guru atau orang tua.'],
  };
}
