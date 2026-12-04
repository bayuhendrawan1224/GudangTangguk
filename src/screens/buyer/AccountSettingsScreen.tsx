import React, { useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Check,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  Lock,
  MapPin,
  Plus,
  Shield,
  Trash2,
  User,
} from 'lucide-react';
import {
  BuyerNotificationPrefs,
  BuyerSecurityPrefs,
  DestinationCity,
  SavedAddress,
  UserAccount,
} from '../../types';
import { DESTINATION_CITIES } from '../../data/initialData';

export type AccountSettingsSubPage =
  | 'menu'
  | 'address'
  | 'notifications'
  | 'security'
  | 'profile';

interface AccountSettingsScreenProps {
  user: UserAccount;
  addresses: SavedAddress[];
  notifPrefs: BuyerNotificationPrefs;
  securityPrefs: BuyerSecurityPrefs;
  initialPage?: AccountSettingsSubPage;
  onBack: () => void;
  onUpdateProfile: (updates: Partial<UserAccount>) => void;
  onSelectPrimaryAddress: (addressId: string) => void;
  onAddAddress: (address: Omit<SavedAddress, 'id'>) => void;
  onDeleteAddress: (addressId: string) => void;
  onUpdateNotifPrefs: (prefs: BuyerNotificationPrefs) => void;
  onUpdateSecurityPrefs: (prefs: BuyerSecurityPrefs, passwordChanged?: boolean) => void;
  onChangePassword: (currentPassword: string, newPassword: string) => Promise<void>;
}

export const AccountSettingsScreen: React.FC<AccountSettingsScreenProps> = ({
  user,
  addresses,
  notifPrefs,
  securityPrefs,
  initialPage = 'menu',
  onBack,
  onUpdateProfile,
  onSelectPrimaryAddress,
  onAddAddress,
  onDeleteAddress,
  onUpdateNotifPrefs,
  onUpdateSecurityPrefs,
  onChangePassword,
}) => {
  const [subPage, setSubPage] = useState<AccountSettingsSubPage>(initialPage);

  // Sub-page 1: Add address form state
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [addrLabel, setAddrLabel] = useState('Rumah / Dermaga');
  const [addrRecipient, setAddrRecipient] = useState(user.name);
  const [addrPhone, setAddrPhone] = useState(
    user.contact.includes('@') ? '0812-7654-3210' : user.contact
  );
  const [addrCity, setAddrCity] = useState<DestinationCity>(user.city || 'Pekanbaru');
  const [addrFull, setAddrFull] = useState('');
  const [addrLandmark, setAddrLandmark] = useState('');

  // Sub-page 3: Change password state
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [pwdError, setPwdError] = useState('');
  const [pwdSuccess, setPwdSuccess] = useState('');
  const [isUpdatingPwd, setIsUpdatingPwd] = useState(false);

  // Sub-page 4: Profile edit state
  const [editName, setEditName] = useState(user.name);
  const [editCategory, setEditCategory] = useState(
    user.buyerCategory || 'Nelayan / Pembudidaya'
  );
  const [editCity, setEditCity] = useState<DestinationCity>(user.city || 'Pekanbaru');

  const handleSaveAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrRecipient.trim() || !addrFull.trim()) return;
    onAddAddress({
      label: addrLabel.trim() || 'Alamat Baru',
      recipientName: addrRecipient.trim(),
      phone: addrPhone.trim() || '0812-7654-3210',
      city: addrCity,
      address: addrFull.trim(),
      landmark: addrLandmark.trim() || '-',
      isPrimary: true,
    });
    setAddrFull('');
    setAddrLandmark('');
    setShowAddAddress(false);
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdError('');
    setPwdSuccess('');
    if (!currentPwd.trim() || !newPwd.trim() || !confirmPwd.trim()) {
      setPwdError('Lengkapi seluruh kolom kata sandi.');
      return;
    }
    if (newPwd.length < 6) {
      setPwdError('Kata sandi baru minimal 6 karakter.');
      return;
    }
    if (newPwd !== confirmPwd) {
      setPwdError('Konfirmasi kata sandi baru tidak cocok.');
      return;
    }
    setIsUpdatingPwd(true);
    try {
      await onChangePassword(currentPwd, newPwd);
      onUpdateSecurityPrefs(
        {
          ...securityPrefs,
          lastPasswordChange: 'Baru saja diperbarui',
        },
        true
      );
      setCurrentPwd('');
      setNewPwd('');
      setConfirmPwd('');
      setPwdSuccess('Kata sandi berhasil diperbarui.');
    } catch (err) {
      setPwdError(err instanceof Error ? err.message : 'Gagal memperbarui kata sandi.');
    } finally {
      setIsUpdatingPwd(false);
    }
  };

  const handleProfileSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) return;
    onUpdateProfile({
      name: editName.trim(),
      buyerCategory: editCategory,
      city: editCity,
    });
    setSubPage('menu');
  };

  // SUB-PAGE 1: ALAMAT DAN PENGIRIMAN
  if (subPage === 'address') {
    return (
      <div className="flex-1 flex flex-col bg-[#F4F9F4] pb-8">
        <div className="bg-pakujang-header px-5 pt-4 pb-6 rounded-b-[28px] text-white flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSubPage('menu')}
            className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center hover:bg-white/25 shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-lg font-extrabold leading-tight">Alamat dan Pengiriman</h1>
            <p className="text-xs text-lime-100 mt-0.5">Pilih atau tambah alamat utama Anda</p>
          </div>
        </div>

        <div className="px-5 mt-4 space-y-3">
          {addresses.map((addr) => (
            <div
              key={addr.id}
              className={`bg-white rounded-[20px] p-4 card-shadow border transition space-y-2 ${
                addr.isPrimary ? 'border-emerald-600' : 'border-emerald-50'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold text-[#1E293B]">{addr.label}</span>
                    {addr.isPrimary && (
                      <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                        Alamat Utama
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-bold text-emerald-800 mt-1">
                    {addr.recipientName} • {addr.phone}
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                    {addr.address}, <strong>{addr.city}</strong>
                  </p>
                  {addr.landmark && addr.landmark !== '-' && (
                    <p className="text-[11px] text-slate-500 mt-0.5">Patokan: {addr.landmark}</p>
                  )}
                </div>
                {!addr.isPrimary && (
                  <button
                    type="button"
                    onClick={() => onDeleteAddress(addr.id)}
                    className="p-1.5 text-slate-400 hover:text-red-500"
                    aria-label="Hapus alamat"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              {!addr.isPrimary && (
                <button
                  type="button"
                  onClick={() => onSelectPrimaryAddress(addr.id)}
                  className="w-full py-2 rounded-xl border border-emerald-200 text-emerald-800 text-xs font-bold hover:bg-emerald-50 transition"
                >
                  Jadikan Alamat Utama
                </button>
              )}
            </div>
          ))}

          {showAddAddress ? (
            <form
              onSubmit={handleSaveAddress}
              className="bg-white rounded-[22px] p-4 card-shadow space-y-3 border border-emerald-200"
            >
              <h2 className="text-xs font-extrabold text-emerald-900 uppercase tracking-wide">
                Tambah Alamat Pengiriman Baru
              </h2>
              <input
                type="text"
                placeholder="Label (misal: Rumah, Kolam, Toko)"
                value={addrLabel}
                onChange={(e) => setAddrLabel(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Nama Penerima"
                  value={addrRecipient}
                  onChange={(e) => setAddrRecipient(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold"
                />
                <input
                  type="text"
                  placeholder="No. HP"
                  value={addrPhone}
                  onChange={(e) => setAddrPhone(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold"
                />
              </div>
              <div className="relative">
                <select
                  value={addrCity}
                  onChange={(e) => setAddrCity(e.target.value as DestinationCity)}
                  className="w-full appearance-none pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold"
                >
                  {DESTINATION_CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-emerald-700 absolute right-3 top-3 pointer-events-none" />
              </div>
              <textarea
                rows={2}
                required
                placeholder="Alamat lengkap (Jalan, RT/RW, Desa/Kelurahan)"
                value={addrFull}
                onChange={(e) => setAddrFull(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs"
              />
              <input
                type="text"
                placeholder="Patokan lokasi (opsional)"
                value={addrLandmark}
                onChange={(e) => setAddrLandmark(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs"
              />
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAddAddress(false)}
                  className="py-2.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="py-2.5 rounded-xl bg-pakujang-btn text-white text-xs font-bold"
                >
                  Simpan Alamat
                </button>
              </div>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setShowAddAddress(true)}
              className="w-full py-3.5 rounded-2xl bg-pakujang-btn text-white text-xs font-bold shadow-md flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Tambah Alamat Baru
            </button>
          )}
        </div>
      </div>
    );
  }

  // SUB-PAGE 2: OPSI NOTIFIKASI
  if (subPage === 'notifications') {
    const togglePref = (key: keyof BuyerNotificationPrefs) => {
      onUpdateNotifPrefs({ ...notifPrefs, [key]: !notifPrefs[key] });
    };

    return (
      <div className="flex-1 flex flex-col bg-[#F4F9F4] pb-8">
        <div className="bg-pakujang-header px-5 pt-4 pb-6 rounded-b-[28px] text-white flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSubPage('menu')}
            className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center hover:bg-white/25 shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-lg font-extrabold leading-tight">Opsi Notifikasi</h1>
            <p className="text-xs text-lime-100 mt-0.5">Atur pemberitahuan pesanan & promo</p>
          </div>
        </div>

        <div className="px-5 mt-4 space-y-3.5">
          <div className="bg-white rounded-[22px] p-4 card-shadow space-y-3.5">
            <h2 className="text-xs font-extrabold text-emerald-900 uppercase tracking-wide">
              Notifikasi Pesanan
            </h2>
            <ToggleRow
              title="Status Pesanan & Pengiriman"
              desc="Info saat pesanan diproses, dikemas, dikirim, hingga sampai."
              checked={notifPrefs.orderStatus}
              onToggle={() => togglePref('orderStatus')}
            />
            <ToggleRow
              title="Konfirmasi Pembayaran"
              desc="Pemberitahuan verifikasi transfer BRI dan batas bayar."
              checked={notifPrefs.paymentConfirm}
              onToggle={() => togglePref('paymentConfirm')}
            />
            <ToggleRow
              title="Pembaruan Retur Barang"
              desc="Kabar persetujuan retur dan penugasan kurir penjemput."
              checked={notifPrefs.returnUpdates}
              onToggle={() => togglePref('returnUpdates')}
            />
          </div>

          <div className="bg-white rounded-[22px] p-4 card-shadow space-y-3.5">
            <h2 className="text-xs font-extrabold text-emerald-900 uppercase tracking-wide">
              Notifikasi Promo & Katalog
            </h2>
            <ToggleRow
              title="Promo & Diskon Grosir"
              desc="Penawaran khusus untuk pembelian partai dan pelanggan setia."
              checked={notifPrefs.promos}
              onToggle={() => togglePref('promos')}
            />
            <ToggleRow
              title="Stok Alat Tangkap Baru"
              desc="Info saat stok Tangguk, Kerontong K2–K5, atau Jaring tersedia."
              checked={notifPrefs.newStock}
              onToggle={() => togglePref('newStock')}
            />
          </div>
        </div>
      </div>
    );
  }

  // SUB-PAGE 3: KEAMANAN AKUN
  if (subPage === 'security') {
    return (
      <div className="flex-1 flex flex-col bg-[#F4F9F4] pb-8">
        <div className="bg-pakujang-header px-5 pt-4 pb-6 rounded-b-[28px] text-white flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSubPage('menu')}
            className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center hover:bg-white/25 shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-lg font-extrabold leading-tight">Keamanan Akun</h1>
            <p className="text-xs text-lime-100 mt-0.5">Ubah kata sandi & proteksi login</p>
          </div>
        </div>

        <div className="px-5 mt-4 space-y-3.5">
          <form
            onSubmit={handlePasswordSubmit}
            className="bg-white rounded-[22px] p-4 card-shadow space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-extrabold text-emerald-900 uppercase tracking-wide flex items-center gap-1.5">
                <Lock className="w-4 h-4" />
                Ubah Kata Sandi
              </h2>
              <span className="text-[10px] text-slate-500">
                {securityPrefs.lastPasswordChange}
              </span>
            </div>

            {pwdError && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-xs font-semibold px-3 py-2 rounded-xl">
                {pwdError}
              </div>
            )}
            {pwdSuccess && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold px-3 py-2 rounded-xl flex items-center gap-1.5">
                <Check className="w-4 h-4 shrink-0" />
                <span>{pwdSuccess}</span>
              </div>
            )}

            <div>
              <label className="text-[11px] font-bold text-slate-600 block mb-1">
                Kata Sandi Saat Ini
              </label>
              <div className="relative">
                <input
                  type={showPwd ? 'text' : 'password'}
                  value={currentPwd}
                  onChange={(e) => setCurrentPwd(e.target.value)}
                  placeholder="Masukkan kata sandi saat ini"
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  className="absolute right-3 top-2.5 text-slate-400"
                >
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-600 block mb-1">
                Kata Sandi Baru
              </label>
              <input
                type={showPwd ? 'text' : 'password'}
                value={newPwd}
                onChange={(e) => setNewPwd(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-600 block mb-1">
                Konfirmasi Kata Sandi Baru
              </label>
              <input
                type={showPwd ? 'text' : 'password'}
                value={confirmPwd}
                onChange={(e) => setConfirmPwd(e.target.value)}
                placeholder="Ulangi kata sandi baru"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold"
              />
            </div>

            <button
              type="submit"
              disabled={isUpdatingPwd}
              className="w-full py-3 rounded-2xl bg-pakujang-btn text-white text-xs font-bold shadow-md disabled:opacity-60"
            >
              {isUpdatingPwd ? 'Menyimpan...' : 'Simpan Kata Sandi Baru'}
            </button>
          </form>

          <div className="bg-white rounded-[22px] p-4 card-shadow space-y-3.5">
            <h2 className="text-xs font-extrabold text-emerald-900 uppercase tracking-wide flex items-center gap-1.5">
              <Shield className="w-4 h-4" />
              Proteksi Tambahan
            </h2>
            <ToggleRow
              title="Verifikasi Login 2 Langkah"
              desc="Minta kode konfirmasi saat masuk dari perangkat baru."
              checked={securityPrefs.twoFactor}
              onToggle={() =>
                onUpdateSecurityPrefs({
                  ...securityPrefs,
                  twoFactor: !securityPrefs.twoFactor,
                })
              }
            />
            <ToggleRow
              title="Notifikasi Login Baru"
              desc="Kirim peringatan apabila akun diakses di perangkat lain."
              checked={securityPrefs.loginAlerts}
              onToggle={() =>
                onUpdateSecurityPrefs({
                  ...securityPrefs,
                  loginAlerts: !securityPrefs.loginAlerts,
                })
              }
            />
          </div>
        </div>
      </div>
    );
  }

  // SUB-PAGE 4: PROFIL (VIEW & EDIT PERSONAL DETAILS)
  if (subPage === 'profile') {
    return (
      <div className="flex-1 flex flex-col bg-[#F4F9F4] pb-8">
        <div className="bg-pakujang-header px-5 pt-4 pb-6 rounded-b-[28px] text-white flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSubPage('menu')}
            className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center hover:bg-white/25 shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-lg font-extrabold leading-tight">Profil</h1>
            <p className="text-xs text-lime-100 mt-0.5">Ubah informasi pribadi pembeli</p>
          </div>
        </div>

        <div className="px-5 mt-4">
          <form
            onSubmit={handleProfileSave}
            className="bg-white rounded-[22px] p-5 card-shadow space-y-4"
          >
            <div>
              <label className="text-xs font-bold text-slate-700 mb-1.5 block">
                Nama Lengkap
              </label>
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full px-3.5 py-3 rounded-xl border border-slate-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 mb-1.5 block">
                No. HP / Email Login
              </label>
              <input
                type="text"
                readOnly
                value={user.contact}
                className="w-full px-3.5 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 text-sm font-semibold"
              />
              <p className="text-[10px] text-slate-400 mt-1">
                Kredensial login akun tidak dapat diubah dari halaman profil.
              </p>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 mb-1.5 block">
                Kategori Pembeli
              </label>
              <div className="relative">
                <select
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value)}
                  className="w-full appearance-none pl-3.5 pr-10 py-3 rounded-xl border border-slate-200 bg-white text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-600"
                >
                  <option>Nelayan / Pembudidaya</option>
                  <option>Nelayan & Pengepul</option>
                  <option>Toko / Pengepul</option>
                  <option>Hobi Aquarium</option>
                </select>
                <ChevronDown className="w-4 h-4 text-emerald-700 absolute right-3.5 top-3.5 pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 mb-1.5 block">
                Kota Utama
              </label>
              <div className="relative">
                <select
                  value={editCity}
                  onChange={(e) => setEditCity(e.target.value as DestinationCity)}
                  className="w-full appearance-none pl-3.5 pr-10 py-3 rounded-xl border border-slate-200 bg-white text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-600"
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

            <div className="pt-2">
              <button
                type="submit"
                className="w-full py-3.5 rounded-2xl bg-pakujang-btn text-white font-bold text-sm shadow-lg"
              >
                Simpan Perubahan
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // MAIN "PENGATURAN AKUN" MENU
  const menuItems: {
    id: AccountSettingsSubPage;
    title: string;
    subtitle: string;
    Icon: React.ElementType;
  }[] = [
    {
      id: 'address',
      title: 'Alamat dan Pengiriman',
      subtitle: `${addresses.length} alamat tersimpan • ${user.city || 'Pekanbaru'}`,
      Icon: MapPin,
    },
    {
      id: 'notifications',
      title: 'Opsi Notifikasi',
      subtitle: 'Notifikasi pesanan, pembayaran & promo',
      Icon: Bell,
    },
    {
      id: 'security',
      title: 'Keamanan Akun',
      subtitle: 'Kata sandi & verifikasi keamanan',
      Icon: Shield,
    },
    {
      id: 'profile',
      title: 'Profil',
      subtitle: 'Nama lengkap, kontak & kategori pembeli',
      Icon: User,
    },
  ];

  return (
    <div className="flex-1 flex flex-col bg-[#F4F9F4] pb-8">
      <div className="bg-pakujang-header px-5 pt-4 pb-6 rounded-b-[28px] text-white flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center hover:bg-white/25 shrink-0"
          aria-label="Kembali"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-lg font-extrabold leading-tight">Pengaturan Akun</h1>
          <p className="text-xs text-lime-100 mt-0.5">
            Kelola alamat, notifikasi, keamanan & profil
          </p>
        </div>
      </div>

      <div className="px-5 mt-4 space-y-2.5">
        {menuItems.map(({ id, title, subtitle, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubPage(id)}
            className="w-full bg-white rounded-[20px] p-4 card-shadow border border-emerald-50 hover:border-emerald-300 flex items-center gap-3.5 text-left transition active:scale-[0.99]"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
              <Icon className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-extrabold text-[#1E293B]">{title}</p>
              <p className="text-[11px] text-slate-500 truncate mt-0.5">{subtitle}</p>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          </button>
        ))}
      </div>
    </div>
  );
};

const ToggleRow = ({
  title,
  desc,
  checked,
  onToggle,
}: {
  title: string;
  desc: string;
  checked: boolean;
  onToggle: () => void;
}) => (
  <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100 first:border-0 first:pt-0">
    <div className="min-w-0">
      <p className="text-xs font-extrabold text-[#1E293B]">{title}</p>
      <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{desc}</p>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      className={`relative w-11 h-6 rounded-full transition shrink-0 ${
        checked ? 'bg-emerald-600' : 'bg-slate-300'
      }`}
    >
      <span
        className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow-xs transition-all ${
          checked ? 'left-5.5' : 'left-0.5'
        }`}
      />
    </button>
  </div>
);
