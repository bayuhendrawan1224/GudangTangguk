import React, { useState } from 'react';
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight, ArrowLeft } from 'lucide-react';
import { CartItem, Product } from '../../types';
import { formatRupiah } from '../../utils/format';

interface CartScreenProps {
  cart: CartItem[];
  products: Product[];
  onUpdateQty: (productId: string, variantLabel: string, delta: number) => void;
  onRemoveItem: (productId: string, variantLabel: string) => void;
  onCheckout: () => void;
  onBrowseProducts: () => void;
  onBack: () => void;
}

export const CartScreen: React.FC<CartScreenProps> = ({
  cart,
  products,
  onUpdateQty,
  onRemoveItem,
  onCheckout,
  onBrowseProducts,
  onBack,
}) => {
  const subtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const estimatedShipping = cart.length > 0 ? 15000 : 0;
  const total = subtotal + estimatedShipping;
  const [qtyInputs, setQtyInputs] = useState<Record<string, string>>({});

  const getQtyInputKey = (productId: string, variantLabel: string) =>
    `${productId}-${variantLabel}`;

  const handleQtyInputChange = (productId: string, variantLabel: string, e: React.ChangeEvent<HTMLInputElement>) => {
    setQtyInputs((prev) => ({ ...prev, [getQtyInputKey(productId, variantLabel)]: e.target.value }));
  };

  const handleQtyInputBlur = (productId: string, variantLabel: string, e: React.FocusEvent<HTMLInputElement>) => {
    const key = getQtyInputKey(productId, variantLabel);
    const val = qtyInputs[key];
    const num = Number(val);
    const item = cart.find((i) => i.productId === productId && i.variantLabel === variantLabel);
    const prod = products.find((p) => p.id === productId);
    const maxStock = prod?.stock ?? 0;

    if (val === '' || !Number.isFinite(num) || num < 1) {
      setQtyInputs((prev) => ({ ...prev, [key]: String(item?.quantity ?? 1) }));
      return;
    }
    if (num > maxStock) {
      setQtyInputs((prev) => ({ ...prev, [key]: String(maxStock) }));
      onUpdateQty(productId, variantLabel, maxStock - (item?.quantity ?? 0));
      return;
    }
    if (num !== (item?.quantity ?? 0)) {
      onUpdateQty(productId, variantLabel, num - (item?.quantity ?? 0));
    }
    setQtyInputs((prev) => ({ ...prev, [key]: String(num) }));
  };

  return (
    <div className="flex-1 flex flex-col pb-6">
      {/* Curved Green Header */}
      <div className="bg-pakujang-header px-5 pt-5 pb-7 rounded-b-[32px] text-white shadow-md">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={onBack} className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center"><ArrowLeft className="w-5 h-5" /></button>
            <div>
            <h1 className="text-xl font-extrabold">Keranjang Saya</h1>
            <p className="text-xs text-lime-100 mt-0.5">
              {cart.reduce((s, i) => s + i.quantity, 0)} item siap dipesan
            </p>
            </div>
          </div>
          <div className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center">
            <ShoppingBag className="w-5 h-5" />
          </div>
        </div>
      </div>

      <div className="px-5 mt-4 space-y-3 flex-1">
        {cart.length === 0 ? (
          <div className="bg-white rounded-[24px] p-8 text-center card-shadow mt-4 space-y-3">
            <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
              <ShoppingBag className="w-8 h-8" />
            </div>
            <h2 className="text-base font-extrabold text-[#1E293B]">Keranjang Masih Kosong</h2>
            <p className="text-xs text-slate-500">
              Pilih tangguk, kerontong, atau jaring ikan berkualitas dari Beranda.
            </p>
            <button
              onClick={onBrowseProducts}
              className="mt-2 px-6 py-3 rounded-2xl bg-pakujang-btn text-white text-xs font-bold shadow-md"
            >
              Lihat Produk F★TIH TANGGOK
            </button>
          </div>
        ) : (
          <>
            {cart.map((item) => {
              const prod = products.find((p) => p.id === item.productId);
              if (!prod) return null;
              return (
                <div
                  key={`${item.productId}-${item.variantLabel}`}
                  className="bg-white rounded-[20px] p-3 card-shadow border border-emerald-50 flex items-center gap-3"
                >
                  <img
                    src={prod.image}
                    alt={prod.name}
                    className="w-18 h-18 rounded-2xl object-cover bg-[#F4F9F4] border border-emerald-100 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-xs font-extrabold text-[#1E293B] truncate">
                        {prod.name}
                      </h3>
                      <button
                        onClick={() => onRemoveItem(item.productId, item.variantLabel)}
                        className="text-slate-400 hover:text-red-500 p-0.5"
                        title="Hapus"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">{item.variantLabel}</p>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-xs font-extrabold text-emerald-700">
                        {formatRupiah(item.unitPrice)}
                      </span>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => onUpdateQty(item.productId, item.variantLabel, -1)}
                          className="w-7 h-7 rounded-lg bg-[#F4F9F4] border border-emerald-200 text-emerald-800 flex items-center justify-center"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <input
              type="number"
              value={qtyInputs[getQtyInputKey(item.productId, item.variantLabel)] ?? item.quantity}
              min={1}
              onChange={(e) => handleQtyInputChange(item.productId, item.variantLabel, e)}
              onBlur={(e) => handleQtyInputBlur(item.productId, item.variantLabel, e)}
              className="w-16 px-2 py-1.5 rounded-xl border border-slate-200 text-xs font-extrabold text-center focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
                        <button
                          onClick={() => onUpdateQty(item.productId, item.variantLabel, 1)}
                          className="w-7 h-7 rounded-lg bg-pakujang-btn text-white flex items-center justify-center"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Order Summary Card */}
            <div className="bg-white rounded-[22px] p-4 card-shadow space-y-2.5 mt-4 border border-emerald-100">
              <h3 className="text-xs font-extrabold text-slate-800 uppercase tracking-wide">
                Ringkasan Belanja
              </h3>
              <div className="flex justify-between text-xs text-slate-600">
                <span>Subtotal Produk</span>
                <span className="font-bold text-slate-800">{formatRupiah(subtotal)}</span>
              </div>
              <div className="flex justify-between text-xs text-slate-600">
                <span>Estimasi Ongkir / Kargo (Mulai)</span>
                <span className="font-bold text-slate-800">{formatRupiah(estimatedShipping)}</span>
              </div>
              <div className="border-t border-dashed border-emerald-200 pt-2.5 flex justify-between items-center">
                <span className="text-sm font-extrabold text-[#1E293B]">Total Bayar</span>
                <span className="text-base font-extrabold text-emerald-700">
                  {formatRupiah(total)}
                </span>
              </div>
            </div>

            <button
              onClick={onCheckout}
              className="w-full py-4 rounded-2xl bg-pakujang-btn text-white font-bold text-sm shadow-lg flex items-center justify-center gap-2 active:scale-[0.99] transition"
            >
              <span>Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </>
        )}
      </div>
    </div>
  );
};
