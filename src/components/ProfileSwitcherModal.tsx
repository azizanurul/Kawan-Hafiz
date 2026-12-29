import { FormEvent, useState } from 'react';
import { LogOut, Plus, Trash2, X, Check } from 'lucide-react';
import { AvatarId, ChildProfile } from '../types';
import { BLUEPRINT_LIMITS, CHARACTERS } from '../constants/game';
import { CharacterAvatar } from './Scenery';
import { sanitizeNickname } from '../services/firestoreService';

interface Props {
  open: boolean;
  onClose: () => void;
  profiles: ChildProfile[];
  activeProfileId: string;
  isGuestMode: boolean;
  parentEmail: string | null;
  onSelectProfile: (id: string) => void;
  onAddProfile: (nickname: string, avatarId: AvatarId) => Promise<void>;
  onChangeAvatar: (profileId: string, avatarId: AvatarId) => Promise<void>;
  onSignOut: () => void;
  onDeleteAccount: () => Promise<void>;
}

export function ProfileSwitcherModal({
  open,
  onClose,
  profiles,
  activeProfileId,
  isGuestMode,
  parentEmail,
  onSelectProfile,
  onAddProfile,
  onChangeAvatar,
  onSignOut,
  onDeleteAccount,
}: Props) {
  const [newName, setNewName] = useState('');
  const [newAvatar, setNewAvatar] = useState<AvatarId>('hana');
  const [busy, setBusy] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!open) return null;

  const activeProfile = profiles.find((p) => p.id === activeProfileId) || profiles[0];

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const clean = sanitizeNickname(newName);
    if (clean.length < BLUEPRINT_LIMITS.NICKNAME_MIN) {
      setErrorMsg('Nickname minimal 2 huruf.');
      return;
    }
    setBusy(true);
    try {
      await onAddProfile(clean, newAvatar);
      setNewName('');
      setShowAdd(false);
    } catch {
      setErrorMsg('Belum bisa menambahkan profil. Coba lagi sebentar ya.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    setErrorMsg('');
    setBusy(true);
    try {
      await onDeleteAccount();
      setConfirmDelete(false);
      onClose();
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/requires-recent-login') {
        setErrorMsg(
          'Demi keamanan, silakan keluar lalu masuk kembali lewat tautan email sebelum menghapus akun.'
        );
      } else {
        setErrorMsg('Gagal menghapus akun. Silakan coba lagi.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1c2838]/45 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Profil Anak dan Teman Belajar"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[88vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#fbf7ec] dark:bg-[#223044] border border-[#dfd5be] dark:border-[#374b66] p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#2e4466] dark:text-[#eef2f7]">
              Profil Anak &amp; Akun
            </h2>
            <p className="text-xs text-[#556a88] dark:text-[#b9c8dc]">
              {isGuestMode
                ? 'Mode Tamu Lokal (tersimpan di perangkat ini saja)'
                : parentEmail || 'Akun Orang Tua Terverifikasi'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-2xl bg-[#f4eedf] dark:bg-[#2b3c54]"
            aria-label="Tutup profil"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {errorMsg && (
          <div className="rounded-2xl p-3 bg-[#ffe5da] dark:bg-[#432d27] text-sm font-semibold text-[#7d3624] dark:text-[#f5c2b3]">
            {errorMsg}
          </div>
        )}

        {/* List of children (kakak-adik) */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-[#556a88] dark:text-[#b9c8dc]">
              Pilih Profil Kakak-Adik
            </h3>
            <button
              type="button"
              onClick={() => setShowAdd((v) => !v)}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#e0f3e1] dark:bg-[#2d4c40] text-[#2e4466] dark:text-[#eef2f7] text-xs font-bold flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              Tambah Anak
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2">
            {profiles.map((p) => {
              const active = p.id === activeProfileId;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectProfile(p.id)}
                  className={`flex items-center gap-3 p-3 rounded-2xl border-2 text-left transition-colors ${
                    active
                      ? 'bg-[#dceefa] dark:bg-[#2c4361] border-[#3b6b94] dark:border-[#7fb3db]'
                      : 'bg-[#f4eedf] dark:bg-[#1c2838] border-transparent hover:border-[#dfd5be] dark:hover:border-[#374b66]'
                  }`}
                >
                  <CharacterAvatar avatarId={p.avatarId} size="sm" />
                  <div className="flex-1 min-w-0">
                    <p className="font-display font-bold text-lg truncate">{p.nickname}</p>
                    <p className="text-xs text-[#556a88] dark:text-[#b9c8dc] tabular-nums">
                      Terakhir: Surah {p.lastSurah} · {p.badges.length} lencana · {p.crowns.length}{' '}
                      mahkota
                    </p>
                  </div>
                  {active && (
                    <span className="w-8 h-8 rounded-full bg-[#3b6b94] text-[#fbf7ec] flex items-center justify-center shrink-0">
                      <Check className="w-4 h-4" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Add sibling profile */}
        {showAdd && (
          <form
            onSubmit={handleAdd}
            className="rounded-2xl p-4 bg-[#f4eedf] dark:bg-[#1c2838] border border-[#dfd5be] dark:border-[#374b66] space-y-3"
          >
            <h4 className="font-bold text-sm">Tambah Profil Anak Baru</h4>
            <input
              type="text"
              value={newName}
              maxLength={BLUEPRINT_LIMITS.NICKNAME_MAX}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nickname anak"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#fbf7ec] dark:bg-[#223044] border border-[#dfd5be] dark:border-[#374b66]"
            />
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {CHARACTERS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setNewAvatar(c.id)}
                  className={`flex flex-col items-center p-1.5 rounded-xl border-2 ${
                    newAvatar === c.id
                      ? 'border-[#3b6b94] bg-[#dceefa] dark:bg-[#2c4361]'
                      : 'border-transparent'
                  }`}
                >
                  <CharacterAvatar avatarId={c.id} size="xs" />
                  <span className="text-[11px] font-bold mt-1">{c.name}</span>
                </button>
              ))}
            </div>
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="min-h-[40px] px-4 rounded-xl text-sm font-bold text-[#556a88]"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={busy}
                className="min-h-[40px] px-4 rounded-xl bg-[#3f7a53] text-[#fbf7ec] text-sm font-bold disabled:opacity-60"
              >
                Simpan Profil
              </button>
            </div>
          </form>
        )}

        {/* Change current companion anytime */}
        {activeProfile && (
          <div className="space-y-2.5 pt-2 border-t border-[#dfd5be] dark:border-[#374b66]">
            <h3 className="font-bold text-sm text-[#556a88] dark:text-[#b9c8dc]">
              Ganti Teman Belajar ({activeProfile.nickname})
            </h3>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {CHARACTERS.map((c) => {
                const selected = activeProfile.avatarId === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onChangeAvatar(activeProfile.id, c.id)}
                    className={`flex flex-col items-center p-2 rounded-2xl border-2 transition-colors ${
                      selected
                        ? 'bg-[#fff4cf] dark:bg-[#564a2d] border-[#d6b050]'
                        : 'bg-[#f4eedf] dark:bg-[#1c2838] border-transparent hover:border-[#dfd5be]'
                    }`}
                  >
                    <CharacterAvatar avatarId={c.id} size="xs" />
                    <span className="text-xs font-bold mt-1 whitespace-nowrap">{c.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Sign Out & Delete Account */}
        <div className="pt-3 border-t border-[#dfd5be] dark:border-[#374b66] space-y-2">
          <button
            type="button"
            onClick={onSignOut}
            className="w-full min-h-[46px] px-4 rounded-2xl bg-[#f4eedf] dark:bg-[#2b3c54] hover:bg-[#e8dec7] dark:hover:bg-[#354a66] text-sm font-bold flex items-center justify-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            {isGuestMode ? 'Keluar dari Mode Tamu' : 'Keluar Akun'}
          </button>

          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="w-full min-h-[44px] px-4 rounded-2xl text-[#b55d45] dark:text-[#f0a893] hover:bg-[#ffe5da]/60 dark:hover:bg-[#432d27] text-sm font-bold flex items-center justify-center gap-2"
            >
              <Trash2 className="w-4 h-4" />
              {isGuestMode ? 'Hapus Data Lokal' : 'Hapus Akun Beserta Semua Data'}
            </button>
          ) : (
            <div className="rounded-2xl p-4 bg-[#ffe5da] dark:bg-[#432d27] border border-[#e6a488] dark:border-[#7d5246] space-y-3">
              <p className="text-sm font-bold text-[#7d3624] dark:text-[#f5c2b3]">
                Yakin ingin menghapus seluruh profil anak, progres, jadwal murajaah, lencana, dan mahkota secara permanen?
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="flex-1 min-h-[44px] rounded-xl bg-[#fbf7ec] dark:bg-[#223044] text-sm font-bold"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleDelete}
                  className="flex-1 min-h-[44px] rounded-xl bg-[#b55d45] text-[#fbf7ec] text-sm font-bold disabled:opacity-60"
                >
                  Ya, Hapus Permanen
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
