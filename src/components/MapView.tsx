import { ArrowRight, CheckCircle2, Clock, RefreshCw, Sparkles, BookOpen } from 'lucide-react';
import {
  ChildProfile,
  MurajaahScheduleRecord,
  SurahProgressRecord,
  SurahSummary,
  LearnStep,
} from '../types';
import { CROWN_TIERS, CHARACTER_MAP } from '../constants/game';
import { CharacterAvatar, LuluHint } from './Scenery';
import { CrownIcon } from './BadgesArt';

interface Props {
  surahs: SurahSummary[];
  loading: boolean;
  error: string;
  onRetry: () => void;
  profile: ChildProfile;
  progressMap: Record<number, SurahProgressRecord>;
  murajaahMap: Record<number, MurajaahScheduleRecord>;
  onOpenSurah: (surahNumber: number, step?: LearnStep) => void;
  onOpenMurajaahDue: () => void;
  onOpenRekap: () => void;
}

const STEP_LABELS: Record<LearnStep, string> = {
  kenalan: 'Kenalan',
  dengar: 'Dengar & Tirukan',
  pahami: 'Pahami',
  murajaah: 'Murajaah',
  setor: 'Setor Hafalan',
};

export function MapView({
  surahs,
  loading,
  error,
  onRetry,
  profile,
  progressMap,
  murajaahMap,
  onOpenSurah,
  onOpenMurajaahDue,
  onOpenRekap,
}: Props) {
  const activeChar = CHARACTER_MAP[profile.avatarId] || CHARACTER_MAP.hafiz;
  const lastSurahInfo = surahs.find((s) => s.nomor === profile.lastSurah);

  const now = Date.now();
  const dueSurahs = Object.values(murajaahMap).filter((m) => m.nextReviewAtMs <= now);

  const learnedCount = Object.values(progressMap).filter(
    (p) => p.kenalanDone || p.dengarDone || p.pahamiDone || p.murajaahDone || p.setorDone
  ).length;
  const lancarCount = Object.values(progressMap).filter((p) => p.status === 'lancar').length;
  const ulangiCount = Object.values(progressMap).filter((p) => p.status === 'ulangi').length;

  return (
    <div className="space-y-6 pb-8">
      {/* Beranda Hero Banner: Hana on LEFT, Hafiz on RIGHT */}
      <section className="rounded-3xl p-5 sm:p-7 surface-card overflow-hidden relative">
        <div className="flex items-center justify-between gap-3 sm:gap-6">
          {/* Hana KIRI */}
          <div className="hidden sm:flex flex-col items-center gap-1 shrink-0">
            <CharacterAvatar avatarId="hana" size="hero" rounded="rounded-3xl" />
            <span className="text-xs font-bold text-[#556a88] dark:text-[#b9c8dc]">Hana</span>
          </div>

          {/* Center Greeting */}
          <div className="flex-1 text-center space-y-2.5 min-w-0">
            <p className="text-xs sm:text-sm font-bold text-[#3f7a53] dark:text-[#8fd1a3]">
              Assalamu&apos;alaikum, {profile.nickname}
            </p>
            <h1 className="font-display text-2xl sm:text-4xl font-bold leading-tight text-[#2e4466] dark:text-[#eef2f7]">
              Taman Langit Juz 30
            </h1>
            <p className="text-sm text-[#556a88] dark:text-[#b9c8dc] max-w-md mx-auto">
              Teman belajarmu: <strong>{activeChar.name}</strong>. {activeChar.greeting}
            </p>

            {/* Mobile Hana LEFT & Hafiz RIGHT row */}
            <div className="flex sm:hidden items-end justify-center gap-6 pt-2">
              <div className="flex flex-col items-center gap-1">
                <CharacterAvatar avatarId="hana" size="lg" rounded="rounded-2xl" />
                <span className="text-xs font-bold">Hana</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <CharacterAvatar avatarId="hafiz" size="lg" rounded="rounded-2xl" />
                <span className="text-xs font-bold">Hafiz</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => onOpenSurah(profile.lastSurah, profile.lastStep)}
                className="min-h-[48px] px-5 py-2.5 rounded-2xl bg-[#3b6b94] hover:bg-[#2f5779] text-[#fbf7ec] font-bold text-sm sm:text-base flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                Lanjutkan belajar
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onOpenRekap}
                className="min-h-[48px] px-4 py-2.5 rounded-2xl bg-[#f4eedf] dark:bg-[#2b3c54] hover:bg-[#e8dec7] dark:hover:bg-[#354a66] text-[#2e4466] dark:text-[#eef2f7] font-bold text-sm flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4" />
                Lihat Rekap
              </button>
            </div>
          </div>

          {/* Hafiz KANAN */}
          <div className="hidden sm:flex flex-col items-center gap-1 shrink-0">
            <CharacterAvatar avatarId="hafiz" size="hero" rounded="rounded-3xl" />
            <span className="text-xs font-bold text-[#556a88] dark:text-[#b9c8dc]">Hafiz</span>
          </div>
        </div>
      </section>

      {/* Posisi Terakhir & Ringkasan Ringkas */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-7 rounded-3xl p-5 bg-[#dceefa]/85 dark:bg-[#22354e] border border-[#b4d3ea] dark:border-[#3c5a7d] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-bold text-[#3b6b94] dark:text-[#9bc5e6]">
              Posisi Terakhir · {STEP_LABELS[profile.lastStep]}
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#2e4466] dark:text-[#eef2f7]">
              Surah {profile.lastSurah}{' '}
              {lastSurahInfo ? `· ${lastSurahInfo.namaLatin}` : ''}
            </h2>
            <p className="text-sm text-[#556a88] dark:text-[#b9c8dc] tabular-nums">
              Ayat {profile.lastAyah}
              {lastSurahInfo ? ` dari ${lastSurahInfo.jumlahAyat} · ${lastSurahInfo.arti}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenSurah(profile.lastSurah, profile.lastStep)}
            className="min-h-[46px] px-5 rounded-2xl bg-[#fbf7ec] dark:bg-[#1c2838] text-[#2e4466] dark:text-[#eef2f7] border border-[#9fc4df] dark:border-[#4b6f96] font-bold text-sm whitespace-nowrap self-start sm:self-center"
          >
            Buka Surah
          </button>
        </div>

        <div className="md:col-span-5 rounded-3xl p-5 surface-card grid grid-cols-3 divide-x divide-[#dfd5be] dark:divide-[#374b66] items-center text-center">
          <div className="px-2">
            <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-[#3b6b94] dark:text-[#9bc5e6]">
              {learnedCount}/37
            </p>
            <p className="text-xs font-bold text-[#556a88] dark:text-[#b9c8dc]">Dipelajari</p>
          </div>
          <div className="px-2">
            <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-[#3f7a53] dark:text-[#8fd1a3]">
              {lancarCount}
            </p>
            <p className="text-xs font-bold text-[#556a88] dark:text-[#b9c8dc]">Lancar</p>
          </div>
          <div className="px-2">
            <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-[#b55d45] dark:text-[#f0a893]">
              {ulangiCount}
            </p>
            <p className="text-xs font-bold text-[#556a88] dark:text-[#b9c8dc]">Diulang</p>
          </div>
        </div>
      </section>

      {/* Lulu Hint / Murajaah Due */}
      {dueSurahs.length > 0 ? (
        <LuluHint
          message={`Ada ${dueSurahs.length} surah yang sudah waktunya murajaah hari ini. Yuk ulangi sebentar supaya makin melekat!`}
          actionLabel="Mulai Murajaah"
          onAction={onOpenMurajaahDue}
        />
      ) : (
        <LuluHint
          message="Urutan belajar dimulai dari Surah 114 (An-Nas) mundur sampai Surah 78 (An-Naba). Ketuk kartu surah untuk mulai."
        />
      )}

      {/* Loading / Error State */}
      {loading ? (
        <div className="rounded-3xl p-10 text-center surface-card space-y-3">
          <div className="w-10 h-10 mx-auto rounded-full border-4 border-[#bfe0f5] border-t-[#3b6b94] animate-spin" />
          <p className="font-bold text-[#2e4466] dark:text-[#eef2f7]">
            Memuat daftar surah Juz 30 dari equran.id...
          </p>
        </div>
      ) : error ? (
        <div className="rounded-3xl p-8 text-center bg-[#ffe5da] dark:bg-[#432d27] border border-[#e6a488] dark:border-[#7d5246] space-y-4">
          <p className="font-bold text-[#7d3624] dark:text-[#f5c2b3]">
            Daftar surah belum bisa dimuat ({error}).
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="min-h-[48px] px-6 rounded-2xl bg-[#3b6b94] hover:bg-[#2f5779] text-[#fbf7ec] font-bold inline-flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Coba lagi
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {CROWN_TIERS.map((tier) => {
            // Descending learning order (114 down to 78)
            const tierSurahs = surahs
              .filter((s) => s.nomor >= tier.start && s.nomor <= tier.end)
              .sort((a, b) => b.nomor - a.nomor);
            const hasCrown = profile.crowns.includes(tier.id);
            const completedInTier = tierSurahs.filter((s) => {
              const p = progressMap[s.nomor];
              return p && (p.status === 'lancar' || (p.dengarDone && p.pahamiDone && p.murajaahDone));
            }).length;

            return (
              <section key={tier.id} className="space-y-4">
                <div className="flex items-center justify-between gap-4 border-b border-[#dfd5be] dark:border-[#374b66] pb-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <CrownIcon crownId={tier.id} earned={hasCrown} size={46} />
                    <div className="min-w-0">
                      <h2 className="font-display text-xl sm:text-2xl font-bold text-[#2e4466] dark:text-[#eef2f7] truncate">
                        {tier.name}
                      </h2>
                      <p className="text-xs sm:text-sm text-[#556a88] dark:text-[#b9c8dc] tabular-nums">
                        {tier.rangeLabel} · {completedInTier}/{tierSurahs.length} surah selesai
                      </p>
                    </div>
                  </div>
                  {hasCrown && (
                    <span className="text-xs font-bold text-[#3f7a53] dark:text-[#8fd1a3] flex items-center gap-1 whitespace-nowrap shrink-0">
                      <Sparkles className="w-4 h-4" />
                      Terkumpul
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {tierSurahs.map((surah) => {
                    const p = progressMap[surah.nomor];
                    const due = murajaahMap[surah.nomor] && murajaahMap[surah.nomor].nextReviewAtMs <= now;
                    const isCurrent = surah.nomor === profile.lastSurah;
                    const stepsDone = p
                      ? [p.kenalanDone, p.dengarDone, p.pahamiDone, p.murajaahDone, p.setorDone].filter(Boolean).length
                      : 0;

                    return (
                      <button
                        key={surah.nomor}
                        type="button"
                        onClick={() => onOpenSurah(surah.nomor, p?.status === 'lancar' ? 'murajaah' : 'kenalan')}
                        className={`text-left rounded-3xl p-4 border-2 transition-colors flex flex-col justify-between gap-3 min-h-[116px] ${
                          isCurrent
                            ? 'bg-[#dceefa]/90 dark:bg-[#22354e] border-[#3b6b94] dark:border-[#7fb3db]'
                            : p?.status === 'lancar'
                            ? 'bg-[#e0f3e1]/80 dark:bg-[#223c32] border-[#96c99b] dark:border-[#4b7d60]'
                            : p?.status === 'ulangi'
                            ? 'bg-[#ffe5da]/80 dark:bg-[#432d27] border-[#e6a488] dark:border-[#7d5246]'
                            : 'bg-[#f8f3e6] dark:bg-[#223044] border-[#dfd5be] dark:border-[#374b66] hover:border-[#88b9dc] dark:hover:border-[#5b7fa6]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#556a88] dark:text-[#b9c8dc] tabular-nums">
                              Surah {surah.nomor} · {surah.jumlahAyat} ayat
                            </p>
                            <h3 className="font-display text-lg font-bold text-[#2e4466] dark:text-[#eef2f7] truncate">
                              {surah.namaLatin}
                            </h3>
                            <p className="text-xs text-[#556a88] dark:text-[#b9c8dc] truncate">
                              {surah.arti}
                            </p>
                          </div>
                          <span
                            className="font-quran-compact text-2xl text-[#2e4466] dark:text-[#eef2f7] shrink-0"
                            dir="rtl"
                          >
                            {surah.nama}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2 text-xs font-bold">
                          <span className="text-[#556a88] dark:text-[#b9c8dc] tabular-nums">
                            {p?.status === 'lancar' ? (
                              <span className="inline-flex items-center gap-1 text-[#3f7a53] dark:text-[#8fd1a3]">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Lancar
                              </span>
                            ) : p?.status === 'ulangi' ? (
                              <span className="text-[#b55d45] dark:text-[#f0a893]">Perlu diulang</span>
                            ) : stepsDone > 0 ? (
                              `Tahap ${stepsDone}/5`
                            ) : (
                              'Belum dimulai'
                            )}
                          </span>
                          {due && (
                            <span className="inline-flex items-center gap-1 text-[#a87624] dark:text-[#f0cf7d] whitespace-nowrap">
                              <Clock className="w-3.5 h-3.5" />
                              Waktunya murajaah
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
