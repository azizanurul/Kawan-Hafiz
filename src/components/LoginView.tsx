import { FormEvent, useState } from 'react';
import { GoogleAuthProvider, sendSignInLinkToEmail, signInWithPopup } from 'firebase/auth';
import { CheckCircle2, Mail, ShieldCheck, ArrowRight, Settings2 } from 'lucide-react';
import { auth } from '../firebase';
import { AvatarId } from '../types';
import {
  BLUEPRINT_LIMITS,
  CHARACTERS,
  FIREBASE_CONSOLE_STEPS,
  PENDING_AVATAR_KEY,
  PENDING_CONSENT_KEY,
  PENDING_EMAIL_KEY,
  PENDING_NICKNAME_KEY,
} from '../constants/game';
import { CharacterAvatar, LuluMascot, TamanLangitBackdrop } from './Scenery';
import { sanitizeNickname } from '../services/firestoreService';

interface Props {
  nightMode: boolean;
  onOpenSettings: () => void;
  onStartLocalGuest: (nickname: string, avatarId: AvatarId) => void;
  verifyingLink: boolean;
  needEmailConfirmForLink: boolean;
  onConfirmLinkEmail: (email: string) => void;
  authError: string;
}

export function LoginView({
  nightMode,
  onOpenSettings,
  onStartLocalGuest,
  verifyingLink,
  needEmailConfirmForLink,
  onConfirmLinkEmail,
  authError,
}: Props) {
  const [nickname, setNickname] = useState('');
  const [email, setEmail] = useState('');
  const [avatarId, setAvatarId] = useState<AvatarId>('hafiz');
  const [consent, setConsent] = useState(false);
  const [sending, setSending] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [sentTo, setSentTo] = useState('');
  const [formError, setFormError] = useState('');
  const [confirmEmailInput, setConfirmEmailInput] = useState('');

  const handleGoogleSignIn = async () => {
    setFormError('');
    const cleanName = sanitizeNickname(nickname);
    if (cleanName.length < BLUEPRINT_LIMITS.NICKNAME_MIN) {
      setFormError('Isi nama panggilan (nickname) anak minimal 2 huruf dulu ya.');
      return;
    }
    if (!consent) {
      setFormError('Centang persetujuan orang tua terlebih dahulu.');
      return;
    }

    setGoogleBusy(true);
    try {
      window.localStorage.setItem(PENDING_NICKNAME_KEY, cleanName);
      window.localStorage.setItem(PENDING_CONSENT_KEY, 'true');
      window.localStorage.setItem(PENDING_AVATAR_KEY, avatarId);
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setFormError('Jendela masuk Google ditutup sebelum selesai.');
      } else if (code === 'auth/popup-blocked') {
        setFormError('Jendela popup diblokir browser. Izinkan popup untuk masuk dengan Google.');
      } else {
        setFormError('Belum bisa masuk dengan Google saat ini. Coba lagi sebentar ya.');
      }
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');

    const cleanName = sanitizeNickname(nickname);
    if (cleanName.length < BLUEPRINT_LIMITS.NICKNAME_MIN) {
      setFormError('Isi nama panggilan (nickname) anak minimal 2 huruf ya.');
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError('Masukkan email orang tua yang valid.');
      return;
    }
    if (!consent) {
      setFormError('Centang persetujuan orang tua terlebih dahulu.');
      return;
    }

    setSending(true);
    try {
      const targetEmail = email.trim().toLowerCase();
      window.localStorage.setItem(PENDING_EMAIL_KEY, targetEmail);
      window.localStorage.setItem(PENDING_NICKNAME_KEY, cleanName);
      window.localStorage.setItem(PENDING_CONSENT_KEY, 'true');
      window.localStorage.setItem(PENDING_AVATAR_KEY, avatarId);

      await sendSignInLinkToEmail(auth, targetEmail, {
        url: window.location.origin + window.location.pathname,
        handleCodeInApp: true,
      });

      setSentTo(targetEmail);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setFormError(
          'Tautan masuk email belum diaktifkan di Firebase Console. Lihat panduan singkat di bawah atau gunakan Mode Tamu Lokal untuk mencoba dulu.'
        );
      } else if (code === 'auth/unauthorized-domain') {
        setFormError(
          'Domain aplikasi ini belum ditambahkan ke Authorized domains di Firebase Authentication.'
        );
      } else if (code === 'auth/invalid-email') {
        setFormError('Format email kurang tepat. Mohon periksa kembali.');
      } else if (code === 'auth/too-many-requests') {
        setFormError('Terlalu banyak permintaan tautan. Tunggu beberapa menit lalu coba lagi.');
      } else {
        setFormError('Tautan belum berhasil dikirim. Periksa koneksi internet lalu coba lagi.');
      }
    } finally {
      setSending(false);
    }
  };

  const handleGuestStart = () => {
    const cleanName = sanitizeNickname(nickname) || 'Sahabat';
    onStartLocalGuest(cleanName, avatarId);
  };

  return (
    <div className="min-h-screen relative flex flex-col">
      <TamanLangitBackdrop nightMode={nightMode} />

      {/* Compact top bar */}
      <header className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
          <LuluMascot size={36} />
          <span className="font-display text-2xl font-bold text-[#2e4466] dark:text-[#eef2f7]">
            Kawan Hafiz
          </span>
        </div>
        <button
          type="button"
          onClick={onOpenSettings}
          className="min-h-[44px] px-4 rounded-2xl bg-[#f4eedf]/90 dark:bg-[#223044]/90 border border-[#dfd5be] dark:border-[#374b66] text-sm font-bold text-[#2e4466] dark:text-[#eef2f7] flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <Settings2 className="w-4 h-4" />
          Tampilan
        </button>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-4 pb-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left/Top Welcome Scene: Hana LEFT, Hafiz RIGHT */}
        <section className="lg:col-span-6 text-center space-y-5">
          <div className="inline-flex items-center gap-2 text-sm font-bold text-[#3f7a53] dark:text-[#8fd1a3]">
            <span>Belajar Juz 30</span>
            <span aria-hidden="true">·</span>
            <span>Usia 6–12 Tahun</span>
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-bold leading-tight text-[#2e4466] dark:text-[#eef2f7]">
            Sahabat lembut untuk membaca &amp; menghafal Juz 30
          </h1>
          <p className="text-base text-[#556a88] dark:text-[#b9c8dc] max-w-md mx-auto leading-relaxed">
            Ditemani suara qari asli, permainan Susun Mushaf, jadwal murajaah bertahap, dan pengawasan orang tua.
          </p>

          {/* Hana on LEFT, Lulu center, Hafiz on RIGHT */}
          <div className="flex items-end justify-center gap-3 sm:gap-5 pt-2">
            <div className="flex flex-col items-center gap-1.5">
              <CharacterAvatar avatarId="hana" size="hero" rounded="rounded-3xl" />
              <span className="text-sm font-bold text-[#2e4466] dark:text-[#eef2f7]">Hana</span>
            </div>
            <div className="pb-6 hidden sm:block">
              <LuluMascot size={62} />
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <CharacterAvatar avatarId="hafiz" size="hero" rounded="rounded-3xl" />
              <span className="text-sm font-bold text-[#2e4466] dark:text-[#eef2f7]">Hafiz</span>
            </div>
          </div>
        </section>

        {/* Right/Bottom Login Card */}
        <section className="lg:col-span-6">
          <div className="rounded-3xl p-6 sm:p-8 surface-card space-y-5 shadow-sm">
            {verifyingLink ? (
              <div className="text-center py-8 space-y-4">
                <LuluMascot size={64} className="mx-auto" />
                <h2 className="font-display text-2xl font-bold">Memeriksa tautan masuk...</h2>
                <p className="text-sm text-[#556a88] dark:text-[#b9c8dc]">
                  Tunggu sebentar ya, kami sedang membuka akun Kawan Hafiz.
                </p>
              </div>
            ) : needEmailConfirmForLink ? (
              <div className="space-y-4">
                <h2 className="font-display text-2xl font-bold">Konfirmasi Email Orang Tua</h2>
                <p className="text-sm text-[#556a88] dark:text-[#b9c8dc]">
                  Sepertinya tautan dibuka dari perangkat berbeda. Ketik kembali email orang tua yang menerima tautan masuk.
                </p>
                <input
                  type="email"
                  value={confirmEmailInput}
                  onChange={(e) => setConfirmEmailInput(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full min-h-[48px] px-4 rounded-2xl bg-[#fbf7ec] dark:bg-[#1c2838] border border-[#dfd5be] dark:border-[#374b66] text-[#2e4466] dark:text-[#eef2f7]"
                />
                {authError && (
                  <p className="text-sm font-semibold text-[#b55d45] dark:text-[#f0a893]">{authError}</p>
                )}
                <button
                  type="button"
                  onClick={() => onConfirmLinkEmail(confirmEmailInput)}
                  className="w-full min-h-[48px] rounded-2xl bg-[#3b6b94] hover:bg-[#2f5779] text-[#fbf7ec] font-bold"
                >
                  Masuk Sekarang
                </button>
              </div>
            ) : sentTo ? (
              <div className="text-center py-4 space-y-4">
                <div className="w-16 h-16 mx-auto rounded-full bg-[#e0f3e1] dark:bg-[#2d4c40] flex items-center justify-center text-[#3f7a53] dark:text-[#8fd1a3]">
                  <CheckCircle2 className="w-9 h-9" />
                </div>
                <h2 className="font-display text-2xl font-bold">Tautan masuk sudah dikirim</h2>
                <p className="text-sm text-[#556a88] dark:text-[#b9c8dc] leading-relaxed">
                  Silakan buka kotak masuk email <strong>{sentTo}</strong> lalu ketuk tautan masuk tanpa kata sandi. Periksa juga folder spam bila belum terlihat.
                </p>
                <button
                  type="button"
                  onClick={() => setSentTo('')}
                  className="min-h-[44px] px-5 rounded-2xl bg-[#f4eedf] dark:bg-[#2b3c54] font-bold text-sm"
                >
                  Gunakan email lain
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#2e4466] dark:text-[#eef2f7]">
                    Masuk Tanpa Kata Sandi
                  </h2>
                  <p className="text-sm text-[#556a88] dark:text-[#b9c8dc]">
                    Hanya nickname dan email orang tua. Tanpa nama lengkap, foto, alamat, atau tanggal lahir.
                  </p>
                </div>

                {(formError || authError) && (
                  <div className="rounded-2xl p-3.5 bg-[#ffe5da] dark:bg-[#432d27] border border-[#e6a488] dark:border-[#7d5246] text-sm font-semibold text-[#7d3624] dark:text-[#f5c2b3]">
                    {formError || authError}
                  </div>
                )}

                <div className="space-y-1.5">
                  <label htmlFor="nickname-input" className="block text-sm font-bold">
                    Nickname anak
                  </label>
                  <input
                    id="nickname-input"
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.NICKNAME_MAX}
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder="Contoh: Aisyah atau Zaid"
                    className="w-full min-h-[48px] px-4 rounded-2xl bg-[#fbf7ec] dark:bg-[#1c2838] border border-[#dfd5be] dark:border-[#374b66] text-[#2e4466] dark:text-[#eef2f7]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="email-input" className="block text-sm font-bold">
                    Email orang tua <span className="font-normal text-[#556a88] dark:text-[#b9c8dc]">(khusus tautan email)</span>
                  </label>
                  <div className="relative">
                    <Mail className="w-5 h-5 text-[#556a88] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="email-input"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="orangtua@contoh.com"
                      className="w-full min-h-[48px] pl-11 pr-4 rounded-2xl bg-[#fbf7ec] dark:bg-[#1c2838] border border-[#dfd5be] dark:border-[#374b66] text-[#2e4466] dark:text-[#eef2f7]"
                    />
                  </div>
                </div>

                {/* Pick first companion */}
                <div className="space-y-2">
                  <span className="block text-sm font-bold">Pilih teman belajar pertama</span>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {CHARACTERS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setAvatarId(c.id)}
                        className={`flex flex-col items-center gap-1 p-1.5 rounded-2xl border-2 transition-colors ${
                          avatarId === c.id
                            ? 'bg-[#dceefa] dark:bg-[#2c4361] border-[#3b6b94] dark:border-[#7fb3db]'
                            : 'bg-transparent border-transparent hover:bg-[#f4eedf] dark:hover:bg-[#2b3c54]'
                        }`}
                      >
                        <CharacterAvatar avatarId={c.id} size="xs" />
                        <span className="text-xs font-bold whitespace-nowrap">{c.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex items-start gap-3 cursor-pointer p-3 rounded-2xl bg-[#f4eedf] dark:bg-[#1c2838] border border-[#dfd5be] dark:border-[#374b66]">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-0.5 w-5 h-5 accent-[#3f7a53] shrink-0"
                  />
                  <span className="text-xs sm:text-sm leading-snug text-[#2e4466] dark:text-[#eef2f7]">
                    Saya orang tua/wali dan menyetujui penyimpanan progres belajar anak di akun pribadi ini. Rekaman suara tidak dikirim ke server.
                  </span>
                </label>

                <button
                  type="button"
                  disabled={googleBusy || sending}
                  onClick={handleGoogleSignIn}
                  className="w-full min-h-[50px] px-6 rounded-2xl bg-[#3b6b94] hover:bg-[#2f5779] disabled:opacity-60 text-[#fbf7ec] font-bold text-base flex items-center justify-center gap-2 transition-colors"
                >
                  {googleBusy ? 'Membuka Google...' : 'Masuk dengan Akun Google Orang Tua'}
                  <ArrowRight className="w-5 h-5" />
                </button>

                <button
                  type="submit"
                  disabled={sending || googleBusy}
                  className="w-full min-h-[46px] px-6 rounded-2xl bg-[#dceefa] dark:bg-[#22354e] hover:bg-[#c8e3f6] dark:hover:bg-[#2d4563] border border-[#88b9dc] dark:border-[#4a6f96] disabled:opacity-60 text-[#2e4466] dark:text-[#eef2f7] font-bold text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <Mail className="w-4 h-4" />
                  {sending ? 'Mengirim tautan...' : 'Atau Kirim Tautan Masuk ke Email'}
                </button>

                <div className="pt-2 border-t border-[#dfd5be] dark:border-[#374b66] space-y-2 text-center">
                  <button
                    type="button"
                    onClick={handleGuestStart}
                    className="w-full min-h-[44px] px-4 rounded-2xl bg-[#e0f3e1] dark:bg-[#223c32] hover:bg-[#cde8cf] dark:hover:bg-[#2c4f41] text-[#2e4466] dark:text-[#eef2f7] text-sm font-bold transition-colors"
                  >
                    Coba Sementara di Perangkat Ini (Tanpa Cloud)
                  </button>
                  <p className="text-xs text-[#556a88] dark:text-[#b9c8dc]">
                    Mode cloud menyimpan progres antar perangkat &amp; mendukung beberapa profil kakak-adik.
                  </p>
                </div>
              </form>
            )}

            <details className="rounded-2xl bg-[#f4eedf] dark:bg-[#1c2838] p-3.5 border border-[#dfd5be] dark:border-[#374b66]">
              <summary className="cursor-pointer text-xs font-bold flex items-center gap-2 text-[#2e4466] dark:text-[#eef2f7]">
                <ShieldCheck className="w-4 h-4 text-[#3f7a53] dark:text-[#8fd1a3]" />
                Langkah aktifkan login email di Firebase Console
              </summary>
              <ol className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-[#556a88] dark:text-[#b9c8dc] list-decimal pl-5">
                {FIREBASE_CONSOLE_STEPS.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
            </details>
          </div>
        </section>
      </main>
    </div>
  );
}
