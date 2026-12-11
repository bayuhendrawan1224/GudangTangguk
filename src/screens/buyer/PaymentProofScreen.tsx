import React from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  CreditCard,
  Home,
  PackageCheck,
  Receipt,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { Order } from '../../types';
import { formatRupiah } from '../../utils/format';
import { PickupInfo } from './CheckoutScreen';

interface PaymentProofScreenProps {
  order: Order;
  onGoToTracking: () => void;
  onGoHome: () => void;
  title?: string;
  onBack?: () => void;
  backButtonLabel?: string;
}

export const PaymentProofScreen: React.FC<PaymentProofScreenProps> = ({
  order,
  onGoToTracking,
  onGoHome,
  title = 'Konfirmasi Bukti Pembayaran',
  onBack,
  backButtonLabel,
}) => {
  const isCod = order.paymentMethod === 'COD';
  const isAwaitingApproval = order.paymentStatus === 'Menunggu Verifikasi';
  const isPaid = order.paymentStatus === 'Sudah Bayar';
  const txRef =
    order.transactionRef ||
    (isAwaitingApproval ? 'Menunggu ACC Pemilik' : `TRX-${order.id.replace('PU-', '')}89`);

  const copyText = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // ignore clipboard restriction in preview
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-[#F4F9F4] pb-8">
      {/* Header */}
      <div className="bg-pakujang-header px-5 pt-6 pb-6 rounded-b-[28px] text-white">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack || onGoToTracking}
            className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center hover:bg-white/25 shrink-0"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-lg font-extrabold leading-tight">
              {title}
            </h1>
            <p className="text-xs text-lime-100 mt-0.5">
              Pesanan #{order.id} • UMKM F★TIH TANGGOK
            </p>
          </div>
        </div>
      </div>

      <div className="px-5 mt-4 space-y-3.5">
        {/* Verification Status Banner */}
        <div className={`bg-white rounded-[22px] p-4 card-shadow text-center space-y-2.5 ${
          isAwaitingApproval ? 'border border-amber-200' : 'border border-emerald-200'
        }`}>
          <div className={`w-14 h-14 rounded-full flex items-center justify-center mx-auto ${
            isAwaitingApproval ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
          }`}>
            {isAwaitingApproval ? <Clock3 className="w-8 h-8" /> : <CheckCircle2 className="w-8 h-8" />}
          </div>
          <div>
            <span className={`inline-flex items-center gap-1 text-[10px] font-extrabold px-3 py-1 rounded-full uppercase tracking-wide ${
              isAwaitingApproval
                ? 'bg-amber-100 text-amber-800'
                : 'bg-emerald-100 text-emerald-800'
            }`}>
              {isAwaitingApproval ? (
                <Clock3 className="w-3.5 h-3.5" />
              ) : (
                <ShieldCheck className="w-3.5 h-3.5" />
              )}
              {order.cancelled
                ? 'Pesanan Dibatalkan'
                : isCod
                ? 'COD (Bayar Saat Terima)'
                : isAwaitingApproval
                ? 'Menunggu ACC Pemilik'
                : isPaid
                ? 'Lunas / Terverifikasi'
                : 'Menunggu Pembayaran'}
            </span>
            <h2 className="text-base font-extrabold text-[#1E293B] mt-2">
              {order.cancelled
                ? 'Transaksi Dibatalkan'
                : isCod
                ? 'Pesanan COD Berhasil Dicatat'
                : isAwaitingApproval
                ? 'Bukti Transfer Terkirim'
                : isPaid
                ? 'Pembayaran Berhasil Dikonfirmasi'
                : 'Tagihan Belum Dibayar'}
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {order.cancelled
                ? 'Pesanan dibatalkan.'
                : isCod
                ? 'Bayar tunai saat mengambil atau menerima pesanan.'
                : isAwaitingApproval
                ? `Menunggu pemilik memeriksa bukti transfer. Mohon tunggu ACC pesanan. ${
                    order.paymentProofSubmittedAt || ''
                  }`
                : isPaid
                ? `Pembayaran dikonfirmasi pemilik. Mohon tunggu pesanan diproses. ${
                    order.paymentVerifiedAt || ''
                  }`
                : 'Pembayaran belum dikirim.'}
            </p>
          </div>
        </div>

        {/* Transaction Details & Proof */}
        <div className="bg-white rounded-[22px] p-4 card-shadow space-y-3 border border-emerald-50">
          <div className="flex items-center justify-between border-b border-dashed border-emerald-200 pb-2.5">
            <div className="flex items-center gap-2">
              <Receipt className="w-4 h-4 text-emerald-700" />
              <span className="text-xs font-extrabold text-[#1E293B] uppercase tracking-wide">
                Rincian Transaksi
              </span>
            </div>
            <span className="text-[10px] font-extrabold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
              {order.cancelled
                ? 'BATAL'
                : isCod
                ? 'COD'
                : isAwaitingApproval
                ? 'MENUNGGU ACC'
                : isPaid
                ? 'LUNAS'
                : 'BELUM BAYAR'}
            </span>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">No. Referensi</span>
              <span className="font-bold text-slate-800">{txRef}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">No. Pesanan</span>
              <span className="font-bold text-emerald-800">#{order.id}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Nama Pembeli</span>
              <span className="font-bold text-slate-800">{order.buyerName}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Metode Bayar</span>
              <span className="font-bold text-slate-800 inline-flex items-center gap-1">
                <CreditCard className="w-3.5 h-3.5 text-emerald-700" />
                {isCod ? 'COD (Bayar di Tempat)' : order.paymentMethod}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Pengiriman</span>
              <span className="font-bold text-slate-800 inline-flex items-center gap-1">
                <Truck className="w-3.5 h-3.5 text-emerald-700" />
                {order.shippingMethod} ({order.city})
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Status Verifikasi</span>
              <span className="font-extrabold text-emerald-700">
                {order.cancelled
                  ? 'Dibatalkan Pembeli'
                  : isCod
                  ? 'COD (Bayar Saat Terima)'
                  : isAwaitingApproval
                  ? 'Menunggu ACC Pemilik'
                  : isPaid
                  ? 'Lunas / Terverifikasi'
                  : 'Menunggu Pembayaran'}
              </span>
            </div>
          </div>

          {order.paymentProofImage && (
            <div className="bg-white rounded-[22px] p-4 card-shadow space-y-2.5">
              <p className="text-xs font-extrabold">Bukti Transfer BRI</p>
              <img
                src={order.paymentProofImage}
                alt="Bukti transfer BRI yang dikirim"
                className="w-full max-h-64 rounded-xl object-contain bg-slate-50"
              />
            </div>
          )}

          {/* Purchased Items Proof */}
          <div className="bg-[#F4F9F4] rounded-2xl p-3 space-y-2">
            <p className="text-[10px] font-extrabold text-emerald-900 uppercase tracking-wide">
              Daftar Produk
            </p>
            {order.items.map((item) => (
              <div
                key={`${item.productId}-${item.variantLabel}`}
                className="flex items-start justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-bold text-slate-800 truncate">{item.productName}</p>
                  <p className="text-[10px] text-slate-500">
                    {item.quantity}x • {item.variantLabel}
                  </p>
                </div>
                <span className="font-bold text-slate-800 shrink-0">
                  {formatRupiah(item.unitPrice * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          {/* Total Summary */}
          <div className="space-y-1.5 text-xs pt-1">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal Produk</span>
              <span className="font-semibold">{formatRupiah(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Ongkos Kirim</span>
              <span className="font-semibold">
                {order.shippingCost === 0 ? 'Gratis' : formatRupiah(order.shippingCost)}
              </span>
            </div>
            <div className="mt-2 bg-[#14532D] text-white rounded-2xl px-3.5 py-3 flex items-center justify-between">
              <span className="text-xs font-bold text-lime-100">Total Pembayaran</span>
              <span className="text-base font-extrabold">{formatRupiah(order.total)}</span>
            </div>
          </div>
        </div>

        {/* Self-Pickup Info if Jemput Sendiri */}
        {order.shippingMethod === 'Jemput Sendiri' && <PickupInfo onCopy={copyText} />}

        {/* Actions */}
        <div className="space-y-2.5 pt-1">
          {backButtonLabel && onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="w-full py-3.5 rounded-2xl bg-pakujang-btn text-white text-sm font-bold shadow-lg flex items-center justify-center gap-2 active:scale-[0.99] transition"
            >
              <ArrowLeft className="w-4 h-4" />
              {backButtonLabel}
            </button>
          ) : (
            <>
          <button
            type="button"
            onClick={onGoToTracking}
            className="w-full py-3.5 rounded-2xl bg-pakujang-btn text-white text-sm font-bold shadow-lg flex items-center justify-center gap-2 active:scale-[0.99] transition"
          >
            <PackageCheck className="w-4 h-4" />
            Lihat Pesanan Saya
          </button>
          <button
            type="button"
            onClick={onGoHome}
            className="w-full py-3 rounded-2xl bg-white border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-emerald-50 transition"
          >
            <Home className="w-4 h-4" />
            Kembali ke Beranda
          </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
