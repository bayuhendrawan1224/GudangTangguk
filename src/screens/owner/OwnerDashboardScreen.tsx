import React from 'react';
import {
  Bell,
  BarChart3,
  Package,
  Calculator,
  NotebookPen,
  BadgeCheck,
  Truck,
  Plus,
  LogOut,
  TrendingUp,
} from 'lucide-react';
import { Order, Product } from '../../types';
import { formatRupiah } from '../../utils/format';
import { isBriPaymentApproved } from '../../utils/orderPayment';
import { OwnerTab } from './OwnerBottomNav';

interface OwnerDashboardScreenProps {
  products: Product[];
  orders: Order[];
  unreadNotifs: number;
  onOpenNotifications: () => void;
  onNavigateTab: (tab: OwnerTab) => void;
  onOpenCalculator: () => void;
  onAddProduct: () => void;
  onLogout: () => void;
}

export const OwnerDashboardScreen: React.FC<OwnerDashboardScreenProps> = ({
  products,
  orders,
  unreadNotifs,
  onOpenNotifications,
  onNavigateTab,
  onOpenCalculator,
  onAddProduct,
  onLogout,
}) => {
  const activeNonCancelled = orders.filter((o) => !o.cancelled);
  const now = new Date();
  const todayRevenue = activeNonCancelled
    .filter((o) => {
      if (o.createdAtIso) {
        const d = new Date(o.createdAtIso);
        return (
          d.getFullYear() === now.getFullYear() &&
          d.getMonth() === now.getMonth() &&
          d.getDate() === now.getDate()
        );
      }
      const label = o.createdAt.toLowerCase();
      return label.includes('hari ini') || label === 'baru saja';
    })
    .reduce((sum, o) => sum + o.total, 0);
  const totalRevenue = activeNonCancelled.reduce((sum, o) => sum + o.total, 0);
  const pending = orders.filter(
    (o) => o.status !== 'Sampai' && !o.cancelled && isBriPaymentApproved(o)
  ).length;
  const returns = orders.filter((o) => o.returnRequest?.status === 'Menunggu ACC Pemilik').length;

  const menus = [
    { label: 'Ringkasan Laporan', note: 'Omzet & transaksi', icon: BarChart3, action: () => onNavigateTab('reports') },
    { label: 'Kelola Produk', note: `${products.length} produk`, icon: Package, action: () => onNavigateTab('products') },
    { label: 'Kalkulasi Harga', note: 'Multi-skema harga', icon: Calculator, action: onOpenCalculator },
    { label: 'Antrean Produksi', note: `${pending} perlu diproses`, icon: NotebookPen, action: () => onNavigateTab('orders') },
    { label: 'ACC Retur & Komplain', note: `${returns} menunggu ACC`, icon: BadgeCheck, action: () => onNavigateTab('returns') },
    { label: 'Pesanan & Pengantar', note: 'Atur kurir & status', icon: Truck, action: () => onNavigateTab('orders') },
  ];

  return (
    <div className="flex-1 flex flex-col pb-6">
      <div className="bg-pakujang-header px-5 pt-5 pb-12 rounded-b-[36px] text-white">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="text-[11px] font-semibold text-lime-100">Dashboard Pengelola</span>
            <h1 className="text-xl font-extrabold mt-1 leading-tight">
              Halo, F★TIH TANGGOK
              <span className="block text-sm font-semibold text-lime-100 mt-0.5">Pengelola UMKM</span>
            </h1>
          </div>
          <div className="flex gap-2">
            <button onClick={onOpenNotifications} className="relative w-10 h-10 rounded-full bg-white/15 flex items-center justify-center hover:bg-white/25">
              <Bell className="w-5 h-5" />
              {unreadNotifs > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-red-500 border-2 border-[#14532D] text-[8px] font-bold flex items-center justify-center">
                  {unreadNotifs}
                </span>
              )}
            </button>
            <button onClick={onLogout} className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center hover:bg-red-500/80" title="Pengaturan / Logout">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="px-5 -mt-7 space-y-4">
        <div className="bg-pakujang-btn text-white rounded-[24px] p-5 shadow-lg relative overflow-hidden">
          <div className="absolute -right-8 -bottom-10 w-32 h-32 bg-lime-300/15 rounded-full" />
          <div className="flex items-center justify-between relative">
            <div>
              <p className="text-xs font-semibold text-lime-100">Pendapatan Hari Ini</p>
              <p className="text-[26px] font-extrabold mt-1">{formatRupiah(todayRevenue)}</p>
              <div className="flex items-center gap-1 text-[11px] text-lime-200 mt-1">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>Total semua pesanan: {formatRupiah(totalRevenue)}</span>
              </div>
            </div>
            <BarChart3 className="w-10 h-10 text-lime-200/80" />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-xs font-extrabold text-slate-700 uppercase tracking-wide">Menu Utama</h2>
            <span className="text-[10px] font-semibold text-emerald-700">{pending} pesanan aktif</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {menus.map(({ label, note, icon: Icon, action }) => (
              <button key={label} onClick={action} className="bg-white rounded-[20px] p-3.5 card-shadow text-left border border-emerald-50 hover:border-emerald-300 active:scale-[0.99] transition">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center mb-2.5">
                  <Icon className="w-4.5 h-4.5" />
                </div>
                <div className="text-xs font-extrabold text-[#1E293B] leading-tight">{label}</div>
                <div className="text-[10px] text-slate-500 mt-1">{note}</div>
              </button>
            ))}
          </div>
        </div>

        <button onClick={onAddProduct} className="w-full py-3.5 rounded-2xl bg-pakujang-btn text-white text-sm font-bold shadow-lg flex items-center justify-center gap-2">
          <Plus className="w-4 h-4" />
          Tambah Produk Baru
        </button>

      </div>
    </div>
  );
};
