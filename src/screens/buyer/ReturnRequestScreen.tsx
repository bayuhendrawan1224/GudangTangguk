import React, { useState } from "react";
import { ArrowLeft, Camera, CheckCircle2, Clock, Upload, AlertCircle } from "lucide-react";
import { Order, ReturnRequest } from "../../types";
import { compressImageFile } from "../../utils/image";

interface ReturnRequestScreenProps {
  order: Order;
  onBack: () => void;
  onSubmitReturn: (orderId: string, request: ReturnRequest) => void;
}

export const ReturnRequestScreen: React.FC<ReturnRequestScreenProps> = ({
  order,
  onBack,
  onSubmitReturn,
}) => {
  const [reason, setReason] = useState(
    order.returnRequest?.reason || "Ukuran mata jaring tidak sesuai pesanan / ada bagian robek",
  );
  const [photoUrl, setPhotoUrl] = useState<string>(order.returnRequest?.photoUrl || "");
  const [error, setError] = useState("");

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      setPhotoUrl(compressed);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memproses foto.");
    }
  };

  const handleUseSamplePhoto = () => {
    setPhotoUrl(order.items[0]?.image || "/images/jaring.jpg");
    setError("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      setError("Mohon tuliskan alasan pengembalian barang.");
      return;
    }
    if (!photoUrl) {
      setError("Mohon unggah foto bukti barang terlebih dahulu.");
      return;
    }

    onSubmitReturn(order.id, {
      orderId: order.id,
      reason: reason.trim(),
      photoUrl,
      createdAt: "Baru saja",
      status: "Menunggu ACC Pemilik",
    });
  };

  const existingReturn = order.returnRequest;
  const isActiveReturn =
    existingReturn?.status === "Menunggu ACC Pemilik" ||
    existingReturn?.status === "Disetujui — Pengembalian via Kurir Lokal / Kargo";

  return (
    <div className="flex-1 flex flex-col bg-[#F4F9F4] pb-8">
      {/* Header */}
      <div className="bg-pakujang-header px-5 pt-5 pb-7 rounded-b-[32px] text-white flex items-center gap-3 shadow-md">
        <button
          onClick={onBack}
          className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center hover:bg-white/25"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-lg font-extrabold">
            {isActiveReturn ? "Status Pengajuan Retur" : "Ajukan Retur Barang"}
          </h1>
          <p className="text-xs text-lime-100">
            Pesanan #{order.id} • {order.city}
          </p>
        </div>
      </div>

      <div className="px-5 mt-4 space-y-4">
        {/* Order ID & Summary */}
        <div className="bg-white rounded-[20px] p-3.5 card-shadow flex items-center justify-between">
          <div>
            <div className="text-[11px] text-slate-500">Nomor Pesanan</div>
            <div className="text-sm font-extrabold text-[#1E293B]">#{order.id}</div>
          </div>
          <span className="text-[11px] font-bold bg-emerald-50 text-emerald-800 px-3 py-1 rounded-full">
            {order.items[0]?.productName}
          </span>
        </div>

        {/* Return Form */}
        {!isActiveReturn && (
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-[22px] p-4 card-shadow space-y-3.5"
          >
            <h2 className="text-xs font-extrabold text-slate-800 uppercase tracking-wide">
              Formulir Pengembalian
            </h2>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-xs font-semibold px-3 py-2 rounded-xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="text-xs font-bold text-slate-700 mb-1.5 block">
                Alasan Pengembalian
              </label>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Jelaskan kendala barang (misal: ukuran keliru, jaring sobek, rangka patah)..."
                className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 mb-1.5 block">
                Unggah Foto Bukti Barang
              </label>
              <div className="border-2 border-dashed border-emerald-300 bg-[#F4F9F4] rounded-2xl p-4 text-center space-y-2.5">
                {photoUrl ? (
                  <div className="space-y-2">
                    <img
                      src={photoUrl}
                      alt="Bukti Retur"
                      className="w-32 h-32 object-cover rounded-2xl mx-auto border-2 border-emerald-500 shadow-sm"
                    />
                    <p className="text-[11px] font-bold text-emerald-700">
                      Foto bukti siap dilampirkan
                    </p>
                  </div>
                ) : (
                  <div className="py-2">
                    <Camera className="w-8 h-8 text-emerald-700 mx-auto mb-1.5" />
                    <p className="text-xs font-bold text-slate-700">Pilih foto kondisi barang</p>
                    <p className="text-[10px] text-slate-500">
                      Format JPG/PNG atau gunakan foto simulasi cepat
                    </p>
                  </div>
                )}

                <div className="flex items-center justify-center gap-2">
                  <label className="cursor-pointer px-3.5 py-2 rounded-xl bg-white border border-emerald-300 text-emerald-800 text-[11px] font-bold inline-flex items-center gap-1.5 hover:bg-emerald-50">
                    <Upload className="w-3.5 h-3.5" />
                    Pilih File Foto
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={handleUseSamplePhoto}
                    className="px-3.5 py-2 rounded-xl bg-emerald-100 text-emerald-900 text-[11px] font-bold hover:bg-emerald-200"
                  >
                    Gunakan Foto Contoh
                  </button>
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-2xl bg-pakujang-btn text-white font-bold text-sm shadow-lg active:scale-[0.99] transition"
            >
              Kirim Pengajuan Retur
            </button>
          </form>
        )}

        {/* Live Return Status Card */}
        {existingReturn && (
          <div
            className={`rounded-[22px] p-4 card-shadow border space-y-3 ${
              existingReturn.status === "Menunggu ACC Pemilik"
                ? "bg-amber-50 border-amber-200"
                : "bg-white border-emerald-200"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                {existingReturn.status === "Menunggu ACC Pemilik" ? (
                  <Clock className="w-5 h-5 text-amber-600 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                )}
                <div>
                  <div className="text-[11px] font-bold text-slate-500">Status Pengajuan Retur</div>
                  <div className="text-xs font-extrabold text-[#1E293B]">
                    {existingReturn.status}
                  </div>
                </div>
              </div>
              <span className="text-[10px] font-semibold text-slate-500">
                {existingReturn.createdAt}
              </span>
            </div>

            {existingReturn.status === "Menunggu ACC Pemilik" ? (
              <p className="text-xs text-amber-800 leading-relaxed">
                Pengajuan retur Anda sedang diperiksa oleh F★TIH TANGGOK. Setelah disetujui, informasi
                kurir penjemputan akan muncul di sini.
              </p>
            ) : existingReturn.status === "Ditolak Pemilik" ? (
              <div className="bg-red-50 border border-red-200 rounded-2xl p-3">
                <p className="text-xs font-bold text-red-700">
                  Pengajuan retur belum dapat disetujui.
                </p>
                <p className="text-[11px] text-red-600 mt-1">
                  {existingReturn.resolutionNote ||
                    "Silakan hubungi F★TIH TANGGOK untuk informasi lebih lanjut."}
                </p>
              </div>
            ) : (
              <div className="space-y-3 pt-1">
                <div className="bg-[#F4F9F4] rounded-2xl p-3 text-xs space-y-1">
                  <div className="font-bold text-emerald-900">
                    Kurir Retur: {existingReturn.courierName || "Bang Rizal (Kurir Lokal)"}
                  </div>
                  <div className="text-slate-600">
                    Metode: {existingReturn.courierMethod || "Kurir Lokal / Kargo"}
                  </div>
                  {existingReturn.resolutionNote && (
                    <div className="text-slate-600">Catatan: {existingReturn.resolutionNote}</div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
