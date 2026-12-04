import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  CreditCard,
  MessageCircle,
  Package,
  PackageCheck,
  Receipt,
  RotateCcw,
  Trash2,
  Truck,
  UserCheck,
  X,
} from 'lucide-react';
import { Order, OrderStatus } from '../../types';
import { formatRupiah } from '../../utils/format';
import { getPaymentHoldLabel, isBriPaymentApproved } from '../../utils/orderPayment';

const steps: { status: OrderStatus; label: string; Icon: React.ElementType }[] = [
  { status: 'Diproses', label: 'Diproses', Icon: Clock3 },
  { status: 'Dikemas', label: 'Dikemas', Icon: Package },
  { status: 'Dikirim', label: 'Dikirim', Icon: Truck },
  { status: 'Sampai', label: 'Sampai', Icon: PackageCheck },
];

const reasons = [
  'Ingin mengubah alamat pengirim',
  'Ingin mengubah pemesanan (ukuran, warna, jumlah, dll.)',
  'Menemukan harga yang lebih murah di toko lain',
  'Tidak ingin membeli lagi',
  'Lainnya',
];

interface Props {
  orders: Order[];
  focusOrderId?: string | null;
  onBack: () => void;
  onOpenReturn: (order: Order) => void;
  onResumePayment: (order: Order) => void;
  onCancelOrder: (orderId: string, reason: string) => void;
  onHideFromTracking: (orderId: string) => void;
  onChatOwner: (order: Order) => void;
  onOpenTransactions: () => void;
}

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

export const OrderTrackingScreen: React.FC<Props> = ({
  orders,
  focusOrderId,
  onBack,
  onOpenReturn,
  onResumePayment,
  onCancelOrder,
  onHideFromTracking,
  onChatOwner,
  onOpenTransactions,
}) => {
  const [filter, setFilter] = useState<'Semua' | 'Belum Bayar'>('Semua');
  const [cancelOrder, setCancelOrder] = useState<Order | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Order | null>(null);
  const [reason, setReason] = useState(reasons[0]);
  const [customReason, setCustomReason] = useState('');
  const focusedOrderRef = useRef<string | null>(null);

  // Filter out manually hidden or auto-archived (>24h after delivery without pending return)
  const activeTrackingOrders = orders.filter((o) => {
    if (o.hiddenFromTracking) return false;
    if (
      o.status === 'Sampai' &&
      !o.returnRequest &&
      o.deliveredAt &&
      Date.now() - o.deliveredAt >= TWENTY_FOUR_HOURS_MS
    ) {
      return false;
    }
    return true;
  });

  const unpaidCount = activeTrackingOrders.filter(
    (o) => o.paymentStatus === 'Belum Bayar' && !o.cancelled
  ).length;

  const visible =
    filter === 'Belum Bayar'
      ? activeTrackingOrders.filter((o) => o.paymentStatus === 'Belum Bayar' && !o.cancelled)
      : activeTrackingOrders;

  useEffect(() => {
    if (!focusOrderId || focusedOrderRef.current === focusOrderId) return;
    const element = document.getElementById(`buyer-order-${focusOrderId}`);
    if (!element) return;
    element.scrollIntoView({ behavior: 'smooth', block: 'center' });
    focusedOrderRef.current = focusOrderId;
  }, [focusOrderId, visible]);

  const confirmCancel = () => {
    if (!cancelOrder) return;
    const finalReason = reason === 'Lainnya' ? customReason.trim() : reason;
    if (!finalReason) return;
    onCancelOrder(cancelOrder.id, finalReason);
    setCancelOrder(null);
    setCustomReason('');
  };

  return (
    <div className="flex-1 flex flex-col pb-6">
      {/* Header */}
      <div className="bg-pakujang-header px-5 pt-5 pb-6 rounded-b-[30px] text-white">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center hover:bg-white/25 shrink-0"
              aria-label="Kembali"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-xl font-extrabold leading-tight">Pesanan Saya</h1>
              <p className="text-xs text-lime-100 mt-0.5 truncate">
                Pantau pembayaran &amp; pengiriman
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenTransactions}
            className="shrink-0 px-2.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-[11px] font-bold flex items-center gap-1"
          >
            <Receipt className="w-3.5 h-3.5" />
            Riwayat Transaksi
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5 mt-4 p-1 bg-white/10 rounded-2xl">
          {(['Semua', 'Belum Bayar'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`py-2 rounded-xl text-xs font-bold transition ${
                filter === tab ? 'bg-white text-emerald-900 shadow-xs' : 'text-white'
              }`}
            >
              {tab}
              {tab === 'Belum Bayar' ? ` (${unpaidCount})` : ''}
            </button>
          ))}
        </div>
      </div>

      {/* Vertical List of Orders (No Order Selector Chips) */}
      <div className="px-5 mt-4 space-y-4">
        {visible.length === 0 ? (
          <div className="bg-white rounded-[22px] p-8 text-center card-shadow">
            <CreditCard className="w-8 h-8 text-emerald-700 mx-auto" />
            <p className="text-sm font-extrabold mt-2 text-[#1E293B]">
              {filter === 'Belum Bayar'
                ? 'Tidak ada pesanan belum dibayar'
                : 'Belum ada pesanan'}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {filter === 'Belum Bayar'
                ? 'Semua pembayaran pesanan Anda sudah selesai.'
                : 'Pesanan yang Anda buat akan tampil di sini.'}
            </p>
          </div>
        ) : (
          visible.map((order) => {
            const currentStepIdx = steps.findIndex((s) => s.status === order.status);
            const paymentHoldLabel = getPaymentHoldLabel(order);
            const canRemoveFromTracking =
              (order.cancelled || order.status === 'Sampai') &&
              order.returnRequest?.status !== 'Menunggu ACC Pemilik';
            return (
              <div
                key={order.id}
                id={`buyer-order-${order.id}`}
                className="bg-white rounded-[22px] p-4 card-shadow border border-emerald-50 space-y-3.5"
              >
                {/* Order Header */}
                <div className="flex justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-emerald-700">
                      Pesanan #{order.id} • {order.city}
                    </p>
                    <p className="text-sm font-extrabold text-[#1E293B] mt-0.5">
                      {order.cancelled ? 'Pesanan Dibatalkan' : paymentHoldLabel || order.status}
                    </p>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      {order.createdAt} • {order.shippingMethod}
                    </p>
                  </div>
                  <div className="text-right shrink-0 flex flex-col items-end">
                    <div className="flex items-center gap-1.5">
                      <p className="text-sm font-extrabold text-emerald-800">
                        {formatRupiah(order.total)}
                      </p>
                      {canRemoveFromTracking && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(order)}
                          className="px-2 h-7 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 flex items-center justify-center gap-1 transition"
                          title="Hapus dari daftar pesanan"
                          aria-label="Hapus dari daftar pesanan"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span className="text-[9px] font-bold">Hapus</span>
                        </button>
                      )}
                    </div>
                    <span
                      className={`inline-block mt-1 text-[9px] font-bold px-2 py-0.5 rounded-full ${
                        order.paymentStatus === 'Belum Bayar'
                          ? 'bg-red-100 text-red-700'
                          : order.paymentStatus === 'Menunggu Verifikasi'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {order.paymentStatus}
                    </span>
                    {canRemoveFromTracking && (
                      <span className="text-[9px] text-slate-400 mt-1">
                        Arsip otomatis 24 jam
                      </span>
                    )}
                  </div>
                </div>

                {/* Compact Items Preview */}
                <div className="bg-[#F4F9F4] rounded-xl p-2.5 space-y-1.5">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-slate-700 font-medium truncate">
                        {item.quantity}x {item.productName}{' '}
                        <span className="text-[10px] text-slate-400">({item.variantLabel})</span>
                      </span>
                      <span className="font-bold text-slate-800 shrink-0">
                        {formatRupiah(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Cancelled Notice */}
                {order.cancelled && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-100 text-xs text-red-700">
                    <strong>Dibatalkan:</strong> {order.cancellationReason}
                  </div>
                )}

                {order.paymentStatus === 'Menunggu Verifikasi' && !order.cancelled && (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-[10px] font-semibold text-amber-900">
                    Bukti transfer sudah dikirim. Menunggu pemilik memeriksa dan menyetujui pembayaran.
                  </div>
                )}

                {/* Unpaid Resume Prompt */}
                {order.paymentStatus === 'Belum Bayar' && !order.cancelled && (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
                    <p className="text-[10px] font-semibold text-amber-800">
                      Batas pembayaran: {order.paymentDeadline}
                    </p>
                    <button
                      type="button"
                      onClick={() => onResumePayment(order)}
                      className="w-full mt-2 py-2.5 rounded-xl bg-pakujang-btn text-white text-xs font-bold shadow-xs"
                    >
                      Lanjutkan Pembayaran {order.paymentMethod}
                    </button>
                  </div>
                )}

                {/* Strictly Read-Only 4-Step Delivery Stepper */}
                {!order.cancelled && !isBriPaymentApproved(order) && (
                  <div className="pt-1 rounded-xl bg-amber-50 border border-amber-200 p-3">
                    <p className="text-[11px] font-extrabold text-amber-900">
                      {order.paymentStatus === 'Menunggu Verifikasi'
                        ? 'Bukti pembayaran menunggu ACC pemilik'
                        : 'Menunggu pembayaran'}
                    </p>
                    <p className="text-[10px] text-amber-800 mt-1">
                      Pesanan belum mulai diproses. Pemilik akan memulai proses setelah pembayaran dikonfirmasi.
                    </p>
                  </div>
                )}
                {!order.cancelled && isBriPaymentApproved(order) && (
                  <div
                    className="pt-1 select-none"
                    aria-label={`Status pengiriman: ${order.status}`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <h2 className="text-[11px] font-extrabold text-slate-700 uppercase tracking-wide">
                        Status Pesanan & Pengiriman
                      </h2>
                      <span className="text-[10px] font-semibold text-emerald-700">
                        Diperbarui Penjual
                      </span>
                    </div>
                    <div className="flex items-start pointer-events-none">
                      {steps.map(({ status, label, Icon }, index) => {
                        const done = index <= currentStepIdx;
                        return (
                          <React.Fragment key={status}>
                            <div className="flex-1 text-center">
                              <div
                                className={`w-8 h-8 rounded-full mx-auto flex items-center justify-center ${
                                  done
                                    ? 'bg-pakujang-btn text-white shadow-xs'
                                    : 'bg-slate-100 text-slate-400'
                                }`}
                              >
                                <Icon className="w-4 h-4" />
                              </div>
                              <p
                                className={`text-[9px] font-bold mt-1.5 ${
                                  done ? 'text-emerald-800' : 'text-slate-400'
                                }`}
                              >
                                {label}
                              </p>
                            </div>
                            {index < steps.length - 1 && (
                              <div
                                className={`h-0.5 flex-1 mt-4 -mx-2 ${
                                  index < currentStepIdx ? 'bg-emerald-600' : 'bg-slate-200'
                                }`}
                              />
                            )}
                          </React.Fragment>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Read-Only Courier Info (Name Only — No Phone / No Call Action) */}
                {order.driverName && !order.cancelled && (
                  <div className="bg-[#F4F9F4] rounded-2xl p-3 border border-emerald-100 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-emerald-700 text-white flex items-center justify-center shrink-0">
                      <UserCheck className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-semibold text-slate-500">
                        Pengantar / Kurir Ditugaskan
                      </p>
                      <p className="text-sm font-extrabold text-[#1E293B] truncate">
                        {order.driverName}
                      </p>
                      <p className="text-[10px] font-medium text-emerald-700 truncate">
                        {order.driverVehicle || order.shippingMethod}
                      </p>
                    </div>
                  </div>
                )}

                {/* Buyer Actions (Chat Pemilik + Cancel/Return) */}
                <div className="space-y-2 pt-1 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => onChatOwner(order)}
                    className="w-full py-2.5 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-bold flex items-center justify-center gap-2 hover:bg-emerald-100 transition"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Chat Pemilik
                  </button>

                  {!order.cancelled &&
                    order.status !== 'Dikirim' &&
                    order.status !== 'Sampai' && (
                      <button
                        type="button"
                        onClick={() => setCancelOrder(order)}
                        className="w-full py-2.5 rounded-xl border border-red-200 text-red-600 text-xs font-bold hover:bg-red-50 transition"
                      >
                        Batalkan Pesanan
                      </button>
                    )}

                  {!order.cancelled && order.status === 'Sampai' && (
                    <button
                      type="button"
                      onClick={() => onOpenReturn(order)}
                      className="w-full py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold flex items-center justify-center gap-2"
                    >
                      <RotateCcw className="w-4 h-4" />
                      {order.returnRequest
                        ? `Lihat Status Retur (${order.returnRequest.status})`
                        : 'Ajukan Retur dengan Foto Bukti'}
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Cancel Reason Sheet */}
      {cancelOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-3">
          <div className="w-full max-w-[400px] bg-white rounded-[28px] p-5 shadow-2xl">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-base font-extrabold text-[#1E293B]">
                  Pilih Alasan Pembatalan
                </h2>
                <p className="text-[10px] text-slate-500">Pesanan #{cancelOrder.id}</p>
              </div>
              <button
                type="button"
                onClick={() => setCancelOrder(null)}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 mt-4">
              {reasons.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setReason(item)}
                  className={`w-full p-3 rounded-xl border text-left text-xs font-semibold flex justify-between items-center ${
                    reason === item
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                      : 'border-slate-200 text-slate-700'
                  }`}
                >
                  <span>{item}</span>
                  {reason === item && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  )}
                </button>
              ))}
            </div>
            {reason === 'Lainnya' && (
              <textarea
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                rows={2}
                placeholder="Tuliskan alasan lainnya..."
                className="w-full mt-2 px-3 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            )}
            <button
              type="button"
              onClick={confirmCancel}
              className="w-full mt-4 py-3.5 rounded-2xl bg-red-600 text-white text-sm font-bold shadow-md"
            >
              Konfirmasi Pembatalan
            </button>
          </div>
        </div>
      )}

      {/* Confirm Delete Completed Tracking Dialog */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-3">
          <div className="w-full max-w-[380px] bg-white rounded-[26px] p-5 shadow-2xl space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold text-[#1E293B]">
                  Hapus dari daftar pesanan?
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Pesanan #{deleteTarget.id} sudah selesai atau dibatalkan.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed bg-[#F4F9F4] p-3 rounded-xl border border-emerald-100">
              Pesanan hanya disembunyikan dari daftar <strong>Pesanan Saya</strong>. Data transaksi dan bukti pembayaran tetap tersimpan di <strong>Riwayat Transaksi</strong> serta laporan pemilik.
            </p>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="py-3 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onHideFromTracking(deleteTarget.id);
                  setDeleteTarget(null);
                }}
                className="py-3 rounded-xl bg-red-600 text-white text-xs font-bold shadow-sm"
              >
                Hapus dari Daftar Pesanan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
