import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Copy,
  Eye,
  ExternalLink,
  Hammer,
  MapPin,
  RotateCcw,
  Save,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { Order, OrderStatus } from '../../types';
import { formatRupiah } from '../../utils/format';
import { getPaymentHoldLabel, isBriPaymentApproved } from '../../utils/orderPayment';

type OrderSection = 'incoming' | 'production' | 'returns';

interface OwnerOrdersScreenProps {
  orders: Order[];
  mode?: 'orders' | 'returns';
  focusOrderId?: string | null;
  onUpdateOrder: (orderId: string, updates: Partial<Order>) => void;
  onSetOrderHidden: (orderId: string, hidden: boolean) => void;
  onApproveReturn: (
    orderId: string,
    courierName: string,
    courierPhone: string,
    courierMethod: string,
    resolutionNote: string
  ) => void;
  onRejectReturn: (orderId: string, resolutionNote: string) => void;
  onBack: () => void;
}

const statusLabel = (status: OrderStatus) => status;

export const OwnerOrdersScreen: React.FC<OwnerOrdersScreenProps> = ({
  orders,
  mode = 'orders',
  focusOrderId,
  onUpdateOrder,
  onSetOrderHidden,
  onApproveReturn,
  onRejectReturn,
  onBack,
}) => {
  const [section, setSection] = useState<OrderSection>('incoming');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [proofPhoto, setProofPhoto] = useState<string | null>(null);
  const [deliveryMethod, setDeliveryMethod] = useState('Kurir Lokal');
  const [driverName, setDriverName] = useState('Bang Rizal');
  const [returnMethod, setReturnMethod] = useState('Kurir Lokal Pak Ujang');
  const [returnDriver, setReturnDriver] = useState('Bang Rizal');
  const [returnPhone, setReturnPhone] = useState('0813-6542-8890');
  const [resolutionNote, setResolutionNote] = useState('Barang akan dijemput dan ditukar setelah pemeriksaan.');
  const [productionReady, setProductionReady] = useState<string[]>([]);
  const [showHiddenOrders, setShowHiddenOrders] = useState(false);
  const [visibilityTarget, setVisibilityTarget] = useState<Order | null>(null);
  const activeSection: OrderSection = mode === 'returns' ? 'returns' : section;
  const focusedOrderRef = useRef<string | null>(null);
  const hiddenOwnerOrdersCount = orders.filter((order) => order.hiddenFromOwner).length;
  const pendingBriOrderCount = orders.filter(
    (order) => !order.cancelled && !isBriPaymentApproved(order)
  ).length;

  const selectedOrder = selectedOrderId
    ? orders.find((o) => o.id === selectedOrderId) || null
    : null;

  const productionUnits = useMemo(() => {
    const summary = { Tangguk: 0, Kerontong: 0, 'Keranjang Ikan': 0, Jaring: 0 };
    orders
      .filter((o) => o.status !== 'Sampai' && !o.cancelled && isBriPaymentApproved(o))
      .flatMap((o) => o.items)
      .forEach((item) => {
        const name = item.productName.toLowerCase();
        if (name.includes('tangguk')) summary.Tangguk += item.quantity;
        else if (name.includes('kerontong')) summary.Kerontong += item.quantity;
        else if (name.includes('keranjang')) summary['Keranjang Ikan'] += item.quantity;
        else if (name.includes('jaring')) summary.Jaring += item.quantity;
      });
    return summary;
  }, [orders]);

  const openDetail = (order: Order) => {
    setSelectedOrderId(order.id);
    setDeliveryMethod(order.shippingMethod === 'Kargo Luar Kota' ? 'Kargo Luar Kota' : 'Kurir Lokal');
    setDriverName(order.driverName || 'Bang Rizal');
  };

  useEffect(() => {
    if (!focusOrderId || focusedOrderRef.current === focusOrderId) return;
    if (mode === 'returns') {
      const element = document.getElementById(`owner-return-${focusOrderId}`);
      if (!element) return;
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      const order = orders.find((item) => item.id === focusOrderId);
      if (!order) return;
      openDetail(order);
    }
    focusedOrderRef.current = focusOrderId;
  }, [focusOrderId, mode, orders]);

  if (selectedOrder && activeSection === 'incoming') {
    const paymentPending = !isBriPaymentApproved(selectedOrder);
    const paymentHoldLabel = getPaymentHoldLabel(selectedOrder);
    return (
      <div className="flex-1 flex flex-col pb-6">
        <div className="bg-pakujang-header px-5 pt-5 pb-7 rounded-b-[32px] text-white">
          <button onClick={() => setSelectedOrderId(null)} className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center mb-3">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-xl font-extrabold">Detail Pesanan #{selectedOrder.id}</h1>
          <p className="text-xs text-lime-100 mt-1">
            {selectedOrder.createdAt} • {paymentHoldLabel || statusLabel(selectedOrder.status)}
          </p>
        </div>
        <div className="px-5 mt-4 space-y-3.5">
          <div className="bg-white rounded-[22px] p-4 card-shadow space-y-2.5">
            <div className="flex justify-between gap-3">
              <div>
                <p className="text-[10px] text-slate-500">Nama Pembeli</p>
                <p className="text-sm font-extrabold text-[#1E293B]">{selectedOrder.buyerName}</p>
                <p className="text-xs font-semibold text-emerald-700">{selectedOrder.buyerPhone}</p>
              </div>
              <span className="h-fit text-[10px] font-bold bg-amber-100 text-amber-800 px-2.5 py-1 rounded-full">
                {statusLabel(selectedOrder.status)}
              </span>
            </div>
            <div className="flex gap-2 text-xs text-slate-600 pt-2 border-t border-slate-100">
              <MapPin className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>{selectedOrder.address}, {selectedOrder.city}</span>
            </div>
            {selectedOrder.buyerSharelock && (
              <div className="bg-[#F4F9F4] rounded-2xl p-3 border border-emerald-100 space-y-2">
                <div className="relative h-20 rounded-xl bg-emerald-50 overflow-hidden border border-emerald-200">
                  <div
                    className="absolute inset-0 opacity-50"
                    style={{
                      backgroundImage:
                        'linear-gradient(#86efac 1px, transparent 1px), linear-gradient(90deg, #86efac 1px, transparent 1px)',
                      backgroundSize: '20px 20px',
                    }}
                  />
                  <MapPin className="w-6 h-6 text-emerald-700 fill-emerald-600 absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" />
                  <span className="absolute bottom-1.5 left-2 bg-white/95 px-2 py-0.5 rounded-md text-[9px] font-bold text-emerald-900">
                    Titik Sharelock Pembeli ({selectedOrder.city})
                  </span>
                </div>
                <p className="text-[10px] text-slate-500 truncate">{selectedOrder.buyerSharelock}</p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => window.open(selectedOrder.buyerSharelock, '_blank')}
                    className="py-2 rounded-xl bg-pakujang-btn text-white text-[10px] font-bold flex items-center justify-center gap-1"
                  >
                    <ExternalLink className="w-3 h-3" /> Buka Rute Maps
                  </button>
                  <button
                    type="button"
                    onClick={() => navigator.clipboard?.writeText(selectedOrder.buyerSharelock || '')}
                    className="py-2 rounded-xl bg-white border border-emerald-200 text-emerald-800 text-[10px] font-bold flex items-center justify-center gap-1"
                  >
                    <Copy className="w-3 h-3" /> Salin Link
                  </button>
                </div>
              </div>
            )}
            <div className="text-xs flex justify-between">
              <span className="text-slate-500">Metode Pembayaran</span>
              <span className="font-bold">
                {selectedOrder.paymentMethod} •{' '}
                <span className="text-emerald-700">
                  {selectedOrder.paymentStatus === 'Sudah Bayar'
                    ? 'Lunas / Terverifikasi'
                    : selectedOrder.paymentStatus === 'Menunggu Verifikasi'
                    ? 'Menunggu ACC Pemilik'
                    : selectedOrder.paymentMethod === 'COD'
                    ? 'COD (Bayar Saat Terima)'
                    : 'Belum Bayar'}
                </span>
              </span>
            </div>
            {selectedOrder.paymentProofImage && (
              <div className="bg-[#F4F9F4] rounded-2xl p-3 border border-emerald-100 space-y-2">
                <p className="text-[10px] font-extrabold text-emerald-900 uppercase tracking-wide">
                  Bukti Transfer BRI
                </p>
                <button
                  type="button"
                  onClick={() => setProofPhoto(selectedOrder.paymentProofImage ?? null)}
                  aria-label="Perbesar bukti transfer"
                  className="block w-full"
                >
                  <img
                    src={selectedOrder.paymentProofImage}
                    alt="Bukti transfer BRI"
                    className="w-full max-h-56 rounded-xl object-contain bg-white"
                  />
                </button>
                <p className="text-[10px] text-slate-500">Ketuk gambar untuk memperbesar.</p>
              </div>
            )}
            {selectedOrder.paymentStatus === 'Menunggu Verifikasi' && (
              <div className="bg-amber-50 rounded-2xl p-3 border border-amber-200 space-y-2">
                <p className="text-[11px] font-bold text-amber-900">
                  Periksa bukti transfer sebelum menyetujui pembayaran.
                </p>
                <button
                  type="button"
                  disabled={!selectedOrder.paymentProofImage}
                  onClick={() =>
                    onUpdateOrder(selectedOrder.id, {
                      paymentStatus: 'Sudah Bayar',
                      status: 'Diproses',
                    })
                  }
                  className="w-full py-2.5 rounded-xl bg-pakujang-btn text-white text-xs font-bold disabled:opacity-50"
                >
                  Konfirmasi Pembayaran Sukses
                </button>
              </div>
            )}
            <div>
              <p className="text-[10px] font-bold text-slate-500 mb-1.5">
                Kontrol Status Pengiriman (Sinkron ke Pembeli)
              </p>
              {paymentPending && (
                <p className="mb-2 rounded-xl bg-amber-50 border border-amber-200 p-2.5 text-[10px] font-semibold text-amber-900">
                  {selectedOrder.paymentStatus === 'Menunggu Verifikasi'
                    ? 'Bukti transfer sudah dikirim. Pesanan belum mulai diproses sampai pemilik meng-ACC pembayaran.'
                    : 'Pesanan belum dibayar. Pesanan belum mulai diproses sampai pembayaran dikonfirmasi.'}
                </p>
              )}
              <div className="grid grid-cols-4 gap-1.5">
                {(['Diproses', 'Dikemas', 'Dikirim', 'Sampai'] as OrderStatus[]).map((status) => (
                  <button
                    key={status}
                    type="button"
                    disabled={paymentPending}
                    onClick={() => {
                      onUpdateOrder(selectedOrder.id, {
                        status,
                        driverName: driverName.trim() || selectedOrder.driverName,
                        ...(status === 'Sampai'
                          ? { deliveredAt: selectedOrder.deliveredAt || Date.now() }
                          : {}),
                      });
                    }}
                    title={
                      paymentPending
                        ? 'Menunggu pembayaran BRI disetujui'
                        : undefined
                    }
                    className={`py-2 rounded-lg text-[9px] font-bold border disabled:opacity-40 disabled:cursor-not-allowed ${
                      selectedOrder.status === status
                        ? 'bg-pakujang-btn border-transparent text-white shadow-xs'
                        : 'border-slate-200 text-slate-600 hover:border-emerald-300'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-[22px] p-4 card-shadow space-y-3">
            <h2 className="text-xs font-extrabold uppercase tracking-wide">Rincian Barang</h2>
            {selectedOrder.items.map((item) => (
              <div key={`${item.productId}-${item.variantLabel}`} className="flex items-center gap-3">
                <img src={item.image} alt="" className="w-12 h-12 rounded-xl object-cover" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold truncate">{item.productName}</p>
                  <p className="text-[10px] text-slate-500">{item.quantity}x • {item.variantLabel}</p>
                </div>
                <span className="text-xs font-extrabold text-emerald-800">{formatRupiah(item.unitPrice * item.quantity)}</span>
              </div>
            ))}
            <div className="border-t border-dashed border-emerald-200 pt-2 flex justify-between">
              <span className="text-xs font-bold">Total Bayar</span>
              <span className="text-sm font-extrabold text-emerald-800">{formatRupiah(selectedOrder.total)}</span>
            </div>
          </div>

          <div className="bg-white rounded-[22px] p-4 card-shadow border border-emerald-200 space-y-3">
            <div className="flex items-center gap-2 text-emerald-900">
              <Truck className="w-4 h-4" />
              <h2 className="text-xs font-extrabold uppercase tracking-wide">Info Pengiriman & Pengantar</h2>
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-600 block mb-1">Metode Pengiriman</label>
              <div className="grid grid-cols-2 gap-2">
                {['Kurir Lokal', 'Kargo Luar Kota'].map((method) => (
                  <button key={method} onClick={() => setDeliveryMethod(method)} className={`py-2.5 rounded-xl text-xs font-bold border ${deliveryMethod === method ? 'bg-emerald-50 border-emerald-600 text-emerald-800' : 'border-slate-200 text-slate-600'}`}>
                    {method}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-600 block mb-1">
                Nama Pengantar / Kurir
              </label>
              <input
                value={driverName}
                onChange={(e) => setDriverName(e.target.value)}
                placeholder="Contoh: Bang Rizal"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
              <p className="text-[10px] text-slate-500 mt-1">
                Nama pengantar akan tampil otomatis (read-only) di layar Pesanan Pembeli.
              </p>
            </div>
            <button
              type="button"
              disabled={paymentPending}
              onClick={() => {
                onUpdateOrder(selectedOrder.id, {
                  status: 'Dikirim',
                  shippingMethod: deliveryMethod === 'Kargo Luar Kota' ? 'Kargo Luar Kota' : 'Antar Lokal',
                  driverName: driverName.trim() || 'Bang Rizal',
                  driverVehicle: deliveryMethod,
                  estimatedTime: 'Sedang dalam perjalanan',
                });
                setSelectedOrderId(null);
              }}
              title={paymentPending ? 'Menunggu pembayaran BRI disetujui' : undefined}
              className="w-full py-3 rounded-2xl bg-pakujang-btn text-white text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Save className="w-4 h-4" />
              Simpan Pengantar & Update ke Dikirim
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col pb-6">
      <div className="bg-pakujang-header px-5 pt-5 pb-7 rounded-b-[32px] text-white">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center"><ArrowLeft className="w-5 h-5" /></button>
          <div>
            <h1 className="text-xl font-extrabold">
              {mode === 'returns' ? 'ACC Retur & Komplain' : 'Pesanan & Produksi'}
            </h1>
            <p className="text-xs text-lime-100 mt-0.5">
              {mode === 'returns'
                ? 'Periksa dan putuskan pengajuan retur pembeli'
                : 'Kelola pesanan, produksi, dan pengantar'}
            </p>
          </div>
        </div>
        {mode === 'orders' && (
          <div className="grid grid-cols-2 gap-1.5 mt-4 p-1 bg-white/10 rounded-2xl">
            {[
              ['incoming', 'Pesanan Masuk'],
              ['production', 'Antrean Produksi'],
            ].map(([id, label]) => (
              <button key={id} onClick={() => setSection(id as OrderSection)} className={`py-2 rounded-xl text-[10px] font-bold transition ${activeSection === id ? 'bg-white text-emerald-900 shadow-sm' : 'text-white'}`}>
                {label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="px-5 mt-4 space-y-3">
        {activeSection === 'incoming' && hiddenOwnerOrdersCount > 0 && (
          <button
            type="button"
            onClick={() => setShowHiddenOrders((visible) => !visible)}
            className="w-full py-2.5 rounded-xl bg-white border border-emerald-100 text-emerald-800 text-xs font-bold card-shadow"
          >
            {showHiddenOrders
              ? 'Sembunyikan pesanan yang diarsipkan'
              : `Lihat ${hiddenOwnerOrdersCount} pesanan yang diarsipkan`}
          </button>
        )}
        {activeSection === 'incoming' && orders
          .filter((order) => showHiddenOrders || !order.hiddenFromOwner)
          .map((order, index) => {
          const paymentPending = !isBriPaymentApproved(order);
          const paymentHoldLabel = getPaymentHoldLabel(order);
          const orderStatusLabel = order.cancelled
            ? 'Dibatalkan'
            : paymentHoldLabel ||
              (index === 0 && order.status !== 'Sampai' ? 'Urgent' : statusLabel(order.status));
          return (
          <div
            key={order.id}
            className={`w-full bg-white rounded-[20px] p-4 card-shadow border space-y-3 ${
              order.hiddenFromOwner ? 'border-dashed border-amber-200' : 'border-emerald-50'
            }`}
          >
            <div className="flex justify-between gap-2">
              <div>
                <p className="text-xs font-extrabold text-emerald-700">#{order.id}</p>
                <p className="text-sm font-extrabold text-[#1E293B] mt-0.5">{order.buyerName}</p>
                <p className="text-[11px] text-slate-500">{order.city} • {order.items.length} jenis barang</p>
                {order.driverName && (
                  <p className="text-[10px] font-bold text-emerald-700 mt-0.5">
                    Pengantar: {order.driverName}
                  </p>
                )}
              </div>
              <div className="flex flex-col items-end gap-2">
                <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                  order.cancelled || (!paymentHoldLabel && index === 0 && order.status !== 'Sampai')
                    ? 'bg-red-100 text-red-700'
                    : order.status === 'Sampai' && !paymentHoldLabel
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-800'
                }`}>
                  {orderStatusLabel}
                </span>
                <div className="flex items-center gap-1">
                  <span className="text-xs font-extrabold">{formatRupiah(order.total)}</span>
                  {(order.cancelled || order.status === 'Sampai') &&
                    order.returnRequest?.status !== 'Menunggu ACC Pemilik' && (
                      <button
                        type="button"
                        onClick={() => setVisibilityTarget(order)}
                        aria-label={
                          order.hiddenFromOwner
                            ? `Tampilkan kembali pesanan ${order.id}`
                            : `Hapus pesanan ${order.id} dari daftar pemilik`
                        }
                        title={order.hiddenFromOwner ? 'Tampilkan kembali' : 'Hapus dari daftar'}
                        className={`w-8 h-8 rounded-lg flex items-center justify-center transition active:scale-95 ${
                          order.hiddenFromOwner
                            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : 'bg-red-50 text-red-600 hover:bg-red-100'
                        }`}
                      >
                        {order.hiddenFromOwner ? (
                          <Eye className="w-4 h-4" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                    )}
                </div>
              </div>
            </div>
            {!order.cancelled && (
              <div className="grid grid-cols-4 gap-1.5">
                {(['Diproses', 'Dikemas', 'Dikirim', 'Sampai'] as OrderStatus[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    disabled={paymentPending}
                    onClick={() =>
                      onUpdateOrder(order.id, {
                        status: st,
                        ...(st === 'Sampai'
                          ? { deliveredAt: order.deliveredAt || Date.now() }
                          : {}),
                      })
                    }
                    title={
                      paymentPending
                        ? 'Menunggu pembayaran BRI disetujui'
                        : undefined
                    }
                    className={`py-1.5 rounded-lg text-[9px] font-bold border transition disabled:opacity-40 disabled:cursor-not-allowed ${
                      order.status === st
                        ? 'bg-pakujang-btn border-transparent text-white shadow-xs'
                        : 'border-slate-200 text-slate-600 hover:border-emerald-300'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            )}
            {paymentPending && !order.cancelled && (
              <p className="text-[10px] font-semibold text-amber-800">
                {order.paymentStatus === 'Menunggu Verifikasi'
                  ? 'Menunggu ACC bukti pembayaran sebelum pesanan mulai diproses.'
                  : 'Menunggu pembayaran sebelum pesanan mulai diproses.'}
              </p>
            )}
            <div className="pt-2.5 border-t border-slate-100 flex justify-between items-center">
              <span className="text-[11px] text-slate-500">
                {order.shippingMethod} •{' '}
                {order.paymentStatus === 'Sudah Bayar'
                  ? 'Lunas / Terverifikasi'
                  : order.paymentStatus === 'Menunggu Verifikasi'
                  ? 'Bukti transfer menunggu ACC'
                  : order.paymentMethod === 'COD'
                  ? 'COD (Bayar Saat Terima)'
                  : 'Belum Bayar'}
              </span>
              <button
                type="button"
                onClick={() => openDetail(order)}
                className="text-[11px] font-bold text-emerald-700 flex items-center gap-1 hover:underline"
              >
                Atur Pengantar & Detail <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          );
        })}

        {activeSection === 'production' && (
          <>
            <div className="grid grid-cols-2 gap-2.5">
              {Object.entries(productionUnits).map(([name, count]) => (
                <div key={name} className="bg-white rounded-2xl p-3.5 card-shadow">
                  <p className="text-[10px] text-slate-500 font-semibold">{name}</p>
                  <p className="text-xl font-extrabold text-emerald-800 mt-1">{count} <span className="text-[10px] text-slate-500">unit</span></p>
                </div>
              ))}
            </div>
            <h2 className="text-xs font-extrabold uppercase tracking-wide pt-2">Prioritas Produksi</h2>
            {pendingBriOrderCount > 0 && (
              <p className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-[10px] font-semibold text-amber-900">
                {pendingBriOrderCount} pesanan BRI menunggu pembayaran atau ACC pemilik dan belum masuk antrean produksi.
              </p>
            )}
            {orders
              .filter(
                (order) =>
                  order.status !== 'Sampai' &&
                  !order.cancelled &&
                  isBriPaymentApproved(order)
              )
              .flatMap((order) =>
              order.items.map((item, index) => {
                const id = `${order.id}-${item.productId}-${index}`;
                const ready = productionReady.includes(id);
                return (
                  <div key={id} className="bg-white rounded-[20px] p-3.5 card-shadow flex items-center gap-3">
                    <img src={item.image} alt="" className="w-14 h-14 rounded-xl object-cover" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-extrabold truncate">{item.productName}</p>
                      <p className="text-[10px] text-slate-500">#{order.id} • {item.quantity} unit • {order.city}</p>
                      <span className={`inline-flex mt-1.5 text-[10px] font-bold px-2 py-1 rounded-full ${ready ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                        {ready ? 'Siap Kirim' : 'Dalam Perakitan'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setProductionReady((prev) => ready ? prev.filter((x) => x !== id) : [...prev, id]);
                        onUpdateOrder(order.id, { status: ready ? 'Diproses' : 'Dikemas' });
                      }}
                      className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center"
                    >
                      {ready ? <CheckCircle2 className="w-5 h-5" /> : <Hammer className="w-5 h-5" />}
                    </button>
                  </div>
                );
              })
            )}
          </>
        )}

        {activeSection === 'returns' && (
          <>
            {orders.filter((o) => o.returnRequest).length === 0 && (
              <div className="bg-white rounded-[22px] p-8 text-center card-shadow">
                <RotateCcw className="w-8 h-8 text-emerald-700 mx-auto" />
                <p className="text-sm font-bold mt-2">Belum ada pengajuan retur</p>
              </div>
            )}
            {orders.filter((o) => o.returnRequest).map((order) => (
              <div id={`owner-return-${order.id}`} key={order.id} className="bg-white rounded-[22px] p-4 card-shadow space-y-3">
                <div className="flex justify-between">
                  <div>
                    <p className="text-xs font-extrabold text-emerald-700">Retur #{order.id}</p>
                    <p className="text-sm font-extrabold">{order.buyerName}</p>
                    <p className="text-[10px] text-slate-500">{order.city} • {order.items[0]?.productName}</p>
                  </div>
                  <span className={`h-fit text-[9px] font-bold px-2 py-1 rounded-full ${order.returnRequest?.status === 'Menunggu ACC Pemilik' ? 'bg-amber-100 text-amber-800' : order.returnRequest?.status === 'Ditolak Pemilik' ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-800'}`}>
                    {order.returnRequest?.status}
                  </span>
                </div>
                <div className="flex gap-3 bg-[#F4F9F4] rounded-2xl p-3">
                  <button onClick={() => setProofPhoto(order.returnRequest!.photoUrl)} className="relative shrink-0">
                    <img src={order.returnRequest?.photoUrl} alt="Bukti kerusakan" className="w-20 h-20 rounded-xl object-cover border border-emerald-200" />
                    <span className="absolute inset-0 rounded-xl bg-black/20 text-white flex items-center justify-center"><Eye className="w-5 h-5" /></span>
                  </button>
                  <div>
                    <p className="text-[10px] font-bold text-slate-500">Alasan Pembeli</p>
                    <p className="text-xs text-slate-700 leading-relaxed mt-1">“{order.returnRequest?.reason}”</p>
                  </div>
                </div>
                {order.returnRequest?.status === 'Menunggu ACC Pemilik' && (
                  <div className="space-y-2.5 border-t border-emerald-100 pt-3">
                    <div>
                      <label className="text-[11px] font-bold text-slate-600 block mb-1">Atur Pengembalian Lewat Apa</label>
                      <select value={returnMethod} onChange={(e) => setReturnMethod(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold">
                        <option>Kurir Lokal Pak Ujang</option>
                        <option>Kargo Ekspedisi</option>
                        <option>Tukar di Tempat</option>
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input value={returnDriver} onChange={(e) => setReturnDriver(e.target.value)} placeholder="Nama Pengantar Retur" className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs" />
                      <input value={returnPhone} onChange={(e) => setReturnPhone(e.target.value)} placeholder="Nomor HP Pengantar" className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs" />
                    </div>
                    <textarea value={resolutionNote} onChange={(e) => setResolutionNote(e.target.value)} rows={2} placeholder="Catatan penyelesaian" className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs" />
                    <div className="grid grid-cols-[1fr_1.5fr] gap-2">
                      <button onClick={() => onRejectReturn(order.id, resolutionNote)} className="py-3 rounded-xl border border-red-300 text-red-600 text-xs font-bold">Tolak</button>
                      <button onClick={() => onApproveReturn(order.id, returnDriver, returnPhone, returnMethod, resolutionNote)} className="py-3 rounded-xl bg-pakujang-btn text-white text-xs font-bold">ACC / Setujui Retur</button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </>
        )}
      </div>

      {visibilityTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-3">
          <div className="w-full max-w-[380px] bg-white rounded-[26px] p-5 shadow-2xl space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold text-[#1E293B]">
                  {visibilityTarget.hiddenFromOwner
                    ? 'Tampilkan kembali pesanan?'
                    : 'Hapus dari daftar pesanan?'}
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Pesanan #{visibilityTarget.id} sudah selesai atau dibatalkan.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setVisibilityTarget(null)}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center"
                aria-label="Tutup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed bg-[#F4F9F4] p-3 rounded-xl border border-emerald-100">
              {visibilityTarget.hiddenFromOwner
                ? 'Pesanan akan muncul kembali di daftar pemilik.'
                : 'Pesanan hanya disembunyikan dari daftar pemilik. Data transaksi tetap ada di laporan dan tetap terlihat di akun pembeli.'}
            </p>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setVisibilityTarget(null)}
                className="py-3 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onSetOrderHidden(
                    visibilityTarget.id,
                    !visibilityTarget.hiddenFromOwner
                  );
                  setVisibilityTarget(null);
                }}
                className="py-3 rounded-xl bg-red-600 text-white text-xs font-bold shadow-sm"
              >
                {visibilityTarget.hiddenFromOwner ? 'Tampilkan' : 'Hapus dari Daftar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {proofPhoto && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-5" onClick={() => setProofPhoto(null)}>
          <button className="absolute top-6 right-6 w-10 h-10 rounded-full bg-white text-slate-800 flex items-center justify-center"><X className="w-5 h-5" /></button>
          <img src={proofPhoto} alt="Pratinjau bukti pesanan" className="max-w-full max-h-[75vh] rounded-3xl object-contain" />
        </div>
      )}
    </div>
  );
};
