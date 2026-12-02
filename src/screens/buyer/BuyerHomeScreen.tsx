import React, { useMemo, useState } from 'react';
import {
  Bell,
  Search,
  Plus,
  LayoutGrid,
  Fish,
  Waves,
  ShoppingBasket,
  ShieldCheck,
  Grid,
} from 'lucide-react';
import { Category, Product, UserAccount } from '../../types';
import { formatRupiah } from '../../utils/format';

interface BuyerHomeScreenProps {
  user: UserAccount;
  products: Product[];
  unreadNotifs: number;
  onOpenNotifications: () => void;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

const CATEGORIES: { id: Category; label: string; icon: React.ReactNode }[] = [
  { id: 'Semua', label: 'Semua', icon: <LayoutGrid className="w-4 h-4" /> },
  { id: 'Tangguk', label: 'Tangguk', icon: <Fish className="w-4 h-4" /> },
  { id: 'Tangguk Aquarium', label: 'Tangguk Aquarium', icon: <Waves className="w-4 h-4" /> },
  { id: 'Keranjang Ikan', label: 'Keranjang Ikan', icon: <ShoppingBasket className="w-4 h-4" /> },
  { id: 'Kerontong', label: 'Kerontong', icon: <ShieldCheck className="w-4 h-4" /> },
  { id: 'Jaring', label: 'Jaring', icon: <Grid className="w-4 h-4" /> },
];

export const BuyerHomeScreen: React.FC<BuyerHomeScreenProps> = ({
  user,
  products,
  unreadNotifs,
  onOpenNotifications,
  onSelectProduct,
  onQuickAdd,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<Category>('Semua');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    return products.filter((p) => {
      if (!p.isActive) return false;
      const matchCategory = selectedCategory === 'Semua' || p.category === selectedCategory;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.meshSpec.toLowerCase().includes(q) ||
        p.sizeSpec.toLowerCase().includes(q);
      return matchCategory && matchSearch;
    });
  }, [products, selectedCategory, search]);

  return (
    <div className="flex-1 flex flex-col pb-4">
      {/* Curved Green Header */}
      <div className="bg-pakujang-header px-5 pt-5 pb-7 rounded-b-[32px] text-white shadow-md">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 bg-white/15 border border-white/25 px-2.5 py-0.5 rounded-full text-[11px] font-semibold text-lime-100 mb-1.5">
              <span>{user.buyerCategory || 'Pembeli Terdaftar'}</span>
            </div>
            <h1 className="text-xl font-extrabold tracking-tight">
              Halo, Selamat Datang!
            </h1>
            <p className="text-xs text-lime-100/90 mt-0.5">
              {user.name} • Alat Tangkap Ikan Pak Ujang
            </p>
          </div>

          <button
            onClick={onOpenNotifications}
            className="relative w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition shrink-0"
            aria-label="Notifikasi"
          >
            <Bell className="w-5 h-5" />
            {unreadNotifs > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-amber-400 border-2 border-[#14532D]" />
            )}
          </button>
        </div>

        {/* White Rounded Search Bar */}
        <div className="mt-4 relative">
          <Search className="w-4 h-4 text-emerald-700 absolute left-4 top-3.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari tangguk, kerontong K3, jaring 1/4 inci..."
            className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white text-slate-800 text-xs font-medium placeholder:text-slate-400 shadow-md focus:outline-none focus:ring-2 focus:ring-lime-300"
          />
        </div>
      </div>

      {/* Category Pills */}
      <div className="px-5 mt-4">
        <div className="flex items-center justify-between mb-2.5">
          <h2 className="text-sm font-extrabold text-[#1E293B]">Kategori Alat</h2>
          <span className="text-[11px] font-semibold text-emerald-700">
            {filtered.length} Produk
          </span>
        </div>
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-bold border transition ${
                  active
                    ? 'bg-pakujang-btn text-white border-transparent shadow-sm'
                    : 'bg-white text-slate-700 border-emerald-100 hover:border-emerald-300'
                }`}
              >
                <span className={active ? 'text-lime-200' : 'text-emerald-700'}>{cat.icon}</span>
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Product List */}
      <div className="px-5 mt-4 space-y-3">
        <h2 className="text-sm font-extrabold text-[#1E293B]">
          {selectedCategory === 'Semua' ? 'Pilihan untuk Usaha Anda' : selectedCategory}
        </h2>

        {filtered.length === 0 ? (
          <div className="bg-white rounded-[20px] p-8 text-center card-shadow">
            <p className="text-sm font-bold text-slate-700">Produk tidak ditemukan</p>
            <p className="text-xs text-slate-500 mt-1">
              Coba kata kunci lain atau pilih kategori Semua.
            </p>
          </div>
        ) : (
          filtered.map((product) => (
            <div
              key={product.id}
              onClick={() => onSelectProduct(product)}
              className="bg-white rounded-[20px] p-3 card-shadow border border-emerald-50 flex items-center gap-3.5 cursor-pointer hover:border-emerald-200 transition active:scale-[0.99]"
            >
              <div className="w-22 h-22 rounded-2xl bg-[#F4F9F4] overflow-hidden shrink-0 border border-emerald-100/70">
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-700 uppercase tracking-wide">
                  <span>{product.category}</span>
                </div>
                <h3 className="text-sm font-extrabold text-[#1E293B] truncate mt-0.5">
                  {product.name}
                </h3>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  {product.sizeSpec} • {product.meshSpec}
                </p>

                <div className="flex items-center justify-between mt-2">
                  <span className="inline-block bg-emerald-700 text-white text-xs font-extrabold px-2.5 py-1 rounded-full">
                    {formatRupiah(product.price)}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-400">
                    Stok {product.stock}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onQuickAdd(product);
                }}
                className="w-9 h-9 rounded-full bg-pakujang-btn text-white flex items-center justify-center shadow-md hover:scale-105 active:scale-95 transition shrink-0"
                title="Tambah ke Keranjang"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
