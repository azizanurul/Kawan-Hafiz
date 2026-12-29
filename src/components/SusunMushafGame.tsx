import { DragEvent, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw, ArrowLeft } from 'lucide-react';
import { AyahItem, BasmalahData, SurahDetail } from '../types';
import { toArabicIndic } from '../constants/game';
import { LuluHint } from './Scenery';

type LevelId = 'mudah' | 'sedang' | 'hafiz';

interface Props {
  surah: SurahDetail;
  basmalah: BasmalahData | null;
  onExit: () => void;
  onFinishRound: (surahNumber: number, isAllCorrect: boolean, scorePct: number) => void;
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function SusunMushafGame({ surah, basmalah, onExit, onFinishRound }: Props) {
  const [level, setLevel] = useState<LevelId>('mudah');
  const [rangeStart, setRangeStart] = useState(1);
  const [rangeEnd, setRangeEnd] = useState(Math.min(surah.jumlahAyat, 7));
  const [roundSeed, setRoundSeed] = useState(0);

  // Mapping: slotAyatNumber -> placedAyatNumber
  const [placements, setPlacements] = useState<Record<number, number>>({});
  const [selectedCard, setSelectedCard] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [wrongSlots, setWrongSlots] = useState<number[]>([]);
  const [finishedPerfect, setFinishedPerfect] = useState(false);

  useEffect(() => {
    setRangeStart(1);
    setRangeEnd(Math.min(surah.jumlahAyat, 7));
    setRoundSeed((s) => s + 1);
  }, [surah.nomor, surah.jumlahAyat]);

  const activeVerses: AyahItem[] = useMemo(() => {
    const start = Math.max(1, Math.min(rangeStart, rangeEnd));
    const end = Math.min(surah.jumlahAyat, Math.max(rangeStart, rangeEnd));
    return surah.ayat.filter((a) => a.nomorAyat >= start && a.nomorAyat <= end);
  }, [surah, rangeStart, rangeEnd]);

  // Determine which verses are blank (max 7 blanks per round!)
  const blankNumbers: number[] = useMemo(() => {
    const nums = activeVerses.map((a) => a.nomorAyat);
    const desired =
      level === 'mudah'
        ? Math.min(2, nums.length)
        : level === 'sedang'
        ? Math.max(1, Math.ceil(nums.length / 2))
        : nums.length;
    const capped = Math.min(7, desired, nums.length);

    // Pick deterministically-shuffled subset for this roundSeed
    void roundSeed;
    return shuffleArray(nums)
      .slice(0, capped)
      .sort((a, b) => a - b);
  }, [activeVerses, level, roundSeed]);

  const blankSet = useMemo(() => new Set(blankNumbers), [blankNumbers]);

  // Shuffled cards WITHOUT numbers
  const shuffledCards: AyahItem[] = useMemo(() => {
    void roundSeed;
    const items = activeVerses.filter((a) => blankSet.has(a.nomorAyat));
    return shuffleArray(items);
  }, [activeVerses, blankSet, roundSeed]);

  useEffect(() => {
    setPlacements({});
    setSelectedCard(null);
    setChecked(false);
    setWrongSlots([]);
    setFinishedPerfect(false);
  }, [blankNumbers]);

  const placedValues = new Set(Object.values(placements));
  const remainingCards = shuffledCards.filter((c) => !placedValues.has(c.nomorAyat));

  const placeInSlot = (slotNum: number, cardAyatNum: number) => {
    setChecked(false);
    setWrongSlots([]);
    setPlacements((prev) => {
      const next = { ...prev };
      // Remove cardAyatNum if already placed elsewhere
      for (const k of Object.keys(next)) {
        if (next[Number(k)] === cardAyatNum) {
          delete next[Number(k)];
        }
      }
      next[slotNum] = cardAyatNum;
      return next;
    });
    setSelectedCard(null);
  };

  const removeFromSlot = (slotNum: number) => {
    setChecked(false);
    setWrongSlots([]);
    setPlacements((prev) => {
      const next = { ...prev };
      delete next[slotNum];
      return next;
    });
  };

  const handleDrop = (e: DragEvent<HTMLButtonElement>, slotNum: number) => {
    e.preventDefault();
    const raw = e.dataTransfer.getData('text/plain');
    const num = Number(raw);
    if (Number.isFinite(num) && blankSet.has(num)) {
      placeInSlot(slotNum, num);
    }
  };

  const handleCheck = () => {
    const wrongs: number[] = [];
    for (const slot of blankNumbers) {
      if (placements[slot] !== slot) {
        wrongs.push(slot);
      }
    }
    setWrongSlots(wrongs);
    setChecked(true);
    const correctCount = blankNumbers.length - wrongs.length;
    const pct = blankNumbers.length > 0 ? Math.round((correctCount / blankNumbers.length) * 100) : 100;

    if (wrongs.length === 0) {
      setFinishedPerfect(true);
      onFinishRound(surah.nomor, true, 100);
    } else {
      onFinishRound(surah.nomor, false, pct);
    }
  };

  const allSlotsFilled = blankNumbers.every((n) => placements[n] !== undefined);

  const getVerseText = (ayatNum: number): string => {
    return surah.ayat.find((a) => a.nomorAyat === ayatNum)?.teksArab || '';
  };

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onExit}
          className="min-h-[44px] px-4 rounded-2xl bg-[#f4eedf] dark:bg-[#223044] border border-[#dfd5be] dark:border-[#374b66] font-bold text-sm flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali
        </button>

        <button
          type="button"
          onClick={() => setRoundSeed((s) => s + 1)}
          className="min-h-[44px] px-4 rounded-2xl bg-[#dceefa] dark:bg-[#22354e] font-bold text-sm flex items-center gap-2"
        >
          <RotateCcw className="w-4 h-4" />
          Acak Ulang
        </button>
      </div>

      {/* Controls for Level & Parent/Teacher Ayah Range */}
      <section className="rounded-3xl p-4 surface-card space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-[#556a88] dark:text-[#b9c8dc] mr-1">
            Level:
          </span>
          {(
            [
              { id: 'mudah', label: 'Mudah (2 kosong)' },
              { id: 'sedang', label: 'Sedang (separuh)' },
              { id: 'hafiz', label: 'Hafiz (semua)' },
            ] as const
          ).map((lv) => (
            <button
              key={lv.id}
              type="button"
              onClick={() => setLevel(lv.id)}
              className={`min-h-[40px] px-3.5 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
                level === lv.id
                  ? 'bg-[#3b6b94] text-[#fbf7ec]'
                  : 'bg-[#f4eedf] dark:bg-[#2b3c54] text-[#2e4466] dark:text-[#eef2f7]'
              }`}
            >
              {lv.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm">
          <span className="font-bold text-[#556a88] dark:text-[#b9c8dc]">
            Rentang ayat (guru/orang tua):
          </span>
          <select
            aria-label="Ayat awal"
            value={rangeStart}
            onChange={(e) => {
              const v = Number(e.target.value);
              setRangeStart(v);
              if (v > rangeEnd) setRangeEnd(v);
            }}
            className="min-h-[40px] px-3 rounded-xl bg-[#fbf7ec] dark:bg-[#1c2838] border border-[#dfd5be] dark:border-[#374b66] font-bold tabular-nums"
          >
            {surah.ayat.map((a) => (
              <option key={a.nomorAyat} value={a.nomorAyat}>
                Ayat {a.nomorAyat}
              </option>
            ))}
          </select>
          <span>s.d.</span>
          <select
            aria-label="Ayat akhir"
            value={rangeEnd}
            onChange={(e) => {
              const v = Number(e.target.value);
              setRangeEnd(v);
              if (v < rangeStart) setRangeStart(v);
            }}
            className="min-h-[40px] px-3 rounded-xl bg-[#fbf7ec] dark:bg-[#1c2838] border border-[#dfd5be] dark:border-[#374b66] font-bold tabular-nums"
          >
            {surah.ayat.map((a) => (
              <option key={a.nomorAyat} value={a.nomorAyat}>
                Ayat {a.nomorAyat}
              </option>
            ))}
          </select>
          <span className="text-xs text-[#556a88] dark:text-[#b9c8dc] tabular-nums">
            (Maks. 7 kotak kosong · saat ini {blankNumbers.length} kosong)
          </span>
        </div>
      </section>

      <LuluHint
        message={
          finishedPerfect
            ? 'MasyaAllah, seluruh ayat tersusun tepat di tempatnya! Kamu meraih lencana Penyusun Ayat.'
            : selectedCard !== null
            ? 'Sekarang ketuk nomor ayat kosong di halaman mushaf untuk meletakkan kartu pilihanmu.'
            : 'Seret kartu ayat tanpa nomor, atau ketuk kartu lalu ketuk tempat kosong bernomor Arab.'
        }
      />

      {/* Ornamental Cream Mushaf Page */}
      <section className="mushaf-frame rounded-3xl p-6 sm:p-9 space-y-5">
        {/* Mushaf Surah Header */}
        <div className="text-center border-b-2 border-[#d9c8a2] dark:border-[#4b5e78] pb-4 space-y-1">
          <p className="font-quran-compact text-3xl text-[#2e4466] dark:text-[#eef2f7]">
            سورة {surah.nama}
          </p>
          <p className="font-display text-lg font-bold text-[#7a6337] dark:text-[#f0cf7d]">
            {surah.namaLatin} · {surah.arti}
          </p>
        </div>

        {/* Unnumbered Basmalah */}
        {basmalah && (
          <p className="font-quran text-center text-[#2e4466] dark:text-[#eef2f7]">
            {basmalah.teksArab}
          </p>
        )}

        {/* Continuous Right-to-Left Justified Ayat */}
        <div
          dir="rtl"
          className="font-quran text-justify leading-[2.8] text-[#2e4466] dark:text-[#eef2f7]"
        >
          {activeVerses.map((ayat) => {
            const isBlank = blankSet.has(ayat.nomorAyat);
            const placedAyatNum = placements[ayat.nomorAyat];
            const isWrong = checked && wrongSlots.includes(ayat.nomorAyat);
            const isRight = checked && isBlank && placedAyatNum === ayat.nomorAyat;

            if (!isBlank) {
              return (
                <span key={ayat.nomorAyat} className="inline">
                  {ayat.teksArab}{' '}
                  <span className="text-[#8c723e] dark:text-[#f0cf7d] text-[0.78em] mx-1">
                    ﴿{toArabicIndic(ayat.nomorAyat)}﴾
                  </span>{' '}
                </span>
              );
            }

            return (
              <span key={ayat.nomorAyat} className="inline-block align-middle my-1 mx-1">
                <button
                  type="button"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => handleDrop(e, ayat.nomorAyat)}
                  onClick={() => {
                    if (selectedCard !== null) {
                      placeInSlot(ayat.nomorAyat, selectedCard);
                    } else if (placedAyatNum !== undefined) {
                      removeFromSlot(ayat.nomorAyat);
                    }
                  }}
                  className={`min-h-[52px] min-w-[120px] sm:min-w-[170px] px-4 py-1.5 rounded-2xl border-2 border-dashed transition-colors align-middle ${
                    isRight
                      ? 'bg-[#e0f3e1] dark:bg-[#223c32] border-[#3f7a53] border-solid'
                      : isWrong
                      ? 'bg-[#ffe5da] dark:bg-[#432d27] border-[#b55d45] border-solid'
                      : placedAyatNum !== undefined
                      ? 'bg-[#dceefa] dark:bg-[#2c4361] border-[#3b6b94] border-solid'
                      : selectedCard !== null
                      ? 'bg-[#fff4cf] dark:bg-[#564a2d] border-[#a87624]'
                      : 'bg-[#f4eedf] dark:bg-[#1c2838] border-[#c4b187] dark:border-[#556a88]'
                  }`}
                >
                  {placedAyatNum !== undefined ? (
                    <span className="text-[#2e4466] dark:text-[#eef2f7]">
                      {getVerseText(placedAyatNum)}
                    </span>
                  ) : (
                    <span className="text-sm font-sans font-bold text-[#8c723e] dark:text-[#f0cf7d]">
                      Ketuk untuk isi
                    </span>
                  )}
                </button>
                <span className="text-[#8c723e] dark:text-[#f0cf7d] text-[0.78em] mx-1">
                  ﴿{toArabicIndic(ayat.nomorAyat)}﴾
                </span>
              </span>
            );
          })}
        </div>
      </section>

      {/* Shuffled Cards WITHOUT verse numbers */}
      <section className="rounded-3xl p-5 surface-card space-y-3">
        <h3 className="font-display text-lg font-bold">
          Kartu Potongan Ayat (tanpa nomor · sisa {remainingCards.length})
        </h3>
        {remainingCards.length === 0 ? (
          <p className="text-sm text-[#556a88] dark:text-[#b9c8dc]">
            Semua kartu sudah diletakkan di halaman mushaf. Tekan tombol Periksa Susunan!
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {remainingCards.map((card) => {
              const isSelected = selectedCard === card.nomorAyat;
              return (
                <button
                  key={card.nomorAyat}
                  type="button"
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData('text/plain', String(card.nomorAyat));
                    setSelectedCard(card.nomorAyat);
                  }}
                  onClick={() =>
                    setSelectedCard((prev) => (prev === card.nomorAyat ? null : card.nomorAyat))
                  }
                  className={`rounded-2xl p-4 border-2 text-right transition-colors cursor-grab active:cursor-grabbing ${
                    isSelected
                      ? 'bg-[#fff4cf] dark:bg-[#564a2d] border-[#a87624]'
                      : 'bg-[#fbf7ec] dark:bg-[#1c2838] border-[#dfd5be] dark:border-[#374b66] hover:border-[#88b9dc]'
                  }`}
                >
                  <p className="font-quran text-[#2e4466] dark:text-[#eef2f7] text-center">
                    {card.teksArab}
                  </p>
                </button>
              );
            })}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            disabled={!allSlotsFilled}
            onClick={handleCheck}
            className="min-h-[50px] px-6 rounded-2xl bg-[#3f7a53] hover:bg-[#326343] disabled:opacity-45 text-[#fbf7ec] font-bold flex items-center gap-2"
          >
            <CheckCircle2 className="w-5 h-5" />
            Periksa Susunan
          </button>

          {checked && !finishedPerfect && (
            <p className="text-sm font-bold text-[#b55d45] dark:text-[#f0a893]">
              Ada {wrongSlots.length} ayat yang belum pas. Ketuk kotak berwarna peach untuk menukar ya!
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
