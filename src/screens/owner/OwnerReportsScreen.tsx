import React, { useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  FileText,
  MapPin,
  PackageCheck,
  Printer,
  RotateCcw,
  ShoppingBag,
} from 'lucide-react';
import { Order, Product } from '../../types';
import { formatRupiah } from '../../utils/format';
import { downloadSalesReportPdf } from '../../utils/pdfReport';

interface OwnerReportsScreenProps {
  orders: Order[];
  products: Product[];
  onDownload: (fileName: string) => void;
  onBack: () => void;
}

type ReportSubView =
  | { type: 'main' }
  | { type: 'completed' }
  | { type: 'units' }
  | { type: 'returns' }
  | { type: 'transaction'; order: Order }
  | { type: 'printPreview' };

const chartByPeriod = {
  Harian: [
    ['08', 35], ['10', 58], ['12', 42], ['14', 78], ['16', 92], ['18', 66],
  ],
  Mingguan: [
    ['Sen', 48], ['Sel', 62], ['Rab', 55], ['Kam', 78], ['Jum', 84], ['Sab', 95], ['Min', 70],
  ],
  Bulanan: [
    ['W1', 52], ['W2', 75], ['W3', 65], ['W4', 94],
  ],
};

export const OwnerReportsScreen: React.FC<OwnerReportsScreenProps> = ({
  orders,
  products,
  onDownload,
  onBack,
}) => {
  const [period, setPeriod] = useState<'Harian' | 'Mingguan' | 'Bulanan'>('Bulanan');
  const [subView, setSubView] = useState<ReportSubView>({ type: 'main' });

  const revenue = period === 'Harian' ? 850000 : period === 'Mingguan' ? 3275000 : 8450000;
  const completedOrders = orders.filter((o) => o.status === 'Sampai');
  const totalUnits = orders.reduce(
    (sum, o) => sum + o.items.reduce((s, i) => s + i.quantity, 0),
    0
  );
  const returnOrders = orders.filter((o) => Boolean(o.returnRequest));

  const copyLink = async (link: string) => {
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      // ignore clipboard restriction in preview
    }
  };

  const handleGenerateRealPdf = () => {
    const fileName = downloadSalesReportPdf({
      period,
      revenue,
      orders,
      products,
    });
    onDownload(fileName);
  };

  // 1a. Drill-Down: Pesanan Selesai
  if (subView.type === 'completed') {
    return (
      <div className="flex-1 flex flex-col pb-8">
        <div className="bg-pakujang-header px-5 pt-5 pb-6 rounded-b-[32px] text-white flex items-center gap-3">
          <button
            onClick={() => setSubView({ type: 'main' })}
            className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-lg font-extrabold">Pesanan Selesai</h1>
            <p className="text-xs text-lime-100">{completedOrders.length} pesanan telah diterima pembeli</p>
          </div>
        </div>

        <div className="px-5 mt-4 space-y-2.5">
          {completedOrders.length === 0 ? (
            <div className="bg-white rounded-2xl p-6 text-center card-shadow text-xs text-slate-500">
              Belum ada pesanan yang selesai.
            </div>
          ) : (
            completedOrders.map((order) => {
              const buyerUnits = order.items.reduce((s, i) => s + i.quantity, 0);
              return (
                <button
                  key={order.id}
                  onClick={() => setSubView({ type: 'transaction', order })}
                  className="w-full bg-white rounded-2xl p-3.5 card-shadow text-left flex items-center justify-between gap-3 border border-emerald-50"
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-emerald-700">#{order.id} • {order.createdAt}</p>
                    <p className="text-sm font-extrabold text-[#1E293B] truncate">{order.buyerName}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Membeli {buyerUnits} unit • {order.city}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-extrabold text-emerald-800">{formatRupiah(order.total)}</p>
                    <span className="inline-block mt-1 text-[9px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                      Sampai
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    );
  }

  // 1b. Drill-Down: Total Unit Terjual
  if (subView.type === 'units') {
    return (
      <div className="flex-1 flex flex-col pb-8">
        <div className="bg-pakujang-header px-5 pt-5 pb-6 rounded-b-[32px] text-white flex items-center gap-3">
          <button
            onClick={() => setSubView({ type: 'main' })}
            className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-lg font-extrabold">Rincian Unit Terjual</h1>
            <p className="text-xs text-lime-100">Total {totalUnits} unit dikelompokkan per pembeli & barang</p>
          </div>
        </div>

        <div className="px-5 mt-4 space-y-2.5">
          {orders.map((order) => {
            const orderUnitCount = order.items.reduce((s, i) => s + i.quantity, 0);
            return (
              <div key={order.id} className="bg-white rounded-2xl p-3.5 card-shadow space-y-2 border border-emerald-50">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <div>
                    <p className="text-xs font-extrabold text-[#1E293B]">{order.buyerName}</p>
                    <p className="text-[10px] text-slate-500">#{order.id} • {order.city}</p>
                  </div>
                  <span className="text-[11px] font-extrabold bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-full">
                    {orderUnitCount} unit
                  </span>
                </div>
                <div className="space-y-1.5">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between text-xs">
                      <span className="text-slate-700">
                        {item.productName} <span className="text-slate-400">({item.variantLabel})</span>
                      </span>
                      <span className="font-bold text-emerald-800">{item.quantity} unit</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // 1c. Drill-Down: Retur Diproses
  if (subView.type === 'returns') {
    return (
      <div className="flex-1 flex flex-col pb-8">
        <div className="bg-pakujang-header px-5 pt-5 pb-6 rounded-b-[32px] text-white flex items-center gap-3">
          <button
            onClick={() => setSubView({ type: 'main' })}
            className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-lg font-extrabold">Daftar Retur Diproses</h1>
            <p className="text-xs text-lime-100">{returnOrders.length} pengajuan retur pembeli</p>
          </div>
        </div>

        <div className="px-5 mt-4 space-y-2.5">
          {returnOrders.length === 0 ? (
            <div className="bg-white rounded-2xl p-6 text-center card-shadow text-xs text-slate-500">
              Belum ada pengajuan retur dari pembeli.
            </div>
          ) : (
            returnOrders.map((order) => (
              <button
                key={order.id}
                onClick={() => setSubView({ type: 'transaction', order })}
                className="w-full bg-white rounded-2xl p-3.5 card-shadow text-left space-y-2 border border-emerald-50"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold text-emerald-700">Retur #{order.id}</p>
                    <p className="text-sm font-extrabold text-[#1E293B]">{order.buyerName}</p>
                  </div>
                  <span
                    className={`text-[9px] font-bold px-2 py-1 rounded-full shrink-0 ${
                      order.returnRequest?.status === 'Menunggu ACC Pemilik'
                        ? 'bg-amber-100 text-amber-800'
                        : order.returnRequest?.status === 'Ditolak Pemilik'
                        ? 'bg-red-100 text-red-700'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {order.returnRequest?.status}
                  </span>
                </div>
                <p className="text-xs text-slate-600">“{order.returnRequest?.reason}”</p>
                {order.returnRequest?.courierName && (
                  <p className="text-[10px] font-bold text-emerald-700">
                    Kurir: {order.returnRequest.courierName} ({order.returnRequest.courierPhone})
                  </p>
                )}
              </button>
            ))
          )}
        </div>
      </div>
    );
  }

  // 2. Detail Transaksi
  if (subView.type === 'transaction') {
    const { order } = subView;
    const sharelockUrl =
      order.buyerSharelock ||
      `https://maps.google.com/?q=${encodeURIComponent(`${order.address}, ${order.city}`)}`;

    return (
      <div className="flex-1 flex flex-col pb-8">
        <div className="bg-pakujang-header px-5 pt-5 pb-6 rounded-b-[32px] text-white flex items-center gap-3">
          <button
            onClick={() => setSubView({ type: 'main' })}
            className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-lg font-extrabold">Detail Transaksi #{order.id}</h1>
            <p className="text-xs text-lime-100">{order.createdAt} • {order.paymentMethod}</p>
          </div>
        </div>

        <div className="px-5 mt-4 space-y-3">
          {/* Buyer & Payment */}
          <div className="bg-white rounded-2xl p-4 card-shadow space-y-2 text-xs">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[10px] text-slate-500">Pembeli</p>
                <p className="text-sm font-extrabold text-[#1E293B]">{order.buyerName}</p>
                <p className="text-xs font-semibold text-emerald-700">{order.buyerPhone}</p>
              </div>
              <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-full">
                {order.paymentStatus}
              </span>
            </div>
            <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2">
              <div>
                <p className="text-[10px] text-slate-500">Tanggal & Waktu</p>
                <p className="font-bold text-slate-800">{order.createdAt}</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500">Metode Bayar</p>
                <p className="font-bold text-slate-800">{order.paymentMethod}</p>
              </div>
            </div>
          </div>

          {/* Delivery Address + Mini Map + Sharelock */}
          <div className="bg-white rounded-2xl p-4 card-shadow space-y-2.5">
            <div className="flex items-start gap-2 text-xs text-slate-700">
              <MapPin className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-[#1E293B]">Alamat Pengiriman ({order.city})</p>
                <p className="text-[11px] text-slate-600 mt-0.5">{order.address}</p>
              </div>
            </div>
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
            </div>
            <p className="text-[10px] text-slate-500 truncate">{sharelockUrl}</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => window.open(sharelockUrl, '_blank')}
                className="py-2 rounded-xl bg-pakujang-btn text-white text-[10px] font-bold flex items-center justify-center gap-1"
              >
                <ExternalLink className="w-3 h-3" /> Buka Rute Maps
              </button>
              <button
                onClick={() => copyLink(sharelockUrl)}
                className="py-2 rounded-xl border border-emerald-200 text-emerald-800 text-[10px] font-bold flex items-center justify-center gap-1"
              >
                <Copy className="w-3 h-3" /> Salin Link
              </button>
            </div>
          </div>

          {/* Items & Multi-Tier Pricing Breakdown */}
          <div className="bg-white rounded-2xl p-4 card-shadow space-y-2.5">
            <h2 className="text-xs font-extrabold uppercase tracking-wide">
              Rincian Barang & Harga
            </h2>
            {order.items.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between gap-2 text-xs pb-2 border-b border-slate-100 last:border-0 last:pb-0">
                <div className="min-w-0">
                  <p className="font-bold text-[#1E293B] truncate">{item.productName}</p>
                  <p className="text-[10px] text-slate-500">
                    {item.quantity} unit × {formatRupiah(item.unitPrice)} • {item.variantLabel}
                  </p>
                </div>
                <span className="font-extrabold text-emerald-800 shrink-0">
                  {formatRupiah(item.unitPrice * item.quantity)}
                </span>
              </div>
            ))}
            <div className="pt-2 border-t border-dashed border-emerald-200 space-y-1 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal Produk</span>
                <span className="font-bold">{formatRupiah(order.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Ongkir ({order.shippingMethod})</span>
                <span className="font-bold">{formatRupiah(order.shippingCost)}</span>
              </div>
              <div className="flex justify-between text-sm font-extrabold text-emerald-900 pt-1">
                <span>Total Pembayaran</span>
                <span>{formatRupiah(order.total)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 4. In-App Report Preview & Print View
  if (subView.type === 'printPreview') {
    const printedTimestamp = new Date().toLocaleString('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    return (
      <div className="flex-1 flex flex-col pb-8 print:pb-0 print:bg-white">
        <div className="print:hidden bg-pakujang-header px-5 pt-5 pb-6 rounded-b-[32px] text-white flex items-center gap-3">
          <button
            onClick={() => setSubView({ type: 'main' })}
            className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-lg font-extrabold">Pratinjau & Cetak Laporan</h1>
            <p className="text-xs text-lime-100">Periode {period} • Siap unduh atau cetak</p>
          </div>
        </div>

        <div className="px-5 mt-4 space-y-3.5 print:px-0 print:mt-0 print:space-y-4">
          <div className="bg-white rounded-[22px] p-4 card-shadow border border-emerald-100 space-y-3 print:rounded-none print:shadow-none print:border-none print:p-0">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <p className="text-xs font-extrabold text-emerald-800 uppercase">
                  UMKM ALAT TANGKAP IKAN PAK UJANG
                </p>
                <p className="text-sm font-extrabold text-[#1E293B] mt-0.5">
                  Laporan Penjualan ({period})
                </p>
                <p className="text-[10px] text-slate-500">Jl. Harapan, Marpoyan Damai, Pekanbaru</p>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  Dicetak: {printedTimestamp} WIB
                </p>
              </div>
              <FileText className="w-6 h-6 text-emerald-700 print:hidden" />
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-[#F4F9F4] rounded-xl p-2.5">
                <p className="text-[10px] text-slate-500">Total Pendapatan</p>
                <p className="font-extrabold text-emerald-900">{formatRupiah(revenue)}</p>
              </div>
              <div className="bg-[#F4F9F4] rounded-xl p-2.5">
                <p className="text-[10px] text-slate-500">Pesanan Selesai</p>
                <p className="font-extrabold text-emerald-900">{completedOrders.length} pesanan</p>
              </div>
              <div className="bg-[#F4F9F4] rounded-xl p-2.5">
                <p className="text-[10px] text-slate-500">Unit Terjual</p>
                <p className="font-extrabold text-emerald-900">{totalUnits} unit</p>
              </div>
              <div className="bg-[#F4F9F4] rounded-xl p-2.5">
                <p className="text-[10px] text-slate-500">Retur Diproses</p>
                <p className="font-extrabold text-emerald-900">{returnOrders.length} retur</p>
              </div>
            </div>

            <div className="space-y-1.5 pt-1">
              <p className="text-[10px] font-extrabold text-slate-600 uppercase">
                Rincian Transaksi
              </p>
              {orders.map((o) => (
                <div
                  key={o.id}
                  className="flex items-start justify-between gap-2 text-[11px] py-2 border-b border-slate-100 last:border-0"
                >
                  <div className="min-w-0 pr-2">
                    <p className="font-bold text-slate-800">
                      #{o.id} • {o.buyerName}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {o.items.map((it) => `${it.quantity}x ${it.productName}`).join(', ')}
                    </p>
                  </div>
                  <span className="font-bold text-emerald-900 shrink-0">
                    {formatRupiah(o.total)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="print:hidden grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleGenerateRealPdf}
              className="py-3.5 rounded-2xl border-2 border-emerald-700 text-emerald-800 text-xs font-bold flex items-center justify-center gap-1.5 bg-white"
            >
              <Download className="w-4 h-4" />
              Unduh PDF
            </button>
            <button
              type="button"
              onClick={() => {
                window.print?.();
              }}
              className="py-3.5 rounded-2xl bg-pakujang-btn text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md"
            >
              <Printer className="w-4 h-4" />
              Cetak Laporan
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Main Reports View
  return (
    <div className="flex-1 flex flex-col pb-8">
      <div className="bg-pakujang-header px-5 pt-5 pb-7 rounded-b-[32px] text-white">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl font-extrabold">Ringkasan Laporan</h1>
            <p className="text-xs text-lime-100 mt-0.5">Pantau omzet dan aktivitas usaha Pak Ujang</p>
          </div>
        </div>
        <div className="flex gap-2 mt-4">
          {(['Harian', 'Mingguan', 'Bulanan'] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`flex-1 py-2 rounded-xl text-xs font-bold ${
                period === p ? 'bg-white text-emerald-900 shadow-sm' : 'bg-white/15 text-white'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      <div className="px-5 mt-4 space-y-4">
        <div className="bg-[#14532D] text-white rounded-[24px] p-5 shadow-lg">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs text-lime-100">Total Pendapatan {period}</p>
              <p className="text-[28px] font-extrabold mt-1">{formatRupiah(revenue)}</p>
              <p className="text-[10px] text-lime-200 mt-1">{orders.length} transaksi tercatat • +12,4%</p>
            </div>
            <BarChart3 className="w-8 h-8 text-lime-300" />
          </div>
          <div className="flex items-end gap-2 h-28 mt-5">
            {chartByPeriod[period].map(([label, height]) => (
              <div key={label} className="flex-1 flex flex-col items-center justify-end gap-1 h-full">
                <div className="w-full max-w-8 bg-white/15 rounded-t-lg flex items-end h-[88px] overflow-hidden">
                  <div
                    className="w-full bg-gradient-to-t from-emerald-400 to-lime-300 rounded-t-lg transition-all"
                    style={{ height: `${height}%` }}
                  />
                </div>
                <span className="text-[9px] font-semibold text-lime-100">{label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Interactive Drill-Down Metric Cards */}
        <div className="grid grid-cols-3 gap-2.5">
          {[
            {
              label: 'Pesanan Selesai',
              value: completedOrders.length,
              Icon: PackageCheck,
              onClick: () => setSubView({ type: 'completed' }),
            },
            {
              label: 'Total Unit Terjual',
              value: totalUnits,
              Icon: ShoppingBag,
              onClick: () => setSubView({ type: 'units' }),
            },
            {
              label: 'Retur Diproses',
              value: returnOrders.length,
              Icon: RotateCcw,
              onClick: () => setSubView({ type: 'returns' }),
            },
          ].map(({ label, value, Icon, onClick }) => (
            <button
              key={label}
              onClick={onClick}
              className="bg-white rounded-2xl p-3 card-shadow text-center border border-emerald-50 hover:border-emerald-300 active:scale-[0.98] transition"
            >
              <Icon className="w-4 h-4 text-emerald-700 mx-auto mb-1" />
              <p className="text-lg font-extrabold text-[#1E293B]">{value}</p>
              <p className="text-[9px] text-slate-500 font-semibold leading-tight">{label}</p>
            </button>
          ))}
        </div>

        {/* Clickable Transaction History */}
        <div className="bg-white rounded-[22px] p-4 card-shadow">
          <div className="flex justify-between mb-3">
            <h2 className="text-xs font-extrabold uppercase tracking-wide">Riwayat Transaksi</h2>
            <span className="text-[10px] text-emerald-700 font-bold">{products.length} produk aktif</span>
          </div>
          <div className="space-y-2.5">
            {orders.map((order) => (
              <button
                key={order.id}
                onClick={() => setSubView({ type: 'transaction', order })}
                className="w-full flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100 last:border-0 last:pb-0 text-left hover:bg-[#F4F9F4] rounded-xl p-1.5 -mx-1.5 transition"
              >
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                  <ShoppingBag className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-extrabold truncate">#{order.id} • {order.buyerName}</p>
                  <p className="text-[10px] text-slate-500">{order.createdAt} • {order.paymentMethod}</p>
                </div>
                <div className="text-right shrink-0 flex items-center gap-1.5">
                  <div>
                    <p className="text-xs font-extrabold text-emerald-800">{formatRupiah(order.total)}</p>
                    <p className="text-[9px] text-slate-500">{order.status}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <button
            type="button"
            onClick={handleGenerateRealPdf}
            className="w-full py-3.5 rounded-2xl bg-pakujang-btn text-white text-sm font-bold shadow-lg flex items-center justify-center gap-2 active:scale-[0.99] transition"
          >
            <Download className="w-4 h-4" />
            Unduh PDF / Cetak Laporan
          </button>
          <button
            type="button"
            onClick={() => setSubView({ type: 'printPreview' })}
            className="w-full py-2.5 rounded-2xl bg-white border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-emerald-50 transition"
          >
            <FileText className="w-3.5 h-3.5" />
            Pratinjau & Cetak di Aplikasi
          </button>
        </div>
      </div>
    </div>
  );
};
