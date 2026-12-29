import { Moon, Sun, Type, Wind, Volume2, X, ShieldCheck } from 'lucide-react';
import { FIREBASE_CONSOLE_STEPS, FONT_SCALES, QARI_OPTIONS } from '../constants/game';
import { FontScaleId, QariId, UserSettings } from '../types';

interface Props {
  open: boolean;
  onClose: () => void;
  settings: UserSettings;
  onUpdate: (partial: Partial<UserSettings>) => void;
}

export function SettingsModal({ open, onClose, settings, onUpdate }: Props) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1c2838]/45 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Pengaturan Tampilan dan Qari"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[88vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#fbf7ec] dark:bg-[#223044] border border-[#dfd5be] dark:border-[#374b66] p-6 space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-2xl font-bold text-[#2e4466] dark:text-[#eef2f7]">
            Pengaturan Nyaman
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-2xl bg-[#f4eedf] dark:bg-[#2b3c54] hover:bg-[#e8dec7] dark:hover:bg-[#354a66] text-[#2e4466] dark:text-[#eef2f7] transition-colors"
            aria-label="Tutup pengaturan"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Malam */}
        <div className="flex items-center justify-between gap-4 py-2 border-b border-[#dfd5be] dark:border-[#374b66]">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#dceefa] dark:bg-[#2c4361] flex items-center justify-center text-[#3b6b94] dark:text-[#f0cf7d]">
              {settings.nightMode ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
            </div>
            <div>
              <p className="font-bold text-[#2e4466] dark:text-[#eef2f7]">Mode Malam Redup</p>
              <p className="text-sm text-[#556a88] dark:text-[#b9c8dc]">
                Layar lembut agar mata tetap nyaman saat gelap
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onUpdate({ nightMode: !settings.nightMode })}
            className={`min-h-[44px] px-4 rounded-2xl font-bold text-sm whitespace-nowrap transition-colors ${
              settings.nightMode
                ? 'bg-[#f0cf7d] text-[#1c2838]'
                : 'bg-[#dceefa] text-[#2e4466] border border-[#88b9dc]'
            }`}
          >
            {settings.nightMode ? 'Aktif' : 'Nonaktif'}
          </button>
        </div>

        {/* Kurangi Animasi */}
        <div className="flex items-center justify-between gap-4 py-2 border-b border-[#dfd5be] dark:border-[#374b66]">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#e0f3e1] dark:bg-[#2d4c40] flex items-center justify-center text-[#3f7a53] dark:text-[#8fd1a3]">
              <Wind className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-[#2e4466] dark:text-[#eef2f7]">Kurangi Animasi</p>
              <p className="text-sm text-[#556a88] dark:text-[#b9c8dc]">
                Tampilan tenang tanpa gerakan mengambang
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onUpdate({ reduceMotion: !settings.reduceMotion })}
            className={`min-h-[44px] px-4 rounded-2xl font-bold text-sm whitespace-nowrap transition-colors ${
              settings.reduceMotion
                ? 'bg-[#3f7a53] text-[#fbf7ec]'
                : 'bg-[#e0f3e1] text-[#2e4466] border border-[#8bc290]'
            }`}
          >
            {settings.reduceMotion ? 'Aktif' : 'Nonaktif'}
          </button>
        </div>

        {/* Ukuran Huruf */}
        <div className="space-y-3 py-2 border-b border-[#dfd5be] dark:border-[#374b66]">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#fff4cf] dark:bg-[#564a2d] flex items-center justify-center text-[#a87624] dark:text-[#f0cf7d]">
              <Type className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-[#2e4466] dark:text-[#eef2f7]">Ukuran Huruf & Ayat</p>
              <p className="text-sm text-[#556a88] dark:text-[#b9c8dc]">
                Atur agar tulisan Arab dan Latin mudah dibaca
              </p>
            </div>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {FONT_SCALES.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdate({ fontScale: opt.id as FontScaleId })}
                className={`min-h-[44px] rounded-2xl text-sm font-bold transition-colors whitespace-nowrap ${
                  settings.fontScale === opt.id
                    ? 'bg-[#3b6b94] text-[#fbf7ec]'
                    : 'bg-[#f4eedf] dark:bg-[#2b3c54] text-[#2e4466] dark:text-[#eef2f7] hover:bg-[#e8dec7] dark:hover:bg-[#354a66]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Pilihan Qari */}
        <div className="space-y-3 py-1">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#ffe5da] dark:bg-[#5c3d35] flex items-center justify-center text-[#b55d45] dark:text-[#f0a893]">
              <Volume2 className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-[#2e4466] dark:text-[#eef2f7]">Pilih Qari Tilawah</p>
              <p className="text-sm text-[#556a88] dark:text-[#b9c8dc]">
                Suara asli dari layanan equran.id
              </p>
            </div>
          </div>
          <select
            value={settings.defaultQari}
            onChange={(e) => onUpdate({ defaultQari: e.target.value as QariId })}
            className="w-full min-h-[48px] px-4 rounded-2xl bg-[#f4eedf] dark:bg-[#2b3c54] border border-[#dfd5be] dark:border-[#374b66] text-[#2e4466] dark:text-[#eef2f7] font-semibold"
          >
            {QARI_OPTIONS.map((q) => (
              <option key={q.id} value={q.id}>
                {q.label}
              </option>
            ))}
          </select>
        </div>

        {/* Panduan Firebase ringkas */}
        <details className="rounded-2xl bg-[#f4eedf] dark:bg-[#1c2838] p-4 border border-[#dfd5be] dark:border-[#374b66]">
          <summary className="cursor-pointer font-bold text-sm flex items-center gap-2 text-[#2e4466] dark:text-[#eef2f7]">
            <ShieldCheck className="w-4 h-4 text-[#3f7a53] dark:text-[#8fd1a3]" />
            Catatan Orang Tua: Pengaturan Login Email
          </summary>
          <ol className="mt-3 space-y-2 text-xs leading-relaxed text-[#556a88] dark:text-[#b9c8dc] list-decimal pl-5">
            {FIREBASE_CONSOLE_STEPS.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
        </details>
      </div>
    </div>
  );
}
