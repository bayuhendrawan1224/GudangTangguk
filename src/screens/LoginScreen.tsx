import React, { useState } from 'react';
import {
  ShoppingBag,
  Store,
  Eye,
  EyeOff,
  ArrowLeft,
  CheckCircle2,
  UserPlus,
  Phone,
  Lock,
  User,
  MapPin,
  ChevronDown,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { DESTINATION_CITIES } from '../data/initialData';
import { DestinationCity, UserAccount, UserRole } from '../types';
import {
  requestBrowserNotificationPermission,
  showBrowserNotification,
} from '../utils/browserNotifications';
import {
  registerBuyerWithSupabase,
  sendPasswordResetEmail,
  signInToSupabase,
  updatePasswordFromRecovery,
} from '../utils/supabase';

interface LoginScreenProps {
  onLogin: (account: UserAccount) => void | Promise<void>;
  isPasswordRecovery?: boolean;
  passwordRecoveryError?: string | null;
  onDismissPasswordRecoveryError: () => void;
  onPasswordResetComplete: () => void | Promise<void>;
  backendMessage?: string;
  isBackendOffline?: boolean;
  onRetryBackend?: () => void | Promise<void>;
}

type AuthView = 'login' | 'register' | 'success' | 'forgot' | 'recovery';

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onLogin,
  isPasswordRecovery = false,
  passwordRecoveryError,
  onDismissPasswordRecoveryError,
  onPasswordResetComplete,
  backendMessage,
  isBackendOffline = false,
  onRetryBackend,
}) => {
  const [view, setView] = useState<AuthView>('login');
  const [role, setRole] = useState<UserRole>('buyer');
  const [contact, setContact] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [requiresConfirmation, setRequiresConfirmation] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetEmailSent, setResetEmailSent] = useState(false);
  const [resetNotificationNotice, setResetNotificationNotice] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [passwordResetSuccess, setPasswordResetSuccess] = useState(false);

  // Registration fields
  const [regName, setRegName] = useState('');
  const [regContact, setRegContact] = useState('');
  const [regCity, setRegCity] = useState<DestinationCity>('Pekanbaru');
  const [regAddress, setRegAddress] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regPasswordConfirmation, setRegPasswordConfirmation] = useState('');
  const [createdAccount, setCreatedAccount] = useState<UserAccount | null>(null);

  const handleRoleSwitch = (nextRole: UserRole) => {
    setRole(nextRole);
    setError('');
    setContact('');
    setPassword('');
  };

  const openPasswordReset = () => {
    setResetEmail(contact.includes('@') ? contact : '');
    setResetEmailSent(false);
    setError('');
    onDismissPasswordRecoveryError();
    setView('forgot');
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordResetSuccess(false);
    if (!contact.trim() || !password.trim()) {
      setError('Mohon isi Email/No. HP dan Kata Sandi.');
      return;
    }
    setIsSubmitting(true);
    setError('');
    try {
      const account = await signInToSupabase(contact, password, role);
      await onLogin(account);
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : 'Gagal masuk.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePasswordResetRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail.trim()) {
      setError('Masukkan email yang terdaftar pada akun Anda.');
      return;
    }

    setIsSubmitting(true);
    setError('');
    setResetEmailSent(false);
    setResetNotificationNotice('');
    const notificationPermission = requestBrowserNotificationPermission();
    try {
      await sendPasswordResetEmail(resetEmail);
      setResetEmailSent(true);
      try {
        if (await notificationPermission) {
          await showBrowserNotification(
            'Tautan pemulihan dikirim',
            'Periksa kotak masuk dan folder spam email Anda.'
          );
        } else {
          setResetNotificationNotice(
            'Email tetap dikirim. Notifikasi Chrome tidak tersedia atau izin situs belum diaktifkan.'
          );
        }
      } catch (notificationError) {
        setResetNotificationNotice(
          `Email tetap dikirim, tetapi notifikasi Chrome gagal ditampilkan: ${
            notificationError instanceof Error
              ? notificationError.message
              : 'kesalahan tidak diketahui.'
          }`
        );
      }
    } catch (resetError) {
      setError(
        resetError instanceof Error
          ? resetError.message
          : 'Gagal mengirim email pemulihan kata sandi.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePasswordRecoverySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      setError('Kata sandi harus terdiri dari minimal 6 karakter.');
      return;
    }
    if (newPassword !== passwordConfirmation) {
      setError('Kata sandi dan konfirmasi kata sandi tidak sama.');
      return;
    }

    setIsSubmitting(true);
    setError('');
    try {
      await updatePasswordFromRecovery(newPassword);
      await onPasswordResetComplete();
      setNewPassword('');
      setPasswordConfirmation('');
      setPasswordResetSuccess(true);
      setView('login');
    } catch (resetError) {
      setError(
        resetError instanceof Error
          ? resetError.message
          : 'Gagal mengubah kata sandi.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !regName.trim() ||
      !regContact.trim() ||
      !regPassword.trim() ||
      !regPasswordConfirmation.trim()
    ) {
      setError('Lengkapi nama, kontak, kata sandi, dan konfirmasi kata sandi.');
      return;
    }
    if (regPassword.length < 6) {
      setError('Kata sandi harus terdiri dari minimal 6 karakter.');
      return;
    }
    if (regPassword !== regPasswordConfirmation) {
      setError('Kata sandi dan konfirmasi kata sandi tidak sama.');
      return;
    }
    setError('');
    setIsSubmitting(true);
    try {
      const result = await registerBuyerWithSupabase({
        name: regName,
        contact: regContact,
        password: regPassword,
        buyerCategory: 'Pembeli',
        city: regCity,
        address: regAddress.trim() || `Kecamatan Kota, ${regCity}`,
      });
      setCreatedAccount(result.account);
      setRequiresConfirmation(result.requiresConfirmation);
      setView('success');
    } catch (registrationError) {
      setError(registrationError instanceof Error ? registrationError.message : 'Gagal mendaftar.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReturnToLoginWithNewAccount = () => {
    if (createdAccount) {
      setRole('buyer');
      setContact(createdAccount.contact);
      setPassword(regPassword);
    }
    setError('');
    setView('login');
  };

  if (isPasswordRecovery || view === 'recovery') {
    return (
      <div className="flex-1 flex flex-col bg-[#F4F9F4]">
        <div className="bg-pakujang-header pt-6 pb-6 px-5 rounded-b-[28px] text-white">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold leading-tight">Buat Kata Sandi Baru</h1>
              <p className="text-[11px] text-lime-100 mt-0.5">
                Gunakan kata sandi baru untuk akun Anda
              </p>
            </div>
          </div>
        </div>
        <div className="px-5 py-6 flex-1">
          <form
            onSubmit={handlePasswordRecoverySubmit}
            className="bg-white rounded-[24px] p-5 card-shadow space-y-4"
          >
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-xs font-semibold px-3.5 py-2.5 rounded-xl">
                {error}
              </div>
            )}
            <div>
              <label className="text-xs font-bold text-slate-700 mb-1.5 block">
                Kata Sandi Baru
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
                minLength={6}
                required
                placeholder="Minimal 6 karakter"
                className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-[#F9FCF9] text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 mb-1.5 block">
                Ulangi Kata Sandi Baru
              </label>
              <input
                type="password"
                value={passwordConfirmation}
                onChange={(e) => setPasswordConfirmation(e.target.value)}
                autoComplete="new-password"
                minLength={6}
                required
                placeholder="Masukkan ulang kata sandi"
                className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-[#F9FCF9] text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 rounded-2xl bg-pakujang-btn text-white font-bold text-sm shadow-lg disabled:opacity-60"
            >
              {isSubmitting ? 'Menyimpan...' : 'Simpan Kata Sandi Baru'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (view === 'forgot') {
    return (
      <div className="flex-1 flex flex-col bg-[#F4F9F4]">
        <div className="bg-pakujang-header pt-6 pb-6 px-5 rounded-b-[28px] text-white">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setError('');
                setView('login');
              }}
              className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center hover:bg-white/25"
              aria-label="Kembali ke Login"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-lg font-extrabold leading-tight">Lupa Kata Sandi?</h1>
              <p className="text-[11px] text-lime-100 mt-0.5">
                Kami kirim tautan pemulihan ke email Anda
              </p>
            </div>
          </div>
        </div>
        <div className="px-5 py-6 flex-1">
          <form
            onSubmit={handlePasswordResetRequest}
            className="bg-white rounded-[24px] p-5 card-shadow space-y-4"
          >
            {resetEmailSent && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold px-3.5 py-3 rounded-xl">
                Jika email terdaftar, tautan untuk mengubah kata sandi sudah dikirim. Periksa
                kotak masuk dan folder spam.
              </div>
            )}
            {resetNotificationNotice && (
              <div className="bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold px-3.5 py-3 rounded-xl">
                {resetNotificationNotice}
              </div>
            )}
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-xs font-semibold px-3.5 py-2.5 rounded-xl">
                {error}
              </div>
            )}
            <div>
              <label className="text-xs font-bold text-slate-700 mb-1.5 block">
                Email Terdaftar
              </label>
              <input
                type="email"
                value={resetEmail}
                onChange={(e) => {
                  setResetEmail(e.target.value);
                  setResetEmailSent(false);
                }}
                autoComplete="email"
                required
                placeholder="nama@email.com"
                className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-[#F9FCF9] text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 rounded-2xl bg-pakujang-btn text-white font-bold text-sm shadow-lg disabled:opacity-60"
            >
              {isSubmitting ? 'Mengirim...' : 'Kirim Tautan Pemulihan'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (view === 'success' && createdAccount) {
    return (
      <div className="flex-1 flex flex-col bg-[#F4F9F4]">
        {/* Clean Sub-Page Green Header with Top Safe-Area Padding */}
        <div className="bg-pakujang-header pt-6 pb-6 px-5 rounded-b-[28px] text-white shrink-0">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleReturnToLoginWithNewAccount}
              className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center hover:bg-white/25 shrink-0"
              aria-label="Kembali ke Login"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-lg font-extrabold leading-tight">Pendaftaran Akun</h1>
          </div>
        </div>

        {/* Clean gap & centered white card in remaining screen space */}
        <div className="px-5 py-6 flex-1 flex items-center justify-center">
          <div className="w-full bg-white rounded-[24px] p-6 card-shadow text-center space-y-5">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto shadow-xs">
              <CheckCircle2 className="w-9 h-9" />
            </div>

            <div className="space-y-1.5">
              <h2 className="text-xl font-extrabold text-[#1E293B]">
                Akun Berhasil Dibuat
              </h2>
              <p className="text-xs text-slate-500 leading-relaxed px-1">
                Selamat datang, <span className="font-bold text-emerald-800">{createdAccount.name}</span>.
                {requiresConfirmation
                  ? ' Periksa email atau SMS untuk mengonfirmasi akun sebelum masuk.'
                  : ' Akun Anda sudah siap. Silakan masuk menggunakan akun baru.'}
              </p>
            </div>

            <div className="bg-[#F4F9F4] rounded-2xl p-4 text-left text-xs space-y-2.5 border border-emerald-100">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Kontak</span>
                <span className="font-semibold text-slate-800 text-right">{createdAccount.contact}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Kota Tujuan</span>
                <span className="font-semibold text-slate-800 text-right">{createdAccount.city}</span>
              </div>
            </div>

            <div className="pt-1">
              <button
                type="button"
                onClick={handleReturnToLoginWithNewAccount}
                className="w-full py-3.5 rounded-2xl bg-pakujang-btn text-white font-bold text-sm shadow-lg active:scale-[0.99] transition"
              >
                Kembali ke Halaman Login
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (view === 'register') {
    return (
      <div className="flex-1 flex flex-col bg-[#F4F9F4]">
        <div className="bg-pakujang-header pt-4 pb-6 px-5 rounded-b-[28px] text-white shrink-0">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setError('');
                setView('login');
              }}
              className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center hover:bg-white/25 shrink-0"
              aria-label="Kembali"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-lg font-extrabold leading-tight">Daftar Akun Pembeli</h1>
              <p className="text-[11px] text-lime-100 mt-0.5">
                Pesan alat tangkap ikan langsung dari F★TIH TANGGOK
              </p>
            </div>
          </div>
        </div>

        <div className="px-5 mt-4 pb-7">
          <form
            onSubmit={handleRegisterSubmit}
            className="bg-white rounded-[24px] p-5 card-shadow space-y-4"
          >
            <div className="space-y-4">
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-xs font-semibold px-3.5 py-2.5 rounded-xl">
                  {error}
                </div>
              )}

              <div>
                <label className="text-xs font-bold text-slate-700 mb-1.5 block">Nama Lengkap</label>
                <div className="relative">
                  <User className="w-4 h-4 text-emerald-700 absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    placeholder="Contoh: Hendra Wijaya"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 mb-1.5 block">Email / No. HP</label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-emerald-700 absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    placeholder="Contoh: budi@gmail.com"
                    value={regContact}
                    onChange={(e) => setRegContact(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <p className="text-[10px] text-slate-500 mt-1">
                  Disarankan memakai Email aktif (No. HP butuh provider SMS aktif di Supabase).
                </p>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 mb-1.5 block">Kota Utama</label>
                <div className="relative">
                  <select
                    value={regCity}
                    onChange={(e) => setRegCity(e.target.value as DestinationCity)}
                    className="w-full appearance-none pl-3.5 pr-10 py-3 rounded-xl border border-slate-200 text-sm font-semibold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  >
                    {DESTINATION_CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-emerald-700 absolute right-3.5 top-3.5 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 mb-1.5 block">Alamat Lengkap</label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-emerald-700 absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    placeholder="Nama jalan, desa/kelurahan"
                    value={regAddress}
                    onChange={(e) => setRegAddress(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 mb-1.5 block">Kata Sandi</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-emerald-700 absolute left-3.5 top-3.5" />
                  <input
                    type="password"
                    placeholder="Minimal 6 karakter"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    autoComplete="new-password"
                    className="w-full pl-10 pr-3.5 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 mb-1.5 block">
                  Konfirmasi Kata Sandi
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-emerald-700 absolute left-3.5 top-3.5" />
                  <input
                    type="password"
                    placeholder="Masukkan ulang kata sandi"
                    value={regPasswordConfirmation}
                    onChange={(e) => setRegPasswordConfirmation(e.target.value)}
                    autoComplete="new-password"
                    className="w-full pl-10 pr-3.5 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 rounded-2xl bg-pakujang-btn text-white font-bold text-sm shadow-lg flex items-center justify-center gap-2 active:scale-[0.99] transition"
              >
                <UserPlus className="w-4 h-4" />
                {isSubmitting ? 'Mendaftarkan...' : 'Daftar Sekarang'}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="login-screen-enter flex-1 flex flex-col bg-[#F4F9F4]">
      {/* Curved Green Hero */}
      <div className="login-hero-enter bg-pakujang-header pt-7 pb-8 px-5 rounded-b-[36px] text-white relative overflow-hidden">
        <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-lime-400/15 blur-xl" />
        <div className="absolute -left-10 bottom-0 w-32 h-32 rounded-full bg-emerald-950/20 blur-lg" />

        <div className="relative z-10 flex items-center gap-4">
          <BrandLogo />
          <div
            aria-hidden="true"
            className="w-px self-stretch my-1 bg-gradient-to-b from-white/10 via-white/35 to-white/10 shrink-0"
          />
          <h1 className="min-w-0 flex-1 text-left text-[19px] sm:text-[21px] font-extrabold leading-[1.2] tracking-tight">
            <span className="block text-white/95">Usaha kecil,</span>
            <span className="block text-lime-200 mt-0.5">Langkah besar.</span>
          </h1>
        </div>

        <div className="relative z-10 mt-5 rounded-2xl bg-white/10 border border-white/15 px-3.5 py-2 text-center">
          <p className="text-[11px] text-lime-50/95 font-medium leading-snug">
            Pusat Tangguk, Kerontong, Keranjang Ikan &amp; Jaring Berkualitas
          </p>
        </div>
      </div>

      {/* White Login Card */}
      <div className="px-5 mt-5 pb-8 flex-1 flex flex-col">
        <div className="login-card-enter bg-white rounded-[26px] p-5 card-shadow space-y-4">
          <div>
            <h2 className="text-lg font-extrabold text-[#1E293B]">Selamat datang kembali</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Pilih peran akses Anda untuk melanjutkan
            </p>
          </div>

          {passwordResetSuccess && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold px-3.5 py-2.5 rounded-xl">
              Kata sandi berhasil diubah. Silakan masuk dengan kata sandi baru.
            </div>
          )}

          {passwordRecoveryError && (
            <div className="bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold px-3.5 py-3 rounded-xl space-y-2">
              <p>{passwordRecoveryError}</p>
              <button
                type="button"
                onClick={openPasswordReset}
                className="font-extrabold underline underline-offset-2"
              >
                Minta tautan baru
              </button>
            </div>
          )}

          {backendMessage && (
            <div className="bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold px-3.5 py-2.5 rounded-xl space-y-2">
              <p>{backendMessage}</p>
              {isBackendOffline && onRetryBackend && (
                <button
                  type="button"
                  onClick={onRetryBackend}
                  className="px-3 py-1.5 rounded-lg bg-amber-900 text-white text-[11px] font-bold"
                >
                  Coba Hubungkan Ulang
                </button>
              )}
            </div>
          )}

          {/* Strict Role Selector */}
          <div className="grid grid-cols-2 gap-2 p-1.5 bg-[#F4F9F4] rounded-2xl border border-emerald-100">
            <button
              type="button"
              onClick={() => handleRoleSwitch('buyer')}
              className={`py-2.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                role === 'buyer'
                  ? 'bg-pakujang-btn text-white shadow-md'
                  : 'text-slate-600 hover:text-emerald-800'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
              <span>Masuk sebagai Pembeli</span>
            </button>
            <button
              type="button"
              onClick={() => handleRoleSwitch('owner')}
              className={`py-2.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                role === 'owner'
                  ? 'bg-pakujang-btn text-white shadow-md'
                  : 'text-slate-600 hover:text-emerald-800'
              }`}
            >
              <Store className="w-3.5 h-3.5 shrink-0" />
              <span>Masuk sebagai Penjual</span>
            </button>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-xs font-semibold px-3.5 py-2.5 rounded-xl">
              {error}
            </div>
          )}

          <form onSubmit={handleLoginSubmit} className="space-y-3.5">
            <div>
              <label className="text-xs font-bold text-slate-700 mb-1.5 block">
                Email / No. HP
              </label>
              <input
                type="text"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="Masukkan email atau no. HP"
                className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-[#F9FCF9] text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 mb-1.5 block">
                Kata Sandi
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  className="w-full pl-4 pr-11 py-3 rounded-2xl border border-slate-200 bg-[#F9FCF9] text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3.5 top-3 text-slate-400 hover:text-emerald-700"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div className="bg-emerald-50/80 border border-emerald-100 rounded-xl px-3 py-2 text-[11px] text-emerald-800">
              {role === 'buyer' ? (
                <span>
                  Mode <strong>Pembeli</strong>: Akses katalog belanja, keranjang, lacak pengiriman & retur.
                </span>
              ) : (
                <span>
                  Mode <strong>Penjual</strong>: Kelola produk, antrean pesanan, pengantar & persetujuan retur.
                </span>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 rounded-2xl bg-pakujang-btn text-white font-bold text-sm shadow-lg active:scale-[0.99] transition"
            >
              {isSubmitting ? 'Memeriksa akun...' : 'Masuk'}
            </button>
          </form>

          <div className="text-right -mt-2">
            <button
              type="button"
              onClick={openPasswordReset}
              className="text-xs font-bold text-emerald-700 hover:underline"
            >
              Lupa kata sandi?
            </button>
          </div>

          {role === 'buyer' && (
            <div className="text-center pt-1">
              <span className="text-xs text-slate-500">Belum punya akun? </span>
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setView('register');
                }}
                className="text-xs font-extrabold text-emerald-700 hover:underline"
              >
                Daftar
              </button>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
