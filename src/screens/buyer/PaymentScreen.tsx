import React, { useState } from 'react';
import { AlertTriangle, ArrowLeft, Copy, Landmark, Upload } from 'lucide-react';
import { Order } from '../../types';
import { formatRupiah } from '../../utils/format';
import { compressImageFile } from '../../utils/image';
import { PaymentProofScreen } from './PaymentProofScreen';

interface PaymentScreenProps {
  order: Order;
  onBack: () => void;
  onPaid: (orderId: string, paymentProofImage: string) => void;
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
  const [paymentProofImage, setPaymentProofImage] = useState(order.paymentProofImage ?? '');
  const [proofError, setProofError] = useState('');
  const [isProcessingProof, setIsProcessingProof] = useState(false);
  const copy = async (value: string) => {
    try { await navigator.clipboard.writeText(value); } catch { /* embedded preview */ }
  };
  const handleProofFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setProofError('Pilih file gambar untuk bukti transfer.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setProofError('Ukuran gambar maksimal 10 MB.');
      return;
    }

    setProofError('');
    setIsProcessingProof(true);
    try {
      setPaymentProofImage(await compressImageFile(file, 1280, 0.8));
    } catch (error) {
      setProofError(
        error instanceof Error ? error.message : 'Gagal memproses foto bukti transfer.'
      );
    } finally {
      setIsProcessingProof(false);
    }
  };
  const confirm = () => {
    if (!paymentProofImage) {
      setProofError('Unggah foto bukti transfer sebelum mengirim.');
      return;
    }
    onPaid(order.id, paymentProofImage);
  };

  if (
    order.paymentStatus === 'Menunggu Verifikasi' ||
    order.paymentStatus === 'Sudah Bayar'
  ) {
    return (
      <PaymentProofScreen
        order={order}
        onGoToTracking={onGoToTracking}
        onGoHome={onGoHome}
      />
    );
  }

  return (
    <div className="flex-1 bg-[#F4F9F4] pb-8">
      <div className="bg-pakujang-header px-5 pt-5 pb-7 rounded-b-[32px] text-white flex items-center gap-3">
        <button onClick={onBack} className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center"><ArrowLeft className="w-5 h-5" /></button>
        <div><h1 className="text-lg font-extrabold">Transfer Bank BRI</h1><p className="text-xs text-lime-100">Pesanan #{order.id}</p></div>
      </div>
      <div className="px-5 mt-4 space-y-3.5">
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
          <div className="flex items-center gap-2">
            <Landmark className="w-5 h-5 text-blue-700" />
            <div>
              <p className="text-[10px] text-slate-500">Bank BRI a.n. DAHLIA</p>
              <p className="text-lg font-extrabold tracking-wider">1614 0100 4201 535</p>
            </div>
          </div>
          <button onClick={() => copy('161401004201535')} className="w-full py-2.5 rounded-xl bg-blue-50 text-blue-700 text-xs font-bold flex items-center justify-center gap-1.5"><Copy className="w-3.5 h-3.5" /> Salin Nomor Rekening</button>
          <div className="border-t border-slate-100 pt-3">
            <p className="text-xs font-extrabold">Cara Transfer Bank BRI</p>
            <ol className="text-[11px] text-slate-600 mt-2 space-y-1.5 list-decimal pl-4">
              <li>Pilih transfer ke rekening Bank BRI.</li>
              <li>Masukkan nomor rekening 1614 0100 4201 535.</li>
              <li>Masukkan nominal tepat {formatRupiah(order.total)}.</li>
              <li>Pastikan nama penerima DAHLIA, lalu konfirmasi.</li>
            </ol>
          </div>
        </div>

        <section className="bg-white rounded-[22px] p-4 card-shadow space-y-3">
          <div>
            <h2 className="text-xs font-extrabold uppercase tracking-wide">Bukti Transfer</h2>
            <p className="text-[10px] text-slate-500 mt-1">Unggah foto atau tangkapan layar bukti pembayaran BRI.</p>
          </div>
          <label className="w-full py-3 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer">
            <Upload className="w-4 h-4" />
            {paymentProofImage ? 'Ganti Foto Bukti' : 'Pilih Foto Bukti Transfer'}
            <input
              type="file"
              accept="image/*"
              disabled={isProcessingProof}
              onChange={handleProofFile}
              className="hidden"
            />
          </label>
          {isProcessingProof && (
            <p className="text-[10px] text-slate-500">Memproses foto...</p>
          )}
          {proofError && (
            <p role="alert" className="text-[10px] font-semibold text-red-600">{proofError}</p>
          )}
          {paymentProofImage && (
            <div className="relative">
              <img
                src={paymentProofImage}
                alt="Pratinjau bukti transfer"
                className="w-full max-h-64 rounded-xl object-contain bg-slate-50"
              />
              <button
                type="button"
                onClick={() => {
                  setPaymentProofImage('');
                  setProofError('');
                }}
                className="mt-2 text-[10px] font-bold text-red-600"
              >
                Hapus foto
              </button>
            </div>
          )}
        </section>

        <button
          onClick={confirm}
          disabled={isProcessingProof}
          className="w-full py-4 rounded-2xl bg-pakujang-btn text-white text-sm font-bold shadow-lg disabled:opacity-60"
        >
          Kirim Bukti Pembayaran
        </button>
      </div>
    </div>
  );
};
