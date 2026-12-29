import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Gamepad2,
  Play,
  RefreshCw,
  Volume2,
} from 'lucide-react';
import {
  AyahItem,
  BasmalahData,
  MurajaahGameMode,
  MurajaahScheduleRecord,
  QariId,
  SurahDetail,
  SurahSummary,
} from '../types';
import {
  formatShortDate,
  MURAJAAH_INTERVALS_DAYS,
  toArabicIndic,
} from '../constants/game';
import { fetchBasmalah, fetchSurahDetail } from '../services/quranApi';
import { LuluHint } from './Scenery';
import { SusunMushafGame } from './SusunMushafGame';

interface Props {
  surahs: SurahSummary[];
  initialSurahNumber: number;
  initialMode: MurajaahGameMode;
  qariId: QariId;
  murajaahMap: Record<number, MurajaahScheduleRecord>;
  onRecordMurajaah: (
    surahNumber: number,
    isCorrect: boolean,
    mode: Exclude<MurajaahGameMode, 'menu'>,
    scorePct: number
  ) => void;
}

function shuffle<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function MurajaahView({
  surahs,
  initialSurahNumber,
  initialMode,
  qariId,
  murajaahMap,
  onRecordMurajaah,
}: Props) {
  const [selectedSurah, setSelectedSurah] = useState(initialSurahNumber);
  const [mode, setMode] = useState<MurajaahGameMode>(initialMode);
  const [surah, setSurah] = useState<SurahDetail | null>(null);
  const [basmalah, setBasmalah] = useState<BasmalahData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Quiz state for Sambung / Arti / Tebak
  const [questionIndex, setQuestionIndex] = useState(0);
  const [seed, setSeed] = useState(0);
  const [chosenAnswer, setChosenAnswer] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    setSelectedSurah(initialSurahNumber);
  }, [initialSurahNumber]);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  };

  const loadData = async (num: number) => {
    stopAudio();
    setLoading(true);
    setError('');
    try {
      const [detail, bas] = await Promise.all([fetchSurahDetail(num), fetchBasmalah()]);
      setSurah(detail);
      setBasmalah(bas);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data surah.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (mode !== 'menu') {
      void loadData(selectedSurah);
      setQuestionIndex(0);
      setChosenAnswer(null);
      setCorrectCount(0);
      setQuizFinished(false);
      setSeed((s) => s + 1);
    }
    return () => stopAudio();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, selectedSurah]);

  const questions = useMemo(() => {
    void seed;
    if (!surah || surah.ayat.length < 2) return [];
    const total = Math.min(5, mode === 'sambung' ? surah.ayat.length - 1 : surah.ayat.length);

    if (mode === 'sambung') {
      const indices = shuffle(
        Array.from({ length: surah.ayat.length - 1 }, (_, i) => i)
      ).slice(0, total);
      return indices.map((idx) => {
        const promptAyah = surah.ayat[idx];
        const answerAyah = surah.ayat[idx + 1];
        const distractors = shuffle(
          surah.ayat.filter((a) => a.nomorAyat !== answerAyah.nomorAyat)
        ).slice(0, 3);
        const options = shuffle([answerAyah, ...distractors]);
        return { promptAyah, answerAyah, options };
      });
    }

    if (mode === 'arti' || mode === 'tebak') {
      const chosen = shuffle(surah.ayat).slice(0, total);
      return chosen.map((target) => {
        const distractors = shuffle(
          surah.ayat.filter((a) => a.nomorAyat !== target.nomorAyat)
        ).slice(0, 3);
        const options = shuffle([target, ...distractors]);
        return { promptAyah: target, answerAyah: target, options };
      });
    }

    return [];
  }, [surah, mode, seed]);

  const activeQ = questions[questionIndex];

  const handlePlaySnippet = (ayat: AyahItem) => {
    const url = ayat.audio[qariId] || ayat.audio['05'];
    if (!url) return;
    if (!audioRef.current) audioRef.current = new Audio();
    audioRef.current.pause();
    audioRef.current.src = url;
    void audioRef.current.play().catch(() => {});
  };

  const handlePickOption = (optionAyatNum: number) => {
    if (chosenAnswer !== null || !activeQ) return;
    setChosenAnswer(optionAyatNum);
    if (optionAyatNum === activeQ.answerAyah.nomorAyat) {
      setCorrectCount((c) => c + 1);
    }
  };

  const handleNextQuestion = () => {
    stopAudio();
    if (questionIndex + 1 < questions.length) {
      setQuestionIndex((i) => i + 1);
      setChosenAnswer(null);
    } else {
      const pct =
        questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 100;
      const allGood = correctCount === questions.length;
      if (mode !== 'menu') {
        onRecordMurajaah(selectedSurah, allGood, mode, pct);
      }
      setQuizFinished(true);
    }
  };

  const now = Date.now();
  const scheduleEntries = Object.values(murajaahMap).sort(
    (a, b) => a.nextReviewAtMs - b.nextReviewAtMs
  );
  const dueEntries = scheduleEntries.filter((m) => m.nextReviewAtMs <= now);

  if (mode === 'mushaf') {
    if (loading) {
      return (
        <div className="rounded-3xl p-12 text-center surface-card space-y-3">
          <div className="w-10 h-10 mx-auto rounded-full border-4 border-[#bfe0f5] border-t-[#3b6b94] animate-spin" />
          <p className="font-bold">Menyiapkan halaman Susun Mushaf...</p>
        </div>
      );
    }
    if (error || !surah) {
      return (
        <div className="rounded-3xl p-8 text-center bg-[#ffe5da] dark:bg-[#432d27] space-y-4">
          <p className="font-bold text-[#7d3624] dark:text-[#f5c2b3]">
            Belum dapat memuat surah ({error}).
          </p>
          <button
            type="button"
            onClick={() => loadData(selectedSurah)}
            className="min-h-[48px] px-6 rounded-2xl bg-[#3b6b94] text-[#fbf7ec] font-bold inline-flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Coba lagi
          </button>
        </div>
      );
    }
    return (
      <SusunMushafGame
        surah={surah}
        basmalah={basmalah}
        onExit={() => setMode('menu')}
        onFinishRound={(num, ok, pct) => onRecordMurajaah(num, ok, 'mushaf', pct)}
      />
    );
  }

  if (mode !== 'menu') {
    return (
      <div className="space-y-5 pb-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              stopAudio();
              setMode('menu');
            }}
            className="min-h-[44px] px-4 rounded-2xl bg-[#f4eedf] dark:bg-[#223044] border border-[#dfd5be] dark:border-[#374b66] font-bold text-sm flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Menu Murajaah
          </button>
          <span className="text-sm font-bold text-[#556a88] dark:text-[#b9c8dc] tabular-nums">
            {surah ? `${surah.namaLatin} · ` : ''}
            {questions.length > 0 && !quizFinished
              ? `Soal ${questionIndex + 1}/${questions.length}`
              : ''}
          </span>
        </div>

        {loading ? (
          <div className="rounded-3xl p-12 text-center surface-card space-y-3">
            <div className="w-10 h-10 mx-auto rounded-full border-4 border-[#bfe0f5] border-t-[#3b6b94] animate-spin" />
            <p className="font-bold">Menyiapkan soal dari API equran.id...</p>
          </div>
        ) : error || !surah ? (
          <div className="rounded-3xl p-8 text-center bg-[#ffe5da] dark:bg-[#432d27] space-y-4">
            <p className="font-bold text-[#7d3624] dark:text-[#f5c2b3]">
              Soal belum berhasil dimuat ({error}).
            </p>
            <button
              type="button"
              onClick={() => loadData(selectedSurah)}
              className="min-h-[48px] px-6 rounded-2xl bg-[#3b6b94] text-[#fbf7ec] font-bold inline-flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              Coba lagi
            </button>
          </div>
        ) : quizFinished ? (
          <div className="rounded-3xl p-8 text-center surface-card space-y-5">
            <CheckCircle2 className="w-14 h-14 mx-auto text-[#3f7a53] dark:text-[#8fd1a3]" />
            <h2 className="font-display text-3xl font-bold">
              {correctCount === questions.length
                ? 'MasyaAllah, tepat semua!'
                : 'Bagus sekali sudah berlatih!'}
            </h2>
            <p className="text-base text-[#556a88] dark:text-[#b9c8dc] tabular-nums">
              Jawaban tepat: <strong>{correctCount}</strong> dari {questions.length} soal.{' '}
              {correctCount === questions.length
                ? 'Jadwal murajaah surah ini naik ke tahap berikutnya.'
                : 'Jadwal murajaah kembali ke hari ke-1 supaya makin lancar ya.'}
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setQuestionIndex(0);
                  setChosenAnswer(null);
                  setCorrectCount(0);
                  setQuizFinished(false);
                  setSeed((s) => s + 1);
                }}
                className="min-h-[48px] px-6 rounded-2xl bg-[#3b6b94] text-[#fbf7ec] font-bold"
              >
                Main Lagi
              </button>
              <button
                type="button"
                onClick={() => setMode('menu')}
                className="min-h-[48px] px-6 rounded-2xl bg-[#f4eedf] dark:bg-[#2b3c54] font-bold"
              >
                Pilih Permainan Lain
              </button>
            </div>
          </div>
        ) : activeQ ? (
          <div className="space-y-4">
            <LuluHint
              message={
                mode === 'sambung'
                  ? 'Pilih ayat berikutnya yang menyambung dengan tepat!'
                  : mode === 'arti'
                  ? 'Baca ayat ini, lalu pilih terjemahan Bahasa Indonesia yang sesuai.'
                  : 'Dengarkan suara qari atau baca teksnya, lalu tebak nomor ayat yang benar.'
              }
            />

            <section className="rounded-3xl p-6 surface-card space-y-4 text-center">
              <p className="text-xs font-bold text-[#556a88] dark:text-[#b9c8dc]">
                {mode === 'sambung'
                  ? `Setelah ayat ${activeQ.promptAyah.nomorAyat}, ayat berikutnya adalah...`
                  : mode === 'arti'
                  ? `Apa arti dari ayat ${activeQ.promptAyah.nomorAyat}?`
                  : `Ini ayat ke berapa di Surah ${surah.namaLatin}?`}
              </p>

              {mode === 'tebak' && (
                <button
                  type="button"
                  onClick={() => handlePlaySnippet(activeQ.promptAyah)}
                  className="min-h-[48px] px-5 mx-auto rounded-2xl bg-[#dceefa] dark:bg-[#22354e] text-[#2e4466] dark:text-[#eef2f7] font-bold inline-flex items-center gap-2"
                >
                  <Volume2 className="w-5 h-5" />
                  Putar Audio Ayat
                </button>
              )}

              <p className="font-quran text-[#2e4466] dark:text-[#eef2f7] text-center">
                {activeQ.promptAyah.teksArab}
              </p>

              {mode === 'sambung' && (
                <button
                  type="button"
                  onClick={() => handlePlaySnippet(activeQ.promptAyah)}
                  className="min-h-[40px] px-4 rounded-xl bg-[#f4eedf] dark:bg-[#2b3c54] text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5" />
                  Dengar ayat soal
                </button>
              )}
            </section>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {activeQ.options.map((opt) => {
                const isSelected = chosenAnswer === opt.nomorAyat;
                const isRight = opt.nomorAyat === activeQ.answerAyah.nomorAyat;
                const revealRight = chosenAnswer !== null && isRight;
                const revealWrong = chosenAnswer !== null && isSelected && !isRight;

                return (
                  <button
                    key={opt.nomorAyat}
                    type="button"
                    disabled={chosenAnswer !== null}
                    onClick={() => handlePickOption(opt.nomorAyat)}
                    className={`rounded-3xl p-4 sm:p-5 border-2 text-left transition-colors min-h-[76px] ${
                      revealRight
                        ? 'bg-[#e0f3e1] dark:bg-[#223c32] border-[#3f7a53]'
                        : revealWrong
                        ? 'bg-[#ffe5da] dark:bg-[#432d27] border-[#b55d45]'
                        : 'bg-[#f8f3e6] dark:bg-[#223044] border-[#dfd5be] dark:border-[#374b66] hover:border-[#88b9dc]'
                    }`}
                  >
                    {mode === 'sambung' ? (
                      <p className="font-quran text-center text-[#2e4466] dark:text-[#eef2f7]">
                        {opt.teksArab}
                      </p>
                    ) : mode === 'arti' ? (
                      <p className="text-sm sm:text-base font-semibold leading-snug">
                        {opt.teksIndonesia}
                      </p>
                    ) : (
                      <p className="font-display text-xl font-bold text-center tabular-nums">
                        Ayat {opt.nomorAyat} · ﴿{toArabicIndic(opt.nomorAyat)}﴾
                      </p>
                    )}
                  </button>
                );
              })}
            </div>

            {chosenAnswer !== null && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <p className="text-sm font-bold text-[#2e4466] dark:text-[#eef2f7]">
                  {chosenAnswer === activeQ.answerAyah.nomorAyat
                    ? 'Benar! Hebat sekali.'
                    : `Kurang tepat sedikit, yang benar ayat ${activeQ.answerAyah.nomorAyat}. Yuk lanjut!`}
                </p>
                <button
                  type="button"
                  onClick={handleNextQuestion}
                  className="min-h-[48px] px-6 rounded-2xl bg-[#3b6b94] text-[#fbf7ec] font-bold"
                >
                  {questionIndex + 1 < questions.length ? 'Soal Berikutnya' : 'Lihat Hasil'}
                </button>
              </div>
            )}
          </div>
        ) : null}
      </div>
    );
  }

  // Murajaah Menu Hub
  return (
    <div className="space-y-6 pb-8">
      <section className="rounded-3xl p-5 sm:p-6 surface-card space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold">
              Taman Murajaah
            </h1>
            <p className="text-sm text-[#556a88] dark:text-[#b9c8dc]">
              Jadwal pengulangan hari ke-1, 3, 7, 14, dan 30. Jika keliru, kembali ke hari ke-1.
            </p>
          </div>
          <select
            aria-label="Pilih surah untuk murajaah"
            value={selectedSurah}
            onChange={(e) => setSelectedSurah(Number(e.target.value))}
            className="min-h-[46px] px-4 rounded-2xl bg-[#fbf7ec] dark:bg-[#1c2838] border border-[#dfd5be] dark:border-[#374b66] font-bold text-sm"
          >
            {surahs.map((s) => (
              <option key={s.nomor} value={s.nomor}>
                {s.nomor}. {s.namaLatin} ({s.jumlahAyat} ayat)
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          {[
            {
              id: 'mushaf' as const,
              title: 'Susun Mushaf',
              desc: 'Halaman mushaf krem berangka Arab. Level Mudah, Sedang, dan Hafiz.',
              color: 'bg-[#fff4cf] dark:bg-[#3f3622] border-[#dec16c] dark:border-[#7a6638]',
            },
            {
              id: 'sambung' as const,
              title: 'Sambung Ayat',
              desc: 'Lanjutkan ayat berikutnya dari pilihan kartu Arab asli.',
              color: 'bg-[#dceefa] dark:bg-[#22354e] border-[#88b9dc] dark:border-[#4a6f96]',
            },
            {
              id: 'arti' as const,
              title: 'Cocokkan Arti',
              desc: 'Pasangkan ayat Arab dengan terjemahan Indonesianya.',
              color: 'bg-[#e0f3e1] dark:bg-[#223c32] border-[#8bc290] dark:border-[#4b7d60]',
            },
            {
              id: 'tebak' as const,
              title: 'Tebak Ayat',
              desc: 'Putar suara qari lalu tebak nomor ayat yang terdengar.',
              color: 'bg-[#ffe5da] dark:bg-[#432d27] border-[#e6a488] dark:border-[#7d5246]',
            },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setMode(item.id)}
              className={`rounded-3xl p-5 border-2 text-left space-y-2 transition-transform active:scale-[0.98] ${item.color}`}
            >
              <Gamepad2 className="w-6 h-6 text-[#2e4466] dark:text-[#eef2f7]" />
              <h2 className="font-display text-xl font-bold">{item.title}</h2>
              <p className="text-sm text-[#556a88] dark:text-[#b9c8dc]">{item.desc}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Due Murajaah Schedule */}
      <section className="rounded-3xl p-5 sm:p-6 surface-card space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-xl font-bold flex items-center gap-2">
            <Clock className="w-5 h-5 text-[#a87624] dark:text-[#f0cf7d]" />
            Jadwal Murajaah
          </h2>
          <span className="text-xs font-bold text-[#556a88] dark:text-[#b9c8dc] tabular-nums">
            {dueEntries.length} siap diulang
          </span>
        </div>

        {scheduleEntries.length === 0 ? (
          <LuluHint message="Setelah kamu menyelesaikan permainan Murajaah pertama, jadwal pengulangan hari ke-1, 3, 7, 14, dan 30 akan muncul otomatis di sini." />
        ) : (
          <div className="divide-y divide-[#dfd5be] dark:divide-[#374b66]">
            {scheduleEntries.map((entry) => {
              const info = surahs.find((s) => s.nomor === entry.surahNumber);
              const isDue = entry.nextReviewAtMs <= now;
              const intervalDay = MURAJAAH_INTERVALS_DAYS[entry.stage] ?? 1;
              return (
                <div
                  key={entry.surahNumber}
                  className="py-3 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-bold text-[#2e4466] dark:text-[#eef2f7]">
                      Surah {entry.surahNumber} · {info?.namaLatin || ''}
                    </p>
                    <p className="text-xs text-[#556a88] dark:text-[#b9c8dc] tabular-nums">
                      Tahap hari ke-{intervalDay} ·{' '}
                      {isDue
                        ? 'Waktunya diulang hari ini'
                        : `Berikutnya ${formatShortDate(entry.nextReviewAtMs)}`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSurah(entry.surahNumber);
                      setMode('sambung');
                    }}
                    className={`min-h-[42px] px-4 rounded-2xl text-xs font-bold whitespace-nowrap ${
                      isDue
                        ? 'bg-[#3b6b94] text-[#fbf7ec]'
                        : 'bg-[#f4eedf] dark:bg-[#2b3c54] text-[#2e4466] dark:text-[#eef2f7]'
                    }`}
                  >
                    Ulangi Sekarang
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
