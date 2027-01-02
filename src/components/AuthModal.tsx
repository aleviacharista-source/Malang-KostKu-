import React, { useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  updateProfile,
  User,
} from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  Lock,
  Mail,
  Sparkles,
  User as UserIcon,
  X,
} from 'lucide-react';
import {
  CAMPUSES,
  CampusCode,
  KostType,
  UserPreferences,
  formatRupiah,
} from '../data/kostData';
import { auth } from '../firebase';

export type AuthMode = 'login' | 'signin';

interface AuthModalProps {
  isOpen: boolean;
  initialMode: AuthMode;
  promptMessage?: string | null;
  defaultPreferences: UserPreferences;
  onClose: () => void;
  onAuthSuccess: (
    user: User,
    options: {
      mode: AuthMode;
      preferences?: UserPreferences;
      displayName?: string;
    }
  ) => Promise<void>;
}

function mapAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: string }).code)
      : '';
  switch (code) {
    case 'auth/operation-not-allowed':
      return 'Login Email/Password belum diaktifkan di Firebase Console. Aktifkan provider Email/Password pada menu Firebase Authentication → Sign-in method.';
    case 'auth/email-already-in-use':
      return 'Email ini sudah terdaftar. Silakan pindah ke tab Login.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email atau kata sandi tidak cocok. Silakan periksa kembali.';
    case 'auth/weak-password':
      return 'Kata sandi minimal terdiri dari 6 karakter.';
    case 'auth/invalid-email':
      return 'Format email tidak valid.';
    case 'auth/too-many-requests':
      return 'Terlalu banyak percobaan login. Silakan tunggu beberapa saat lalu coba lagi.';
    default:
      return err instanceof Error
        ? err.message
        : 'Terjadi kendala saat autentikasi. Silakan coba lagi.';
  }
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialMode,
  promptMessage,
  defaultPreferences,
  onClose,
  onAuthSuccess,
}) => {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [prefs, setPrefs] = useState<UserPreferences>(defaultPreferences);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setPrefs(defaultPreferences);
      setErrorMsg(null);
      setInfoMsg(null);
    }
  }, [isOpen, initialMode, defaultPreferences]);

  if (!isOpen) return null;

  const campusOptions: { code: CampusCode; label: string }[] = [
    ...CAMPUSES.map((c) => ({ code: c.code, label: c.label })),
    { code: 'Semua', label: 'Semua Area Malang' },
    { code: 'Custom', label: 'Lokasi Kampus Lainnya (Custom)' },
  ];

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!email.trim() || !password.trim()) {
      setErrorMsg('Mohon lengkapi email dan kata sandi terlebih dahulu.');
      return;
    }

    if (mode === 'signin' && !fullName.trim()) {
      setErrorMsg('Mohon isi nama lengkap Anda pada formulir Sign Up.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        const cred = await signInWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );
        await onAuthSuccess(cred.user, { mode: 'login' });
        onClose();
      } else {
        const cred = await createUserWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );
        await updateProfile(cred.user, { displayName: fullName.trim() });
        try {
          await sendEmailVerification(cred.user);
          setInfoMsg(
            'Email verifikasi dikirim. Cek kotak masuk Anda untuk mengaktifkan sinkronisasi penuh.'
          );
        } catch {
          // Ignore verification dispatch failure silently
        }
        await onAuthSuccess(cred.user, {
          mode: 'signin',
          preferences: prefs,
          displayName: fullName.trim(),
        });
        onClose();
      }
    } catch (err) {
  console.error('Firebase Login Error:', err);
  setErrorMsg(mapAuthError(err));
} finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="my-8 w-full max-w-lg overflow-hidden rounded-3xl border border-[#EAE3DA] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div className="flex items-center justify-between border-b border-[#EFEAE2] bg-[#FAF7F3] px-6 py-4">
          <div>
            <h2 className="text-base font-extrabold text-[#241D17]">
              {mode === 'login'
                ? 'Login ke Akun KostKu'
                : 'Sign Up & Atur Preferensi Kost'}
            </h2>
            <p className="text-xs text-[#6A5F53]">
              {promptMessage ||
                (mode === 'login'
                  ? 'Masuk dengan email & kata sandi untuk melihat detail kost & fitur lengkap.'
                  : 'Isi preferensi kost impian Anda di Malang saat mendaftar akun baru.')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela autentikasi"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#EAE3DA] bg-white text-[#6A5F53] hover:text-[#241D17]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="px-6 pt-5">
          <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[#EFEAE2] bg-[#FAF7F3] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg(null);
              }}
              className={`cursor-pointer rounded-xl py-2 text-xs font-bold transition-colors ${
                mode === 'login'
                  ? 'bg-[#512F10] text-white shadow-xs'
                  : 'text-[#6A5F53] hover:text-[#241D17]'
              }`}
            >
              Login (Sudah Punya Akun)
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setErrorMsg(null);
              }}
              className={`cursor-pointer rounded-xl py-2 text-xs font-bold transition-colors ${
                mode === 'signin'
                  ? 'bg-[#512F10] text-white shadow-xs'
                  : 'text-[#6A5F53] hover:text-[#241D17]'
              }`}
            >
              Sign Up (Daftar &amp; Preferensi)
            </button>
          </div>
        </div>

        <div className="max-h-[75vh] overflow-y-auto px-6 py-5 space-y-5">
          {/* Sign In Preferences Section (appears during Sign In!) */}
          {mode === 'signin' && (
            <div className="rounded-2xl border border-[#EAE3DA] bg-[#FAF7F3] p-4 space-y-4">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#512F10]">
                <Sparkles className="h-4 w-4" />
                <span>Pengisian Preferensi Kost Malang</span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#6A5F53]">
                    Area Kampus Tujuan
                  </label>
                  <select
                    value={prefs.campus}
                    onChange={(e) =>
                      setPrefs({ ...prefs, campus: e.target.value as CampusCode })
                    }
                    className="mt-1.5 w-full rounded-xl border border-[#EAE3DA] bg-white px-3 py-2 text-xs font-semibold text-[#241D17] focus:border-[#512F10] focus:outline-none"
                  >
                    {campusOptions.map((opt) => (
                      <option key={opt.code} value={opt.code}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  {prefs.campus === 'Custom' && (
                    <input
                      type="text"
                      maxLength={100}
                      value={prefs.customCampus || ''}
                      onChange={(e) =>
                        setPrefs({ ...prefs, customCampus: e.target.value })
                      }
                      placeholder="Contoh: UMM, ITN, Ma Chung..."
                      className="mt-2 w-full rounded-xl border border-[#D8CFC3] bg-white px-3 py-1.5 text-xs font-medium text-[#241D17] placeholder:text-[#85786A] focus:border-[#512F10] focus:outline-none"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#6A5F53]">
                    Tipe Kost
                  </label>
                  <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-xl border border-[#EAE3DA] bg-white p-1">
                    {(['Putri', 'Putra', 'Campur'] as KostType[]).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setPrefs({ ...prefs, kostType: type })}
                        className={`cursor-pointer rounded-lg py-1.5 text-[11px] font-bold transition-colors ${
                          prefs.kostType === type
                            ? 'bg-[#512F10] text-white'
                            : 'text-[#6A5F53] hover:text-[#241D17]'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold uppercase tracking-wider text-[#6A5F53]">
                    Budget Maksimal / Bulan
                  </span>
                  <span className="font-extrabold text-[#512F10] tabular-nums">
                    {formatRupiah(prefs.maxBudget)}
                  </span>
                </div>
                <input
                  type="range"
                  min={600000}
                  max={4500000}
                  step={100000}
                  value={prefs.maxBudget}
                  onChange={(e) =>
                    setPrefs({ ...prefs, maxBudget: Number(e.target.value) })
                  }
                  className="kostku-slider mt-2 w-full bg-[#E5DFD6]"
                />
                <div className="mt-1 flex justify-between text-[10px] text-[#85786A] tabular-nums">
                  <span>Rp 600 rb</span>
                  <span>Rp 4.5 jt+</span>
                </div>
              </div>

              <div>
                <span className="block text-[11px] font-bold uppercase tracking-wider text-[#6A5F53]">
                  Prioritas Fasilitas
                </span>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setPrefs({ ...prefs, quickReady: !prefs.quickReady })
                    }
                    className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                      prefs.quickReady
                        ? 'border-[#16A34A] bg-[#DCFCE7] text-[#15803D]'
                        : 'border-[#EAE3DA] bg-white text-[#5C5044]'
                    }`}
                  >
                    Ready Siap Huni
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPrefs({ ...prefs, quickAcWifi: !prefs.quickAcWifi })
                    }
                    className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                      prefs.quickAcWifi
                        ? 'border-[#512F10] bg-[#512F10] text-white'
                        : 'border-[#EAE3DA] bg-white text-[#5C5044]'
                    }`}
                  >
                    AC &amp; WiFi Cepat
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPrefs({
                        ...prefs,
                        quickPrivateBath: !prefs.quickPrivateBath,
                      })
                    }
                    className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                      prefs.quickPrivateBath
                        ? 'border-[#512F10] bg-[#512F10] text-white'
                        : 'border-[#EAE3DA] bg-white text-[#5C5044]'
                    }`}
                  >
                    KM Dalam
                  </button>
                </div>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="flex items-start gap-2 rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#B91C1C]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {infoMsg && (
            <div className="flex items-start gap-2 rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] p-3 text-xs text-[#15803D]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{infoMsg}</span>
            </div>
          )}

          {/* Email / Password Form */}
          <form onSubmit={handleEmailSubmit} className="space-y-3">
            {mode === 'signin' && (
              <div>
                <label className="block text-[11px] font-semibold text-[#6A5F53]">
                  Nama Lengkap
                </label>
                <div className="relative mt-1">
                  <UserIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#85786A]" />
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Contoh: Alevia Charista"
                    className="w-full rounded-xl border border-[#EAE3DA] bg-[#FAF7F3] py-2.5 pl-10 pr-4 text-xs text-[#241D17] placeholder:text-[#85786A] focus:border-[#512F10] focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold text-[#6A5F53]">
                Email
              </label>
              <div className="relative mt-1">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#85786A]" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full rounded-xl border border-[#EAE3DA] bg-[#FAF7F3] py-2.5 pl-10 pr-4 text-xs text-[#241D17] placeholder:text-[#85786A] focus:border-[#512F10] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#6A5F53]">
                Kata Sandi
              </label>
              <div className="relative mt-1">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#85786A]" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full rounded-xl border border-[#EAE3DA] bg-[#FAF7F3] py-2.5 pl-10 pr-4 text-xs text-[#241D17] placeholder:text-[#85786A] focus:border-[#512F10] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full cursor-pointer rounded-2xl bg-[#512F10] py-3 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#3B210A] disabled:opacity-60"
            >
              {loading
                ? 'Memproses...'
                : mode === 'login'
                ? 'Login ke KostKu'
                : 'Sign Up & Simpan Preferensi'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
