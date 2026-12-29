import { useState } from 'react';
import { Award, CheckCircle2, ClipboardList, Users } from 'lucide-react';
import {
  AvatarId,
  BadgeId,
  ChildProfile,
  CrownId,
  LearnStep,
  SetoranRecord,
  SurahProgressRecord,
  SurahSummary,
} from '../types';
import {
  ALL_CROWN_META,
  BADGE_META,
  CHARACTERS,
  formatShortDate,
} from '../constants/game';
import { BadgeIcon, CrownIcon } from './BadgesArt';
import { CharacterAvatar, LuluHint } from './Scenery';

interface Props {
  initialView?: 'hadiah' | 'rekap';
  profile: ChildProfile;
  surahs: SurahSummary[];
  progressMap: Record<number, SurahProgressRecord>;
  setoranHistory: SetoranRecord[];
  onChangeAvatar: (avatarId: AvatarId) => void;
  onOpenSurah: (surahNumber: number, step?: LearnStep) => void;
}

const BADGE_ORDER: BadgeId[] = [
  'telinga_cermat',
  'sahabat_makna',
  'penyusun_ayat',
  'rajin_murajaah',
  'hafal_surah',
];

const CROWN_ORDER: CrownId[] = ['perunggu', 'perak', 'emas', 'permata', 'juz30'];

export function CollectionView({
  initialView = 'hadiah',
  profile,
  surahs,
  progressMap,
  setoranHistory,
  onChangeAvatar,
  onOpenSurah,
}: Props) {
  const [tab, setTab] = useState<'hadiah' | 'rekap'>(initialView);

  const learnedList = surahs.filter((s) => {
    const p = progressMap[s.nomor];
    return p && (p.kenalanDone || p.dengarDone || p.pahamiDone || p.murajaahDone || p.setorDone);
  });
  const lancarList = surahs.filter((s) => progressMap[s.nomor]?.status === 'lancar');
  const ulangiList = surahs.filter((s) => progressMap[s.nomor]?.status === 'ulangi');

  return (
    <div className="space-y-6 pb-8">
      {/* Header & Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">
            {tab === 'hadiah' ? 'Koleksiku' : 'Rekap Belajar'}
          </h1>
          <p className="text-sm text-[#556a88] dark:text-[#b9c8dc]">
            Profil aktif: <strong>{profile.nickname}</strong> · tanpa peringkat antar anak
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-2xl bg-[#f4eedf] dark:bg-[#223044] border border-[#dfd5be] dark:border-[#374b66]">
          <button
            type="button"
            onClick={() => setTab('hadiah')}
            className={`min-h-[42px] px-4 rounded-xl text-sm font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              tab === 'hadiah'
                ? 'bg-[#3b6b94] text-[#fbf7ec]'
                : 'text-[#556a88] dark:text-[#b9c8dc]'
            }`}
          >
            <Award className="w-4 h-4" />
            Hadiah
          </button>
          <button
            type="button"
            onClick={() => setTab('rekap')}
            className={`min-h-[42px] px-4 rounded-xl text-sm font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              tab === 'rekap'
                ? 'bg-[#3b6b94] text-[#fbf7ec]'
                : 'text-[#556a88] dark:text-[#b9c8dc]'
            }`}
          >
            <ClipboardList className="w-4 h-4" />
            Rekap
          </button>
        </div>
      </div>

      {tab === 'hadiah' ? (
        <div className="space-y-6">
          <LuluHint message="Setiap langkah kecil sangat berharga! Kumpulkan kelima lencana dan keempat mahkota untuk membuka Mahkota Juz 30." />

          {/* Crowns */}
          <section className="rounded-3xl p-5 sm:p-6 surface-card space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold">Mahkota Juz 30</h2>
              <span className="text-xs font-bold text-[#556a88] dark:text-[#b9c8dc] tabular-nums">
                {profile.crowns.length}/5 terkumpul
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {CROWN_ORDER.map((cId) => {
                const earned = profile.crowns.includes(cId);
                const meta = ALL_CROWN_META[cId];
                return (
                  <div
                    key={cId}
                    className={`rounded-3xl p-4 border-2 flex items-center gap-4 ${
                      cId === 'juz30' ? 'sm:col-span-2 lg:col-span-1' : ''
                    } ${
                      earned
                        ? 'bg-[#fff4cf] dark:bg-[#3f3622] border-[#d6b050]'
                        : 'bg-[#f4eedf]/65 dark:bg-[#1c2838] border-[#dfd5be] dark:border-[#374b66]'
                    }`}
                  >
                    <CrownIcon crownId={cId} earned={earned} size={58} />
                    <div className="min-w-0">
                      <p className="font-display font-bold text-lg leading-tight">{meta.title}</p>
                      <p className="text-xs font-bold text-[#556a88] dark:text-[#b9c8dc] tabular-nums">
                        {meta.range}
                      </p>
                      <p className="text-xs text-[#556a88] dark:text-[#b9c8dc] mt-1">
                        {earned ? 'Alhamdulillah, sudah diraih!' : meta.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Badges */}
          <section className="rounded-3xl p-5 sm:p-6 surface-card space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold">Lencana Belajar</h2>
              <span className="text-xs font-bold text-[#556a88] dark:text-[#b9c8dc] tabular-nums">
                {profile.badges.length}/5 terkumpul
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {BADGE_ORDER.map((bId) => {
                const earned = profile.badges.includes(bId);
                const meta = BADGE_META[bId];
                return (
                  <div
                    key={bId}
                    className={`rounded-3xl p-4 border-2 flex items-center gap-3.5 ${
                      earned
                        ? 'bg-[#e0f3e1]/80 dark:bg-[#223c32] border-[#8bc290] dark:border-[#4b7d60]'
                        : 'bg-[#f4eedf]/65 dark:bg-[#1c2838] border-[#dfd5be] dark:border-[#374b66]'
                    }`}
                  >
                    <BadgeIcon badgeId={bId} earned={earned} size={56} />
                    <div className="min-w-0">
                      <p className="font-display font-bold text-lg leading-tight">{meta.title}</p>
                      <p className="text-xs text-[#556a88] dark:text-[#b9c8dc] mt-0.5">
                        {meta.subtitle}
                      </p>
                      <p className="text-xs font-bold mt-1 text-[#3f7a53] dark:text-[#8fd1a3]">
                        {earned ? 'Sudah diraih' : 'Belum diraih'}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Change companion anytime */}
          <section className="rounded-3xl p-5 sm:p-6 surface-card space-y-4">
            <h2 className="font-display text-xl font-bold flex items-center gap-2">
              <Users className="w-5 h-5 text-[#3b6b94] dark:text-[#9bc5e6]" />
              Pilih Teman Belajarmu
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {CHARACTERS.map((c) => {
                const active = profile.avatarId === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onChangeAvatar(c.id)}
                    className={`p-3 rounded-3xl border-2 flex flex-col items-center gap-2 text-center transition-colors ${
                      active
                        ? 'bg-[#dceefa] dark:bg-[#2c4361] border-[#3b6b94] dark:border-[#7fb3db]'
                        : 'bg-[#f4eedf] dark:bg-[#1c2838] border-transparent hover:border-[#dfd5be]'
                    }`}
                  >
                    <CharacterAvatar avatarId={c.id} size="md" />
                    <div>
                      <p className="font-display font-bold text-base">{c.name}</p>
                      <p className="text-[11px] leading-tight text-[#556a88] dark:text-[#b9c8dc]">
                        {c.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Summary counts */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-3xl p-4 surface-card text-center">
              <p className="font-display text-3xl font-bold tabular-nums text-[#3b6b94] dark:text-[#9bc5e6]">
                {learnedList.length}
              </p>
              <p className="text-xs font-bold text-[#556a88] dark:text-[#b9c8dc]">
                Sudah Dipelajari
              </p>
            </div>
            <div className="rounded-3xl p-4 surface-card text-center">
              <p className="font-display text-3xl font-bold tabular-nums text-[#3f7a53] dark:text-[#8fd1a3]">
                {lancarList.length}
              </p>
              <p className="text-xs font-bold text-[#556a88] dark:text-[#b9c8dc]">Lancar</p>
            </div>
            <div className="rounded-3xl p-4 surface-card text-center">
              <p className="font-display text-3xl font-bold tabular-nums text-[#b55d45] dark:text-[#f0a893]">
                {ulangiList.length}
              </p>
              <p className="text-xs font-bold text-[#556a88] dark:text-[#b9c8dc]">Perlu Diulang</p>
            </div>
          </div>

          {/* 3 Rekap lists */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <section className="rounded-3xl p-5 surface-card space-y-3">
              <h2 className="font-display text-lg font-bold text-[#3f7a53] dark:text-[#8fd1a3]">
                Lancar ({lancarList.length})
              </h2>
              {lancarList.length === 0 ? (
                <p className="text-sm text-[#556a88] dark:text-[#b9c8dc]">
                  Belum ada surah bertanda Lancar. Semangat terus ya!
                </p>
              ) : (
                <div className="space-y-2">
                  {lancarList.map((s) => (
                    <button
                      key={s.nomor}
                      type="button"
                      onClick={() => onOpenSurah(s.nomor, 'murajaah')}
                      className="w-full p-3 rounded-2xl bg-[#e0f3e1]/75 dark:bg-[#223c32] text-left flex items-center justify-between gap-2 text-sm font-bold"
                    >
                      <span>
                        {s.nomor}. {s.namaLatin}
                      </span>
                      <CheckCircle2 className="w-4 h-4 text-[#3f7a53] dark:text-[#8fd1a3]" />
                    </button>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-3xl p-5 surface-card space-y-3">
              <h2 className="font-display text-lg font-bold text-[#b55d45] dark:text-[#f0a893]">
                Perlu Diulang ({ulangiList.length})
              </h2>
              {ulangiList.length === 0 ? (
                <p className="text-sm text-[#556a88] dark:text-[#b9c8dc]">
                  Tidak ada surah yang ditandai perlu diulang saat ini.
                </p>
              ) : (
                <div className="space-y-2">
                  {ulangiList.map((s) => (
                    <button
                      key={s.nomor}
                      type="button"
                      onClick={() => onOpenSurah(s.nomor, 'dengar')}
                      className="w-full p-3 rounded-2xl bg-[#ffe5da]/80 dark:bg-[#432d27] text-left text-sm font-bold"
                    >
                      {s.nomor}. {s.namaLatin}
                    </button>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-3xl p-5 surface-card space-y-3">
              <h2 className="font-display text-lg font-bold text-[#3b6b94] dark:text-[#9bc5e6]">
                Sudah Dipelajari ({learnedList.length})
              </h2>
              {learnedList.length === 0 ? (
                <p className="text-sm text-[#556a88] dark:text-[#b9c8dc]">
                  Mulai dari Surah 114 (An-Nas) pada tab Peta.
                </p>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {learnedList.map((s) => (
                    <button
                      key={s.nomor}
                      type="button"
                      onClick={() => onOpenSurah(s.nomor, 'kenalan')}
                      className="w-full p-3 rounded-2xl bg-[#f4eedf] dark:bg-[#1c2838] text-left flex items-center justify-between text-sm font-bold"
                    >
                      <span>
                        {s.nomor}. {s.namaLatin}
                      </span>
                      <span className="text-xs text-[#556a88] dark:text-[#b9c8dc]">
                        Ayat {progressMap[s.nomor]?.lastAyah || 1}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Riwayat Setoran */}
          <section className="rounded-3xl p-5 sm:p-6 surface-card space-y-3">
            <h2 className="font-display text-xl font-bold">Riwayat Penilaian Setor Hafalan</h2>
            {setoranHistory.length === 0 ? (
              <p className="text-sm text-[#556a88] dark:text-[#b9c8dc]">
                Belum ada catatan setoran. Orang tua/guru bisa menilai di tahap 5 (Setor Hafalan).
              </p>
            ) : (
              <div className="divide-y divide-[#dfd5be] dark:divide-[#374b66]">
                {setoranHistory.slice(0, 15).map((r) => {
                  const info = surahs.find((s) => s.nomor === r.surahNumber);
                  return (
                    <div
                      key={r.id}
                      className="py-3 flex flex-wrap items-start justify-between gap-2 text-sm"
                    >
                      <div>
                        <p className="font-bold">
                          Surah {r.surahNumber} {info ? `· ${info.namaLatin}` : ''} ({r.ayahRange})
                        </p>
                        {r.note && (
                          <p className="text-xs text-[#556a88] dark:text-[#b9c8dc] mt-0.5">
                            {r.note}
                          </p>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-xs">
                          {r.rating === 'lancar'
                            ? 'Lancar'
                            : r.rating === 'cukup'
                            ? 'Perlu Latihan'
                            : 'Ulang Lagi'}
                        </p>
                        <p className="text-[11px] text-[#556a88] dark:text-[#b9c8dc] tabular-nums">
                          {formatShortDate(r.createdAtMs)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
