import React, { useMemo, useState } from 'react';
import { ArrowLeft, ChevronRight, CreditCard, Receipt } from 'lucide-react';
import { Order } from '../../types';
import { formatRupiah } from '../../utils/format';
import { PaymentProofScreen } from './PaymentProofScreen';

type TxFilter = 'Semua' | 'Lunas' | 'COD' | 'Dibatalkan';

interface TransactionHistoryScreenProps {
  orders: Order[];
  onBack: () => void;
  onGoToTracking: () => void;
  onGoHome: () => void;
}

export const TransactionHistoryScreen: React.FC<TransactionHistoryScreenProps> = ({
  orders,
  onBack,
  onGoToTracking,
  onGoHome,
}) => {
  const [filter, setFilter] = useState<TxFilter>('Semua');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      if (filter === 'Lunas') return !o.cancelled && o.paymentStatus === 'Sudah Bayar';
      if (filter === 'COD') return !o.cancelled && o.paymentMethod === 'COD';
      if (filter === 'Dibatalkan') return Boolean(o.cancelled);
      return true;
    });
  }, [orders, filter]);

  if (selectedOrder) {
    return (
      <PaymentProofScreen
        order={selectedOrder}
        title="Bukti Pembayaran / Struk Digital"
        onBack={() => setSelectedOrder(null)}
        backButtonLabel="Kembali ke Riwayat Transaksi"
        onGoToTracking={onGoToTracking}
        onGoHome={onGoHome}
      />
    );
  }

  const getStatusBadge = (o: Order) => {
    if (o.cancelled) {
      return { label: 'Dibatalkan', cls: 'bg-red-100 text-red-700' };
    }
    if (o.paymentMethod === 'COD') {
      return { label: 'COD', cls: 'bg-sky-100 text-sky-800' };
    }
    if (o.paymentStatus === 'Menunggu Verifikasi') {
      return { label: 'Menunggu ACC', cls: 'bg-amber-100 text-amber-800' };
    }
    if (o.paymentStatus === 'Sudah Bayar') {
      return { label: 'Lunas', cls: 'bg-emerald-100 text-emerald-800' };
    }
    return { label: 'Belum Bayar', cls: 'bg-amber-100 text-amber-800' };
  };

  return (
    <div className="flex-1 flex flex-col bg-[#F4F9F4] pb-8">
      {/* Header */}
      <div className="bg-pakujang-header px-5 pt-6 pb-5 rounded-b-[28px] text-white">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center hover:bg-white/25 shrink-0"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-lg font-extrabold leading-tight">Riwayat Transaksi</h1>
            <p className="text-xs text-lime-100 mt-0.5">
              Arsip struk digital &amp; bukti pembayaran Anda
            </p>
          </div>
        </div>

        {/* Filter Chips */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar mt-4">
          {(['Semua', 'Lunas', 'COD', 'Dibatalkan'] as TxFilter[]).map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => setFilter(chip)}
              className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
                filter === chip
                  ? 'bg-white text-emerald-900 shadow-xs'
                  : 'bg-white/15 text-white hover:bg-white/25'
              }`}
            >
              {chip}
            </button>
          ))}
        </div>
      </div>

      {/* Transaction Cards */}
      <div className="px-5 mt-4 space-y-3">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-[22px] p-8 text-center card-shadow">
            <CreditCard className="w-8 h-8 text-emerald-700 mx-auto" />
            <p className="text-sm font-extrabold text-[#1E293B] mt-2">
              Belum ada transaksi {filter !== 'Semua' ? filter : ''}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Bukti pembayaran pesanan Anda akan tersimpan otomatis di sini.
            </p>
          </div>
        ) : (
          filtered.map((order) => {
            const badge = getStatusBadge(order);
            const productSummary =
              order.items.length === 1
                ? `${order.items[0].quantity}x ${order.items[0].productName}`
                : `${order.items[0].quantity}x ${order.items[0].productName} +${
                    order.items.length - 1
                  } lainnya`;

            return (
              <button
                key={order.id}
                type="button"
                onClick={() => setSelectedOrder(order)}
                className="w-full bg-white rounded-[20px] p-4 card-shadow border border-emerald-50 hover:border-emerald-300 text-left transition active:scale-[0.99] space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                      <Receipt className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#1E293B] truncate">
                        #{order.id}
                      </p>
                      <p className="text-[10px] text-slate-500 truncate">
                        {order.paymentVerifiedAt ||
                          order.paymentProofSubmittedAt ||
                          order.createdAt}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full shrink-0 ${badge.cls}`}
                  >
                    {badge.label}
                  </span>
                </div>

                <div className="bg-[#F4F9F4] rounded-xl px-3 py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-800 truncate">{productSummary}</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      {order.paymentMethod === 'COD'
                        ? 'COD (Bayar di Tempat)'
                        : order.paymentMethod}{' '}
                      • {order.shippingMethod}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="text-xs font-extrabold text-emerald-800">
                      {formatRupiah(order.total)}
                    </span>
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};
