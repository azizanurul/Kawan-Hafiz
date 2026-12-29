import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Mic,
  Pause,
  Play,
  RefreshCw,
  Square,
  Trash2,
  Volume2,
  Gamepad2,
} from 'lucide-react';
import {
  BadgeId,
  BasmalahData,
  ChildProfile,
  LearnStep,
  QariId,
  SetoranRating,
  SetoranRecord,
  SurahDetail,
  SurahProgressRecord,
  SurahSummary,
  SurahTafsir,
} from '../types';
import { CHARACTER_MAP, QARI_OPTIONS, toArabicIndic } from '../constants/game';
import {
  buildDraftTafsirHighlights,
  fetchBasmalah,
  fetchSurahDetail,
  fetchSurahTafsir,
  stripHtmlPlain,
} from '../services/quranApi';
import { CharacterAvatar, LuluHint } from './Scenery';

interface Props {
  surahs: SurahSummary[];
  surahNumber: number;
  initialStep: LearnStep;
  profile: ChildProfile;
  progress: SurahProgressRecord | undefined;
  setoranHistory: SetoranRecord[];
  qariId: QariId;
  onChangeQari: (qari: QariId) => void;
  onSelectSurah: (num: number) => void;
  onBackToMap: () => void;
  onStepChange: (surahNumber: number, step: LearnStep, ayah?: number) => void;
  onCompleteStep: (
    surahNumber: number,
    step: 'kenalan' | 'dengar' | 'pahami',
    awardBadge?: BadgeId
  ) => void;
  onLaunchMurajaah: (mode: 'sambung' | 'arti' | 'tebak' | 'mushaf', surahNumber: number) => void;
  onSaveSetoran: (
    surahNumber: number,
    ayahRange: string,
    rating: SetoranRating,
    note: string
  ) => Promise<void>;
}

const STEPS: { id: LearnStep; label: string }[] = [
  { id: 'kenalan', label: '1. Kenalan' },
  { id: 'dengar', label: '2. Dengar' },
  { id: 'pahami', label: '3. Pahami' },
  { id: 'murajaah', label: '4. Murajaah' },
  { id: 'setor', label: '5. Setor' },
];

export function LearnView({
  surahs,
  surahNumber,
  initialStep,
  profile,
  progress,
  setoranHistory,
  qariId,
  onChangeQari,
  onSelectSurah,
  onBackToMap,
  onStepChange,
  onCompleteStep,
  onLaunchMurajaah,
  onSaveSetoran,
}: Props) {
  const [step, setStep] = useState<LearnStep>(initialStep);
  const [surah, setSurah] = useState<SurahDetail | null>(null);
  const [basmalah, setBasmalah] = useState<BasmalahData | null>(null);
  const [tafsir, setTafsir] = useState<SurahTafsir | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tafsirLoading, setTafsirLoading] = useState(false);
  const [tafsirError, setTafsirError] = useState('');

  // Audio playback state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeAyatIndex, setActiveAyatIndex] = useState<number | 'basmalah' | null>(null);
  const [repeatCount, setRepeatCount] = useState<1 | 3 | 5>(1);
  const [currentRepeat, setCurrentRepeat] = useState(1);
  const [playbackRate, setPlaybackRate] = useState<0.75 | 0.85 | 1>(1);
  const [showLatin, setShowLatin] = useState(true);
  const [showTranslation, setShowTranslation] = useState(true);
  const [audioError, setAudioError] = useState('');
  const [continuousMode, setContinuousMode] = useState(false);
  const repeatRef = useRef(1);
  const continuousRef = useRef(false);

  // Setor Hafalan (strictly local MediaRecorder, NEVER uploaded)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [recordError, setRecordError] = useState('');
  const [ayahFrom, setAyahFrom] = useState(1);
  const [ayahTo, setAyahTo] = useState(1);
  const [setorNote, setSetorNote] = useState('');
  const [savingSetor, setSavingSetor] = useState(false);
  const [setorFeedback, setSetorFeedback] = useState('');

  const charInfo = CHARACTER_MAP[profile.avatarId] || CHARACTER_MAP.hafiz;

  useEffect(() => {
    setStep(initialStep);
  }, [initialStep, surahNumber]);

  const stopAudio = () => {
    continuousRef.current = false;
    setContinuousMode(false);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setIsPlaying(false);
    setActiveAyatIndex(null);
  };

  const loadSurahData = async () => {
    stopAudio();
    setLoading(true);
    setError('');
    try {
      const [detail, bas] = await Promise.all([
        fetchSurahDetail(surahNumber),
        fetchBasmalah(),
      ]);
      setSurah(detail);
      setBasmalah(bas);
      setAyahFrom(1);
      setAyahTo(detail.jumlahAyat);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengambil data surah.');
    } finally {
      setLoading(false);
    }
  };

  const loadTafsirData = async () => {
    setTafsirLoading(true);
    setTafsirError('');
    try {
      const data = await fetchSurahTafsir(surahNumber);
      setTafsir(data);
    } catch (err) {
      setTafsirError(err instanceof Error ? err.message : 'Gagal mengambil tafsir.');
    } finally {
      setTafsirLoading(false);
    }
  };

  useEffect(() => {
    setTafsir(null);
    void loadSurahData();
    return () => {
      stopAudio();
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [surahNumber]);

  useEffect(() => {
    if (step === 'pahami' && !tafsir && !tafsirLoading) {
      void loadTafsirData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, surahNumber]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  useEffect(() => {
    if (!recording) return;
    const timer = window.setInterval(() => setRecordSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [recording]);

  const playUrl = (url: string, target: number | 'basmalah', isContinuous: boolean) => {
    if (!url) {
      setAudioError('Tautan audio qari ini belum tersedia.');
      return;
    }
    setAudioError('');
    if (!audioRef.current) {
      audioRef.current = new Audio();
    }
    const audio = audioRef.current;
    audio.pause();
    audio.src = url;
    audio.playbackRate = playbackRate;
    setActiveAyatIndex(target);
    setIsPlaying(true);
    continuousRef.current = isContinuous;
    setContinuousMode(isContinuous);

    if (typeof target === 'number') {
      onStepChange(surahNumber, step, target);
    }

    audio.onended = () => {
      if (repeatRef.current < repeatCount) {
        repeatRef.current += 1;
        setCurrentRepeat(repeatRef.current);
        audio.currentTime = 0;
        void audio.play().catch(() => setAudioError('Audio belum dapat diputar otomatis.'));
        return;
      }
      repeatRef.current = 1;
      setCurrentRepeat(1);

      if (continuousRef.current && surah) {
        if (target === 'basmalah') {
          const first = surah.ayat[0];
          if (first) {
            playUrl(first.audio[qariId] || first.audio['05'], first.nomorAyat, true);
            return;
          }
        } else {
          const next = surah.ayat.find((a) => a.nomorAyat === target + 1);
          if (next) {
            playUrl(next.audio[qariId] || next.audio['05'], next.nomorAyat, true);
            return;
          }
        }
        // Finished whole surah calmly!
        onCompleteStep(surahNumber, 'dengar', 'telinga_cermat');
      }
      setIsPlaying(false);
      setActiveAyatIndex(null);
      setContinuousMode(false);
    };

    audio.onerror = () => {
      setIsPlaying(false);
      setActiveAyatIndex(null);
      setAudioError('Audio belum bisa dimuat. Periksa internet lalu coba lagi.');
    };

    void audio.play().catch(() => {
      setIsPlaying(false);
      setAudioError('Ketuk tombol Putar sekali lagi untuk memulai tilawah.');
    });
  };

  const handlePlayAll = () => {
    if (isPlaying && continuousMode) {
      stopAudio();
      return;
    }
    repeatRef.current = 1;
    setCurrentRepeat(1);
    if (basmalah) {
      playUrl(basmalah.audio[qariId] || basmalah.audio['05'], 'basmalah', true);
    } else if (surah?.ayat[0]) {
      playUrl(surah.ayat[0].audio[qariId] || surah.ayat[0].audio['05'], 1, true);
    }
  };

  const handleStepSelect = (nextStep: LearnStep) => {
    if (nextStep !== 'dengar') stopAudio();
    setStep(nextStep);
    onStepChange(surahNumber, nextStep);
  };

  const startRecording = async () => {
    setRecordError('');
    setSetorFeedback('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setRecordError('Peramban ini belum mendukung perekaman suara.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (recordedUrl) URL.revokeObjectURL(recordedUrl);
        setRecordedUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
      };
      mediaRecorderRef.current = recorder;
      setRecordSeconds(0);
      recorder.start();
      setRecording(true);
    } catch {
      setRecordError('Izin mikrofon belum diberikan. Aktifkan izin mikrofon bila ingin merekam suara.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
    }
  };

  const clearRecording = () => {
    if (recordedUrl) URL.revokeObjectURL(recordedUrl);
    setRecordedUrl(null);
    setRecordSeconds(0);
  };

  const handleSaveRating = async (rating: SetoranRating) => {
    if (!surah) return;
    setSavingSetor(true);
    setSetorFeedback('');
    const from = Math.min(ayahFrom, ayahTo);
    const to = Math.max(ayahFrom, ayahTo);
    const range = from === to ? `Ayat ${from}` : `Ayat ${from}–${to}`;
    try {
      await onSaveSetoran(surahNumber, range, rating, setorNote);
      setSetorNote('');
      setSetorFeedback(
        rating === 'lancar'
          ? 'MasyaAllah, penilaian Lancar tersimpan! Lencana Hafal Surah diraih.'
          : rating === 'cukup'
          ? 'Penilaian tersimpan. Sedikit lagi makin lancar ya!'
          : 'Penilaian tersimpan. Kita ulangi pelan-pelan bersama ya.'
      );
    } catch {
      setSetorFeedback('Belum bisa menyimpan catatan penilaian. Coba lagi sebentar.');
    } finally {
      setSavingSetor(false);
    }
  };

  const currentIdx = surahs.findIndex((s) => s.nomor === surahNumber);
  const prevSurah = currentIdx >= 0 && currentIdx < surahs.length - 1 ? surahs[currentIdx + 1] : null; // older/smaller number (next in 114->78 order)
  const nextSurah = currentIdx > 0 ? surahs[currentIdx - 1] : null;

  const surahSetoran = setoranHistory.filter((r) => r.surahNumber === surahNumber).slice(0, 6);
  const highlights = tafsir ? buildDraftTafsirHighlights(tafsir) : null;

  return (
    <div className="space-y-5 pb-10">
      {/* Top Surah Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            stopAudio();
            onBackToMap();
          }}
          className="min-h-[44px] px-4 rounded-2xl bg-[#f4eedf] dark:bg-[#223044] border border-[#dfd5be] dark:border-[#374b66] font-bold text-sm flex items-center gap-2 whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          Peta Juz 30
        </button>

        <div className="flex items-center gap-2">
          <select
            aria-label="Pilih surah Juz 30"
            value={surahNumber}
            onChange={(e) => onSelectSurah(Number(e.target.value))}
            className="min-h-[44px] px-3.5 rounded-2xl bg-[#f4eedf] dark:bg-[#223044] border border-[#dfd5be] dark:border-[#374b66] text-sm font-bold"
          >
            {surahs.map((s) => (
              <option key={s.nomor} value={s.nomor}>
                {s.nomor}. {s.namaLatin} ({s.jumlahAyat})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 5-Step Flow Bar */}
      <nav
        aria-label="Tahapan belajar surah"
        className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar"
      >
        {STEPS.map((st) => {
          const active = step === st.id;
          const done =
            (st.id === 'kenalan' && progress?.kenalanDone) ||
            (st.id === 'dengar' && progress?.dengarDone) ||
            (st.id === 'pahami' && progress?.pahamiDone) ||
            (st.id === 'murajaah' && progress?.murajaahDone) ||
            (st.id === 'setor' && progress?.setorDone);
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => handleStepSelect(st.id)}
              className={`min-h-[44px] px-4 rounded-2xl text-sm font-bold whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-colors ${
                active
                  ? 'bg-[#3b6b94] text-[#fbf7ec]'
                  : done
                  ? 'bg-[#e0f3e1] dark:bg-[#223c32] text-[#2e4466] dark:text-[#eef2f7]'
                  : 'bg-[#f4eedf] dark:bg-[#223044] text-[#556a88] dark:text-[#b9c8dc]'
              }`}
            >
              {done && !active && <CheckCircle2 className="w-3.5 h-3.5 text-[#3f7a53] dark:text-[#8fd1a3]" />}
              {st.label}
            </button>
          );
        })}
      </nav>

      {/* Main Content */}
      {loading ? (
        <div className="rounded-3xl p-12 text-center surface-card space-y-3">
          <div className="w-10 h-10 mx-auto rounded-full border-4 border-[#bfe0f5] border-t-[#3b6b94] animate-spin" />
          <p className="font-bold">Mengambil ayat asli Surah {surahNumber} dari equran.id...</p>
        </div>
      ) : error || !surah ? (
        <div className="rounded-3xl p-8 text-center bg-[#ffe5da] dark:bg-[#432d27] border border-[#e6a488] dark:border-[#7d5246] space-y-4">
          <p className="font-bold text-[#7d3624] dark:text-[#f5c2b3]">
            Maaf, data surah belum berhasil dimuat ({error}).
          </p>
          <button
            type="button"
            onClick={loadSurahData}
            className="min-h-[48px] px-6 rounded-2xl bg-[#3b6b94] text-[#fbf7ec] font-bold inline-flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Coba lagi
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Header card with Surah title & unnumbered Basmalah */}
          <section className="rounded-3xl p-5 sm:p-6 surface-card text-center space-y-2">
            <p className="text-xs font-bold text-[#556a88] dark:text-[#b9c8dc] tabular-nums">
              Surah ke-{surah.nomor} · {surah.tempatTurun} · {surah.jumlahAyat} ayat
            </p>
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#2e4466] dark:text-[#eef2f7]">
                {surah.namaLatin}
              </h1>
              <span className="font-quran-compact text-3xl text-[#2e4466] dark:text-[#eef2f7]">
                {surah.nama}
              </span>
            </div>
            <p className="text-sm font-semibold text-[#3f7a53] dark:text-[#8fd1a3]">
              Artinya: &ldquo;{surah.arti}&rdquo;
            </p>

            {/* Unnumbered Basmalah from API Al-Fatihah ayat 1 */}
            {basmalah && (
              <div
                className={`mt-4 pt-4 border-t border-[#dfd5be] dark:border-[#374b66] rounded-2xl px-3 py-2 transition-colors ${
                  activeAyatIndex === 'basmalah'
                    ? 'bg-[#fff4cf] dark:bg-[#564a2d]'
                    : ''
                }`}
              >
                <p className="font-quran text-[#2e4466] dark:text-[#eef2f7] text-center">
                  {basmalah.teksArab}
                </p>
                {showLatin && (
                  <p className="text-xs sm:text-sm text-[#556a88] dark:text-[#b9c8dc] mt-1">
                    {basmalah.teksLatin}
                  </p>
                )}
              </div>
            )}
          </section>

          {/* STEP 1: KENALAN */}
          {step === 'kenalan' && (
            <section className="space-y-5">
              <div className="rounded-3xl p-6 surface-card space-y-4">
                <div className="flex items-center gap-4">
                  <CharacterAvatar avatarId={profile.avatarId} size="lg" rounded="rounded-3xl" />
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-[#3f7a53] dark:text-[#8fd1a3]">
                      Kenalan dengan Surah
                    </p>
                    <h2 className="font-display text-2xl font-bold">
                      {surah.namaLatin} ({surah.arti})
                    </h2>
                    <p className="text-sm text-[#556a88] dark:text-[#b9c8dc] tabular-nums">
                      Terdiri dari {surah.jumlahAyat} ayat · Diturunkan di {surah.tempatTurun}
                    </p>
                  </div>
                </div>
                <p className="text-base leading-relaxed text-[#2e4466] dark:text-[#eef2f7] whitespace-pre-line">
                  {stripHtmlPlain(surah.deskripsi)}
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      onCompleteStep(surahNumber, 'kenalan');
                      handleStepSelect('dengar');
                    }}
                    className="min-h-[48px] px-6 rounded-2xl bg-[#3b6b94] hover:bg-[#2f5779] text-[#fbf7ec] font-bold flex items-center gap-2"
                  >
                    Lanjut ke Dengar &amp; Tirukan
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* STEP 2: DENGAR & TIRUKAN */}
          {step === 'dengar' && (
            <section className="space-y-4">
              {/* Calm companion strip (never covers ayat) */}
              <div className="flex items-center justify-between gap-4 rounded-3xl px-4 py-3 bg-[#e0f3e1]/75 dark:bg-[#223c32] border border-[#96c99b] dark:border-[#4b7d60]">
                <div className="flex items-center gap-3 min-w-0">
                  <CharacterAvatar avatarId={profile.avatarId} size="sm" listening={isPlaying} />
                  <p className="text-sm font-bold text-[#2e4466] dark:text-[#eef2f7] leading-snug">
                    {isPlaying
                      ? `${charInfo.name} sedang diam menyimak tilawah bersama kamu.`
                      : 'Tekan Putar Semua untuk menyimak mulai dari Basmalah hingga ayat terakhir.'}
                  </p>
                </div>
              </div>

              {/* Playback toolbar */}
              <div className="rounded-3xl p-4 surface-card space-y-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handlePlayAll}
                    className="min-h-[48px] px-5 rounded-2xl bg-[#3b6b94] hover:bg-[#2f5779] text-[#fbf7ec] font-bold flex items-center gap-2 whitespace-nowrap"
                  >
                    {isPlaying && continuousMode ? (
                      <>
                        <Pause className="w-5 h-5" />
                        Jeda Tilawah
                      </>
                    ) : (
                      <>
                        <Play className="w-5 h-5" />
                        Putar Semua
                      </>
                    )}
                  </button>

                  {isPlaying && (
                    <button
                      type="button"
                      onClick={stopAudio}
                      className="min-h-[48px] px-4 rounded-2xl bg-[#f4eedf] dark:bg-[#2b3c54] font-bold text-sm flex items-center gap-1.5"
                    >
                      <Square className="w-4 h-4" />
                      Stop
                    </button>
                  )}

                  <select
                    aria-label="Pilih qari"
                    value={qariId}
                    onChange={(e) => {
                      stopAudio();
                      onChangeQari(e.target.value as QariId);
                    }}
                    className="min-h-[48px] px-3 rounded-2xl bg-[#f4eedf] dark:bg-[#2b3c54] border border-[#dfd5be] dark:border-[#374b66] text-sm font-bold flex-1 min-w-[180px]"
                  >
                    {QARI_OPTIONS.map((q) => (
                      <option key={q.id} value={q.id}>
                        {q.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-sm">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-[#556a88] dark:text-[#b9c8dc]">Ulang:</span>
                    {([1, 3, 5] as const).map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => setRepeatCount(cnt)}
                        className={`min-h-[38px] px-3 rounded-xl font-bold tabular-nums ${
                          repeatCount === cnt
                            ? 'bg-[#ffe9a8] dark:bg-[#564a2d] text-[#2e4466] dark:text-[#eef2f7]'
                            : 'bg-[#f4eedf] dark:bg-[#2b3c54] text-[#556a88] dark:text-[#b9c8dc]'
                        }`}
                      >
                        {cnt}x
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-[#556a88] dark:text-[#b9c8dc]">Tempo:</span>
                    {([0.75, 0.85, 1] as const).map((rt) => (
                      <button
                        key={rt}
                        type="button"
                        onClick={() => setPlaybackRate(rt)}
                        className={`min-h-[38px] px-3 rounded-xl font-bold tabular-nums ${
                          playbackRate === rt
                            ? 'bg-[#bfe0f5] dark:bg-[#2c4361] text-[#2e4466] dark:text-[#eef2f7]'
                            : 'bg-[#f4eedf] dark:bg-[#2b3c54] text-[#556a88] dark:text-[#b9c8dc]'
                        }`}
                      >
                        {rt === 1 ? 'Normal' : `${rt}x`}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2 ml-auto">
                    <button
                      type="button"
                      onClick={() => setShowLatin((v) => !v)}
                      className={`min-h-[38px] px-3 rounded-xl text-xs font-bold ${
                        showLatin ? 'bg-[#e0f3e1] dark:bg-[#223c32]' : 'bg-[#f4eedf] dark:bg-[#2b3c54]'
                      }`}
                    >
                      Latin {showLatin ? 'On' : 'Off'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowTranslation((v) => !v)}
                      className={`min-h-[38px] px-3 rounded-xl text-xs font-bold ${
                        showTranslation ? 'bg-[#e0f3e1] dark:bg-[#223c32]' : 'bg-[#f4eedf] dark:bg-[#2b3c54]'
                      }`}
                    >
                      Arti {showTranslation ? 'On' : 'Off'}
                    </button>
                  </div>
                </div>

                {audioError && (
                  <p className="text-sm font-semibold text-[#b55d45] dark:text-[#f0a893]">
                    {audioError}
                  </p>
                )}
              </div>

              {/* Basmalah playable row (no verse number!) */}
              {basmalah && (
                <div
                  className={`rounded-3xl p-4 border-2 flex flex-col sm:flex-row sm:items-center gap-3 transition-colors ${
                    activeAyatIndex === 'basmalah'
                      ? 'bg-[#fff4cf] dark:bg-[#564a2d] border-[#d6b050]'
                      : 'surface-card'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      repeatRef.current = 1;
                      setCurrentRepeat(1);
                      playUrl(basmalah.audio[qariId] || basmalah.audio['05'], 'basmalah', false);
                    }}
                    className="min-w-[44px] min-h-[44px] rounded-2xl bg-[#dceefa] dark:bg-[#2c4361] text-[#2e4466] dark:text-[#eef2f7] flex items-center justify-center shrink-0"
                    aria-label="Putar Basmalah"
                  >
                    <Volume2 className="w-5 h-5" />
                  </button>
                  <div className="flex-1 min-w-0 space-y-1">
                    <p className="font-quran text-right text-[#2e4466] dark:text-[#eef2f7]">
                      {basmalah.teksArab}
                    </p>
                    {showLatin && (
                      <p className="text-sm font-semibold text-[#3b6b94] dark:text-[#9bc5e6]">
                        {basmalah.teksLatin}
                      </p>
                    )}
                    {showTranslation && (
                      <p className="text-sm text-[#556a88] dark:text-[#b9c8dc]">
                        {basmalah.teksIndonesia}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Ayat list */}
              <div className="space-y-3">
                {surah.ayat.map((ayat) => {
                  const active = activeAyatIndex === ayat.nomorAyat;
                  return (
                    <article
                      key={ayat.nomorAyat}
                      className={`rounded-3xl p-4 sm:p-5 border-2 transition-colors space-y-2.5 ${
                        active
                          ? 'bg-[#fff4cf] dark:bg-[#564a2d] border-[#d6b050]'
                          : 'surface-card'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="w-9 h-9 rounded-full bg-[#e0f3e1] dark:bg-[#223c32] font-bold text-sm flex items-center justify-center tabular-nums">
                            {ayat.nomorAyat}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              repeatRef.current = 1;
                              setCurrentRepeat(1);
                              playUrl(ayat.audio[qariId] || ayat.audio['05'], ayat.nomorAyat, false);
                            }}
                            className="min-w-[44px] min-h-[44px] rounded-2xl bg-[#dceefa] dark:bg-[#2c4361] flex items-center justify-center text-[#2e4466] dark:text-[#eef2f7]"
                            aria-label={`Putar ayat ${ayat.nomorAyat}`}
                          >
                            {active && isPlaying ? (
                              <Pause className="w-5 h-5" />
                            ) : (
                              <Play className="w-5 h-5" />
                            )}
                          </button>
                          {active && isPlaying && repeatCount > 1 && (
                            <span className="text-xs font-bold text-[#a87624] dark:text-[#f0cf7d] tabular-nums">
                              {currentRepeat}/{repeatCount}
                            </span>
                          )}
                        </div>
                        <p className="font-quran text-right flex-1 text-[#2e4466] dark:text-[#eef2f7]">
                          {ayat.teksArab}{' '}
                          <span className="text-[#8a7545] dark:text-[#f0cf7d] text-[0.75em] mx-1">
                            ﴿{toArabicIndic(ayat.nomorAyat)}﴾
                          </span>
                        </p>
                      </div>

                      {showLatin && (
                        <p className="text-sm font-semibold text-[#3b6b94] dark:text-[#9bc5e6]">
                          {ayat.teksLatin}
                        </p>
                      )}
                      {showTranslation && (
                        <p className="text-sm sm:text-[15px] text-[#556a88] dark:text-[#b9c8dc] leading-relaxed">
                          {ayat.teksIndonesia}
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>

              <div className="flex flex-wrap justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    onCompleteStep(surahNumber, 'dengar', 'telinga_cermat');
                    handleStepSelect('pahami');
                  }}
                  className="min-h-[48px] px-6 rounded-2xl bg-[#3f7a53] hover:bg-[#326343] text-[#fbf7ec] font-bold flex items-center gap-2"
                >
                  <CheckCircle2 className="w-5 h-5" />
                  Selesai Menyimak &amp; Lanjut Pahami
                </button>
              </div>
            </section>
          )}

          {/* STEP 3: PAHAMI */}
          {step === 'pahami' && (
            <section className="space-y-4">
              <div className="rounded-3xl p-4 bg-[#fff4cf] dark:bg-[#3f3622] border border-[#e6cf8b] dark:border-[#6e5f36] text-sm font-bold text-[#7a5a18] dark:text-[#f0cf7d]">
                Draf, menunggu pemeriksaan ustaz/guru — ringkasan di bawah diambil otomatis dari teks tafsir API equran.id.
              </div>

              {tafsirLoading ? (
                <div className="rounded-3xl p-10 text-center surface-card space-y-3">
                  <div className="w-8 h-8 mx-auto rounded-full border-4 border-[#bfe3c0] border-t-[#3f7a53] animate-spin" />
                  <p className="font-bold text-sm">Memuat tafsir dari equran.id...</p>
                </div>
              ) : tafsirError ? (
                <div className="rounded-3xl p-6 text-center bg-[#ffe5da] dark:bg-[#432d27] space-y-3">
                  <p className="text-sm font-bold text-[#7d3624] dark:text-[#f5c2b3]">
                    Tafsir belum dapat dimuat ({tafsirError}).
                  </p>
                  <button
                    type="button"
                    onClick={loadTafsirData}
                    className="min-h-[44px] px-5 rounded-2xl bg-[#3b6b94] text-[#fbf7ec] font-bold text-sm"
                  >
                    Coba lagi
                  </button>
                </div>
              ) : highlights ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-3xl p-5 bg-[#dceefa]/80 dark:bg-[#22354e] border border-[#b4d3ea] dark:border-[#3c5a7d] space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-display text-xl font-bold flex items-center gap-2">
                        <BookOpen className="w-5 h-5 text-[#3b6b94] dark:text-[#9bc5e6]" />
                        Ceritanya
                      </h2>
                    </div>
                    <p className="text-xs font-bold text-[#556a88] dark:text-[#b9c8dc]">
                      Draf, menunggu pemeriksaan ustaz/guru
                    </p>
                    <ul className="space-y-2 text-sm sm:text-[15px] leading-relaxed">
                      {highlights.ceritanya.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-3xl p-5 bg-[#e0f3e1]/80 dark:bg-[#223c32] border border-[#96c99b] dark:border-[#4b7d60] space-y-2.5">
                    <h2 className="font-display text-xl font-bold">Amalan hari ini</h2>
                    <p className="text-xs font-bold text-[#3f7a53] dark:text-[#8fd1a3]">
                      Draf, menunggu pemeriksaan ustaz/guru
                    </p>
                    <ul className="space-y-2 text-sm sm:text-[15px] leading-relaxed">
                      {highlights.amalanHariIni.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : null}

              {/* Translation per ayat */}
              <div className="rounded-3xl p-5 surface-card space-y-3">
                <h2 className="font-display text-xl font-bold">Terjemahan Tiap Ayat</h2>
                <div className="divide-y divide-[#dfd5be] dark:divide-[#374b66]">
                  {surah.ayat.map((a) => (
                    <div key={a.nomorAyat} className="py-3 flex gap-3 items-start">
                      <span className="w-8 h-8 rounded-full bg-[#f4eedf] dark:bg-[#2b3c54] text-xs font-bold flex items-center justify-center shrink-0 tabular-nums mt-0.5">
                        {a.nomorAyat}
                      </span>
                      <div className="space-y-1 flex-1 min-w-0">
                        <p className="text-sm sm:text-[15px] leading-relaxed">
                          {a.teksIndonesia}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {tafsir && (
                <details className="rounded-3xl p-5 surface-card">
                  <summary className="cursor-pointer font-bold text-sm">
                    Lihat teks tafsir lengkap dari equran.id (untuk guru/orang tua)
                  </summary>
                  <div className="mt-4 space-y-3 text-sm leading-relaxed text-[#556a88] dark:text-[#b9c8dc]">
                    {tafsir.tafsir.map((t) => (
                      <div key={t.ayat}>
                        <strong className="text-[#2e4466] dark:text-[#eef2f7]">
                          Ayat {t.ayat}:
                        </strong>{' '}
                        {stripHtmlPlain(t.teks)}
                      </div>
                    ))}
                  </div>
                </details>
              )}

              <button
                type="button"
                onClick={() => {
                  onCompleteStep(surahNumber, 'pahami', 'sahabat_makna');
                  handleStepSelect('murajaah');
                }}
                className="min-h-[48px] px-6 rounded-2xl bg-[#3f7a53] hover:bg-[#326343] text-[#fbf7ec] font-bold flex items-center gap-2"
              >
                <CheckCircle2 className="w-5 h-5" />
                Sudah Paham &amp; Lanjut Murajaah
              </button>
            </section>
          )}

          {/* STEP 4: MURAJAAH */}
          {step === 'murajaah' && (
            <section className="space-y-4">
              <LuluHint message="Pilih permainan Murajaah yang kamu suka untuk menguatkan hafalan surah ini!" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  {
                    id: 'mushaf' as const,
                    title: 'Susun Mushaf',
                    desc: 'Susun potongan ayat ke dalam halaman mushaf krem berangka Arab.',
                    bg: 'bg-[#fff4cf] dark:bg-[#3f3622] border-[#dec16c] dark:border-[#7a6638]',
                  },
                  {
                    id: 'sambung' as const,
                    title: 'Sambung Ayat',
                    desc: 'Lanjutkan bunyi ayat berikutnya yang tepat.',
                    bg: 'bg-[#dceefa] dark:bg-[#22354e] border-[#88b9dc] dark:border-[#4a6f96]',
                  },
                  {
                    id: 'arti' as const,
                    title: 'Cocokkan Arti',
                    desc: 'Pasangkan ayat dengan terjemahan Indonesianya.',
                    bg: 'bg-[#e0f3e1] dark:bg-[#223c32] border-[#8bc290] dark:border-[#4b7d60]',
                  },
                  {
                    id: 'tebak' as const,
                    title: 'Tebak Ayat',
                    desc: 'Simak audio qari atau baca teks lalu tebak nomor ayatnya.',
                    bg: 'bg-[#ffe5da] dark:bg-[#432d27] border-[#e6a488] dark:border-[#7d5246]',
                  },
                ].map((game) => (
                  <button
                    key={game.id}
                    type="button"
                    onClick={() => onLaunchMurajaah(game.id, surahNumber)}
                    className={`rounded-3xl p-5 border-2 text-left space-y-2 transition-transform active:scale-[0.98] ${game.bg}`}
                  >
                    <Gamepad2 className="w-6 h-6 text-[#2e4466] dark:text-[#eef2f7]" />
                    <h3 className="font-display text-xl font-bold">{game.title}</h3>
                    <p className="text-sm text-[#556a88] dark:text-[#b9c8dc]">{game.desc}</p>
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => handleStepSelect('setor')}
                className="min-h-[48px] px-6 rounded-2xl bg-[#3b6b94] text-[#fbf7ec] font-bold inline-flex items-center gap-2"
              >
                Lanjut ke Setor Hafalan
                <ArrowRight className="w-4 h-4" />
              </button>
            </section>
          )}

          {/* STEP 5: SETOR HAFALAN */}
          {step === 'setor' && (
            <section className="space-y-4">
              <div className="rounded-3xl p-5 sm:p-6 surface-card space-y-4">
                <div>
                  <h2 className="font-display text-2xl font-bold">Setor Hafalan ke Orang Tua / Guru</h2>
                  <p className="text-sm text-[#556a88] dark:text-[#b9c8dc]">
                    Rekaman suara hanya tersimpan sementara di perangkat ini dan <strong>tidak dikirim ke server</strong>. Penilaian dilakukan langsung oleh guru atau orang tua (tanpa penilaian tajwid otomatis).
                  </p>
                </div>

                {/* Local Recorder */}
                <div className="rounded-2xl p-4 bg-[#f4eedf] dark:bg-[#1c2838] border border-[#dfd5be] dark:border-[#374b66] space-y-3">
                  <div className="flex flex-wrap items-center gap-3">
                    {!recording ? (
                      <button
                        type="button"
                        onClick={startRecording}
                        className="min-h-[48px] px-5 rounded-2xl bg-[#b55d45] hover:bg-[#994c37] text-[#fbf7ec] font-bold flex items-center gap-2"
                      >
                        <Mic className="w-5 h-5" />
                        Mulai Rekam
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={stopRecording}
                        className="min-h-[48px] px-5 rounded-2xl bg-[#2e4466] text-[#fbf7ec] font-bold flex items-center gap-2"
                      >
                        <Square className="w-4 h-4" />
                        Selesai ({recordSeconds} detik)
                      </button>
                    )}

                    {recordedUrl && (
                      <button
                        type="button"
                        onClick={clearRecording}
                        className="min-h-[44px] px-4 rounded-2xl bg-[#ffe5da] dark:bg-[#432d27] text-[#7d3624] dark:text-[#f5c2b3] font-bold text-sm flex items-center gap-1.5"
                      >
                        <Trash2 className="w-4 h-4" />
                        Hapus Rekaman
                      </button>
                    )}
                  </div>

                  {recordError && (
                    <p className="text-sm font-semibold text-[#b55d45] dark:text-[#f0a893]">
                      {recordError}
                    </p>
                  )}

                  {recordedUrl && (
                    <audio controls src={recordedUrl} className="w-full" />
                  )}
                </div>

                {/* Parent / Teacher evaluation */}
                <div className="space-y-3 pt-2 border-t border-[#dfd5be] dark:border-[#374b66]">
                  <h3 className="font-bold text-base">Penilaian Guru / Orang Tua</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold mb-1">Dari ayat</label>
                      <select
                        value={ayahFrom}
                        onChange={(e) => setAyahFrom(Number(e.target.value))}
                        className="w-full min-h-[44px] px-3 rounded-xl bg-[#fbf7ec] dark:bg-[#1c2838] border border-[#dfd5be] dark:border-[#374b66] tabular-nums"
                      >
                        {surah.ayat.map((a) => (
                          <option key={a.nomorAyat} value={a.nomorAyat}>
                            Ayat {a.nomorAyat}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1">Sampai ayat</label>
                      <select
                        value={ayahTo}
                        onChange={(e) => setAyahTo(Number(e.target.value))}
                        className="w-full min-h-[44px] px-3 rounded-xl bg-[#fbf7ec] dark:bg-[#1c2838] border border-[#dfd5be] dark:border-[#374b66] tabular-nums"
                      >
                        {surah.ayat.map((a) => (
                          <option key={a.nomorAyat} value={a.nomorAyat}>
                            Ayat {a.nomorAyat}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1">Catatan singkat (opsional)</label>
                    <textarea
                      rows={2}
                      maxLength={300}
                      value={setorNote}
                      onChange={(e) => setSetorNote(e.target.value)}
                      placeholder="Contoh: Bacaan tenang, ulangi lagi panjang pendek ayat 3."
                      className="w-full p-3 rounded-2xl bg-[#fbf7ec] dark:bg-[#1c2838] border border-[#dfd5be] dark:border-[#374b66] text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <button
                      type="button"
                      disabled={savingSetor}
                      onClick={() => handleSaveRating('lancar')}
                      className="min-h-[50px] px-4 rounded-2xl bg-[#3f7a53] hover:bg-[#326343] text-[#fbf7ec] font-bold disabled:opacity-60"
                    >
                      Lancar
                    </button>
                    <button
                      type="button"
                      disabled={savingSetor}
                      onClick={() => handleSaveRating('cukup')}
                      className="min-h-[50px] px-4 rounded-2xl bg-[#d6a63e] hover:bg-[#b88d32] text-[#1c2838] font-bold disabled:opacity-60"
                    >
                      Perlu Latihan
                    </button>
                    <button
                      type="button"
                      disabled={savingSetor}
                      onClick={() => handleSaveRating('ulangi')}
                      className="min-h-[50px] px-4 rounded-2xl bg-[#ffe5da] dark:bg-[#432d27] border border-[#e6a488] dark:border-[#7d5246] text-[#7d3624] dark:text-[#f5c2b3] font-bold disabled:opacity-60"
                    >
                      Ulang Lagi
                    </button>
                  </div>

                  {setorFeedback && (
                    <p className="text-sm font-bold text-[#3f7a53] dark:text-[#8fd1a3]">
                      {setorFeedback}
                    </p>
                  )}
                </div>
              </div>

              {surahSetoran.length > 0 && (
                <div className="rounded-3xl p-5 surface-card space-y-3">
                  <h3 className="font-display text-lg font-bold">Riwayat Setor Surah Ini</h3>
                  <div className="divide-y divide-[#dfd5be] dark:divide-[#374b66]">
                    {surahSetoran.map((rec) => (
                      <div key={rec.id} className="py-2.5 flex items-start justify-between gap-3 text-sm">
                        <div>
                          <p className="font-bold">
                            {rec.ayahRange} ·{' '}
                            {rec.rating === 'lancar'
                              ? 'Lancar'
                              : rec.rating === 'cukup'
                              ? 'Perlu Latihan'
                              : 'Ulang Lagi'}
                          </p>
                          {rec.note && (
                            <p className="text-xs text-[#556a88] dark:text-[#b9c8dc]">{rec.note}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Previous / Next Surah Footer */}
          <div className="flex items-center justify-between gap-3 pt-2">
            {nextSurah ? (
              <button
                type="button"
                onClick={() => onSelectSurah(nextSurah.nomor)}
                className="min-h-[44px] px-4 rounded-2xl bg-[#f4eedf] dark:bg-[#223044] text-sm font-bold flex items-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" />
                {nextSurah.namaLatin}
              </button>
            ) : (
              <div />
            )}
            {prevSurah && (
              <button
                type="button"
                onClick={() => onSelectSurah(prevSurah.nomor)}
                className="min-h-[44px] px-4 rounded-2xl bg-[#f4eedf] dark:bg-[#223044] text-sm font-bold flex items-center gap-1.5"
              >
                {prevSurah.namaLatin}
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
