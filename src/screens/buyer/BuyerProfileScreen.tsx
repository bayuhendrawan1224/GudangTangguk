import React from 'react';
import {
  ArrowLeft,
  ChevronRight,
  LogOut,
  Mail,
  MapPin,
  Phone,
  Receipt,
  Settings,
  ShieldCheck,
  ShoppingBag,
  User,
} from 'lucide-react';
import { Order, UserAccount } from '../../types';

interface BuyerProfileScreenProps {
  user: UserAccount;
  orders: Order[];
  onLogout: () => void;
  onBack: () => void;
  onOpenSettings: () => void;
  onOpenTransactions: () => void;
}

export const BuyerProfileScreen: React.FC<BuyerProfileScreenProps> = ({
  user,
  orders,
  onLogout,
  onBack,
  onOpenSettings,
  onOpenTransactions,
}) => {
  const completedCount = orders.filter((o) => o.status === 'Sampai').length;
  const isEmailContact = user.contact.includes('@');

  return (
    <div className="flex-1 flex flex-col pb-8">
      <div className="bg-pakujang-header px-5 pt-6 pb-5 rounded-b-[28px] text-white text-center relative">
        <button
          type="button"
          onClick={onBack}
          className="absolute left-5 top-6 w-9 h-9 rounded-full bg-white/15 flex items-center justify-center hover:bg-white/25"
          aria-label="Kembali"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="w-16 h-16 rounded-full bg-white/20 border-2 border-lime-200/60 flex items-center justify-center mx-auto mb-2.5">
          <User className="w-8 h-8 text-white" />
        </div>
        <h1 className="text-lg font-extrabold">{user.name}</h1>
        <span className="inline-block mt-1 bg-white/15 px-3 py-0.5 rounded-full text-xs font-semibold text-lime-100">
          {user.buyerCategory || 'Pembeli Terdaftar'}
        </span>
      </div>

      <div className="px-5 mt-4 space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white rounded-2xl p-3.5 card-shadow text-center">
            <ShoppingBag className="w-5 h-5 text-emerald-700 mx-auto mb-1" />
            <div className="text-lg font-extrabold text-[#1E293B]">{orders.length}</div>
            <div className="text-[11px] text-slate-500 font-semibold">Total Pesanan</div>
          </div>
          <div className="bg-white rounded-2xl p-3.5 card-shadow text-center">
            <ShieldCheck className="w-5 h-5 text-emerald-700 mx-auto mb-1" />
            <div className="text-lg font-extrabold text-[#1E293B]">{completedCount}</div>
            <div className="text-[11px] text-slate-500 font-semibold">Pesanan Selesai</div>
          </div>
        </div>

        {/* Pengaturan Akun Entry */}
        <button
          type="button"
          onClick={onOpenSettings}
          className="w-full bg-white rounded-[22px] p-4 card-shadow border border-emerald-100 hover:border-emerald-300 flex items-center gap-3.5 text-left transition active:scale-[0.99]"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
            <Settings className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-extrabold text-[#1E293B]">Pengaturan Akun</div>
            <div className="text-[11px] text-slate-500 leading-snug">
              Alamat, notifikasi, keamanan &amp; profil
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-emerald-700 shrink-0" />
        </button>

        {/* Riwayat Transaksi Entry */}
        <button
          type="button"
          onClick={onOpenTransactions}
          className="w-full bg-white rounded-[22px] p-4 card-shadow border border-emerald-100 hover:border-emerald-300 flex items-center gap-3.5 text-left transition active:scale-[0.99]"
        >
          <div className="w-10 h-10 rounded-xl bg-lime-100 text-emerald-800 flex items-center justify-center shrink-0">
            <Receipt className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-extrabold text-[#1E293B]">Riwayat Transaksi</div>
            <div className="text-[11px] text-slate-500 leading-snug">
              Lihat struk digital &amp; bukti pembayaran
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-emerald-700 shrink-0" />
        </button>

        <div className="bg-white rounded-[22px] p-4 card-shadow space-y-3 text-xs">
          <h2 className="font-extrabold text-slate-800 uppercase tracking-wide">
            Informasi Akun Pembeli
          </h2>
          <div className="flex items-center gap-3 text-slate-700">
            {isEmailContact ? (
              <Mail className="w-4 h-4 text-emerald-700 shrink-0" />
            ) : (
              <Phone className="w-4 h-4 text-emerald-700 shrink-0" />
            )}
            <span>{user.contact}</span>
          </div>
          <div className="flex items-start gap-3 text-slate-700">
            <MapPin className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <span>
              {user.address || 'Jl. HR. Soebrantas Km 12'}, {user.city || 'Pekanbaru'}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="w-full py-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 font-bold text-sm flex items-center justify-center gap-2 hover:bg-red-100 transition"
        >
          <LogOut className="w-4 h-4" />
          Keluar (Logout)
        </button>
      </div>
    </div>
  );
};
