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
import { makeBuyerId } from '../utils/storage';

interface LoginScreenProps {
  onLogin: (account: UserAccount) => void;
  registeredBuyers: Array<{ account: UserAccount; password: string }>;
  onRegisterBuyer: (account: UserAccount, password: string) => void;
  onResetData?: () => void;
}

type AuthView = 'login' | 'register' | 'success';

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onLogin,
  registeredBuyers,
  onRegisterBuyer,
  onResetData,
}) => {
  const [view, setView] = useState<AuthView>('login');
  const [role, setRole] = useState<UserRole>('buyer');
  const [contact, setContact] = useState('budi.nelayan@gmail.com');
  const [password, setPassword] = useState('123456');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  // Registration fields
  const [regName, setRegName] = useState('');
  const [regContact, setRegContact] = useState('');
  const [regCategory, setRegCategory] = useState('Nelayan / Pembudidaya');
  const [regCity, setRegCity] = useState<DestinationCity>('Pekanbaru');
  const [regAddress, setRegAddress] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [createdAccount, setCreatedAccount] = useState<UserAccount | null>(null);

  const handleRoleSwitch = (nextRole: UserRole) => {
    setRole(nextRole);
    setError('');
    if (nextRole === 'buyer') {
      setContact('budi.nelayan@gmail.com');
      setPassword('123456');
    } else {
      setContact('pakujang.penjual@gmail.com');
      setPassword('admin123');
    }
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contact.trim() || !password.trim()) {
      setError('Mohon isi Email/No. HP dan Kata Sandi.');
      return;
    }
    if (role === 'buyer') {
      const normalizedContact = contact.trim().toLowerCase();
      const matched = registeredBuyers.find(
        (entry) => entry.account.contact.toLowerCase() === normalizedContact
      );
      if (matched) {
        onLogin(matched.account);
        return;
      }
      const buyerId = makeBuyerId(contact.trim());
      if (buyerId === 'buyer-budi') {
        onLogin({
          id: 'buyer-budi',
          name: 'Budi Santoso',
          contact: contact.trim(),
          role: 'buyer',
          buyerCategory: 'Nelayan & Pengepul',
          city: 'Pekanbaru',
          address: 'Jl. HR. Soebrantas Km 12, Panam',
        });
        return;
      }
      const derivedName = contact.includes('@')
        ? contact.split('@')[0].replace(/[._-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
        : `Pembeli (${contact.trim()})`;
      onLogin({
        id: buyerId,
        name: derivedName,
        contact: contact.trim(),
        role: 'buyer',
        buyerCategory: 'Pembeli Terdaftar',
        city: 'Pekanbaru',
        address: 'Alamat belum diatur',
      });
    } else {
      onLogin({
        id: 'owner-pakujang',
        name: 'Pak Ujang',
        contact: contact.trim(),
        role: 'owner',
      });
    }
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regName.trim() || !regContact.trim() || !regPassword.trim()) {
      setError('Lengkapi nama, kontak, dan kata sandi terlebih dahulu.');
      return;
    }
    const acc: UserAccount = {
      id: makeBuyerId(regContact.trim()),
      name: regName.trim(),
      contact: regContact.trim(),
      role: 'buyer',
      buyerCategory: regCategory,
      city: regCity,
      address: regAddress.trim() || `Kecamatan Kota, ${regCity}`,
    };
    setCreatedAccount(acc);
    onRegisterBuyer(acc, regPassword);
    setError('');
    setView('success');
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
                Silakan masuk melalui halaman Login menggunakan akun baru Anda.
              </p>
            </div>

            <div className="bg-[#F4F9F4] rounded-2xl p-4 text-left text-xs space-y-2.5 border border-emerald-100">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Kategori</span>
                <span className="font-bold text-emerald-900 text-right">{createdAccount.buyerCategory}</span>
              </div>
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
        <div className="bg-pakujang-header pt-4 pb-6 px-5 rounded-b-[28px] text-white">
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
                Pesan alat tangkap ikan langsung dari Pak Ujang
              </p>
            </div>
          </div>
        </div>

        <div className="px-5 mt-4 pb-7 flex-1 flex flex-col">
          <form
            onSubmit={handleRegisterSubmit}
            className="bg-white rounded-[24px] p-5 card-shadow flex-1 flex flex-col justify-between"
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
                <label className="text-xs font-bold text-slate-700 mb-1.5 block">No. HP / Email</label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-emerald-700 absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    placeholder="0812-xxxx-xxxx atau email"
                    value={regContact}
                    onChange={(e) => setRegContact(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              {/* Full-width Kategori Pembeli dropdown — prevents text clipping & chevron overlap */}
              <div>
                <label className="text-xs font-bold text-slate-700 mb-1.5 block">Kategori Pembeli</label>
                <div className="relative">
                  <select
                    value={regCategory}
                    onChange={(e) => setRegCategory(e.target.value)}
                    className="w-full appearance-none pl-3.5 pr-10 py-3 rounded-xl border border-slate-200 text-sm font-semibold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  >
                    <option>Nelayan / Pembudidaya</option>
                    <option>Toko / Pengepul</option>
                    <option>Hobi Aquarium</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-emerald-700 absolute right-3.5 top-3.5 pointer-events-none" />
                </div>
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
                    className="w-full pl-10 pr-3.5 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>
            </div>

            <div className="pt-6">
              <button
                type="submit"
                className="w-full py-3.5 rounded-2xl bg-pakujang-btn text-white font-bold text-sm shadow-lg flex items-center justify-center gap-2 active:scale-[0.99] transition"
              >
                <UserPlus className="w-4 h-4" />
                Daftar Sekarang
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-[#F4F9F4]">
      {/* Curved Green Hero */}
      <div className="bg-pakujang-header pt-8 pb-16 px-6 rounded-b-[42px] text-white relative overflow-hidden">
        <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-lime-400/15 blur-xl" />
        <div className="absolute -left-10 bottom-0 w-32 h-32 rounded-full bg-emerald-950/20 blur-lg" />

        <BrandLogo />

        <div className="mt-6">
          <h1 className="text-[26px] font-extrabold leading-tight tracking-tight">
            Usaha kecil,
            <br />
            Langkah besar.
          </h1>
          <p className="text-xs text-lime-100/90 mt-2 font-medium">
            Pusat Tangguk, Kerontong, Keranjang Ikan & Jaring Berkualitas
          </p>
        </div>
      </div>

      {/* White Login Card */}
      <div className="px-5 mt-5 pb-8 flex-1 flex flex-col">
        <div className="bg-white rounded-[26px] p-5 card-shadow space-y-4">
          <div>
            <h2 className="text-lg font-extrabold text-[#1E293B]">Selamat datang kembali</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Pilih peran akses Anda untuk melanjutkan
            </p>
          </div>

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
              className="w-full py-3.5 rounded-2xl bg-pakujang-btn text-white font-bold text-sm shadow-lg active:scale-[0.99] transition"
            >
              Masuk
            </button>
          </form>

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

          {onResetData && (
            <div className="text-center pt-1 border-t border-slate-100">
              <button
                type="button"
                onClick={onResetData}
                className="text-[11px] font-medium text-slate-400 hover:text-slate-600 transition"
              >
                Reset Data Awal
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
