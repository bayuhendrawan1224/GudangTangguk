import React, { useMemo, useState } from 'react';
import { AlertTriangle, ArrowLeft, Copy, Landmark, QrCode } from 'lucide-react';
import { Order } from '../../types';
import { formatRupiah } from '../../utils/format';
import { PaymentProofScreen } from './PaymentProofScreen';

interface PaymentScreenProps {
  order: Order;
  onBack: () => void;
  onPaid: (orderId: string) => void;
  onGoToTracking: () => void;
  onGoHome: () => void;
}

export const PaymentScreen: React.FC<PaymentScreenProps> = ({
  order,
  onBack,
  onPaid,
  onGoToTracking,
  onGoHome,
}) => {
  const [paid, setPaid] = useState(order.paymentStatus === 'Sudah Bayar');
  const qrCells = useMemo(() => Array.from({ length: 121 }, (_, i) => ((i * 17 + i * i * 3 + 7) % 11) < 5), []);
  const copy = async (value: string) => {
    try { await navigator.clipboard.writeText(value); } catch { /* embedded preview */ }
  };
  const confirm = () => {
    onPaid(order.id);
    setPaid(true);
  };

  if (paid) {
    return (
      <PaymentProofScreen
        order={{ ...order, paymentStatus: 'Sudah Bayar' }}
        onGoToTracking={onGoToTracking}
        onGoHome={onGoHome}
      />
    );
  }

  return (
    <div className="flex-1 bg-[#F4F9F4] pb-8">
      <div className="bg-pakujang-header px-5 pt-5 pb-7 rounded-b-[32px] text-white flex items-center gap-3">
        <button onClick={onBack} className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center"><ArrowLeft className="w-5 h-5" /></button>
        <div><h1 className="text-lg font-extrabold">{order.paymentMethod === 'QRIS' ? 'QRIS Scan & Pay' : 'Transfer Bank BCA'}</h1><p className="text-xs text-lime-100">Pesanan #{order.id}</p></div>
      </div>
      <div className="px-5 mt-4 space-y-3.5">
        {order.paymentMethod === 'QRIS' ? (
          <div className="bg-white rounded-[24px] p-5 card-shadow text-center">
            <QrCode className="w-5 h-5 text-emerald-700 mx-auto" />
            <p className="text-xs font-bold mt-1">QRIS Pak Ujang</p>
            <div className="w-48 h-48 mx-auto my-4 p-3 bg-white border-4 border-slate-900 grid grid-cols-11 gap-[1px]">
              {qrCells.map((dark, index) => <span key={index} className={dark ? 'bg-slate-900' : 'bg-white'} />)}
            </div>
            <p className="text-[10px] text-slate-500">Total pembayaran tepat</p>
            <p className="text-2xl font-extrabold text-emerald-800 mt-1">{formatRupiah(order.total)}</p>
          </div>
        ) : (
          <>
            <div className="bg-[#14532D] text-white rounded-[22px] p-4">
              <p className="text-xs text-lime-100">Total Pembayaran</p>
              <p className="text-2xl font-extrabold mt-1">{formatRupiah(order.total)}</p>
              <div className="mt-3 pt-3 border-t border-white/15 text-xs"><span className="text-lime-100">Batas waktu: </span><strong>{order.paymentDeadline}</strong></div>
            </div>
            <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-3 flex gap-2 text-xs">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Jika pembayaran tidak selesai sebelum batas waktu, pesanan dan pengiriman akan dibatalkan.</span>
            </div>
            <div className="bg-white rounded-[22px] p-4 card-shadow space-y-3">
              <div className="flex items-center gap-2"><Landmark className="w-5 h-5 text-blue-700" /><div><p className="text-[10px] text-slate-500">Bank BCA a.n. Ujang Saputra</p><p className="text-lg font-extrabold tracking-wider">123 456 7890</p></div></div>
              <button onClick={() => copy('1234567890')} className="w-full py-2.5 rounded-xl bg-blue-50 text-blue-700 text-xs font-bold flex items-center justify-center gap-1.5"><Copy className="w-3.5 h-3.5" /> Salin Nomor Rekening</button>
              <div className="border-t border-slate-100 pt-3">
                <p className="text-xs font-extrabold">Cara Transfer m-BCA / ATM</p>
                <ol className="text-[11px] text-slate-600 mt-2 space-y-1.5 list-decimal pl-4">
                  <li>Pilih Transfer ke Rekening BCA.</li>
                  <li>Masukkan rekening 1234567890.</li>
                  <li>Masukkan nominal tepat {formatRupiah(order.total)}.</li>
                  <li>Pastikan penerima Ujang Saputra, lalu konfirmasi.</li>
                </ol>
              </div>
            </div>
          </>
        )}
        <button onClick={confirm} className="w-full py-4 rounded-2xl bg-pakujang-btn text-white text-sm font-bold shadow-lg">
          {order.paymentMethod === 'QRIS' ? 'Konfirmasi Pembayaran Berhasil' : 'Saya Sudah Transfer'}
        </button>
      </div>
    </div>
  );
};
