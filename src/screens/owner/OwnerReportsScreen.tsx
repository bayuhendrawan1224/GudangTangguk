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
  Eye,
  RotateCcw,
  ShoppingBag,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Order, Product } from '../../types';
import { formatOrderDate, formatRupiah, getOrderCreatedDate } from '../../utils/format';
import { downloadSalesReportPdf } from '../../utils/pdfReport';

interface OwnerReportsScreenProps {
  orders: Order[];
  products: Product[];
  onDownload: (fileName: string) => void;
  onError: (message: string) => void;
  onBack: () => void;
}

type ReportSubView =
  | { type: 'main' }
  | { type: 'completed' }
  | { type: 'units' }
  | { type: 'returns' }
  | { type: 'transaction'; order: Order }
  | { type: 'reportPreview' }
  | { type: 'reportFull' };

function getOrderDate(order: Order): Date {
  return getOrderCreatedDate(order);
}

export const OwnerReportsScreen: React.FC<OwnerReportsScreenProps> = ({
  orders,
  products,
  onDownload,
  onError,
  onBack,
}) => {
  const [period, setPeriod] = useState<'Harian' | 'Mingguan' | 'Bulanan'>('Bulanan');
  const [subView, setSubView] = useState<ReportSubView>({ type: 'main' });
  const [pdfAction, setPdfAction] = useState(false);
  const [reportZoom, setReportZoom] = useState(0.7);

  const now = new Date();
  const activeOrders = orders.filter((o) => !o.cancelled);
  const periodOrders = activeOrders.filter((order) => {
    const d = getOrderDate(order);
    const diffMs = now.getTime() - d.getTime();
    if (period === 'Harian') {
      return (
        d.getFullYear() === now.getFullYear() &&
        d.getMonth() === now.getMonth() &&
        d.getDate() === now.getDate()
      );
    }
    if (period === 'Mingguan') {
      return diffMs <= 7 * 24 * 60 * 60 * 1000;
    }
    return diffMs <= 31 * 24 * 60 * 60 * 1000;
  });

  const revenue = periodOrders.reduce((sum, o) => sum + o.total, 0);
  const chartBars: [string, number][] = (() => {
    const buckets: { label: string; total: number }[] =
      period === 'Harian'
        ? [
            { label: '08', total: 0 },
            { label: '10', total: 0 },
            { label: '12', total: 0 },
            { label: '14', total: 0 },
            { label: '16', total: 0 },
            { label: '18', total: 0 },
          ]
        : period === 'Mingguan'
        ? [
            { label: 'Sen', total: 0 },
            { label: 'Sel', total: 0 },
            { label: 'Rab', total: 0 },
            { label: 'Kam', total: 0 },
            { label: 'Jum', total: 0 },
            { label: 'Sab', total: 0 },
            { label: 'Min', total: 0 },
          ]
        : [
            { label: 'W1', total: 0 },
            { label: 'W2', total: 0 },
            { label: 'W3', total: 0 },
            { label: 'W4', total: 0 },
          ];

    for (const o of periodOrders) {
      const d = getOrderDate(o);
      if (period === 'Harian') {
        const idx = Math.min(5, Math.max(0, Math.floor((d.getHours() - 8) / 2)));
        buckets[idx].total += o.total;
      } else if (period === 'Mingguan') {
        const dayIdx = (d.getDay() + 6) % 7;
        buckets[dayIdx].total += o.total;
      } else {
        const weekIdx = Math.min(3, Math.floor((d.getDate() - 1) / 8));
        buckets[weekIdx].total += o.total;
      }
    }
    const maxTotal = Math.max(...buckets.map((b) => b.total), 1);
    return buckets.map((b) => [
      b.label,
      b.total === 0 ? 8 : Math.max(18, Math.round((b.total / maxTotal) * 100)),
    ]);
  })();

  const completedOrders = orders.filter((o) => o.status === 'Sampai' && !o.cancelled);
  const totalUnits = activeOrders.reduce(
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

  const reportInput = { period, revenue, orders, products };

  const handleGenerateRealPdf = async () => {
    setPdfAction(true);
    try {
      const fileName = await downloadSalesReportPdf(reportInput);
      onDownload(fileName);
    } catch (error) {
      onError(error instanceof Error ? error.message : 'PDF gagal disimpan.');
    } finally {
      setPdfAction(false);
    }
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

  // 4. In-App Report Preview
  if (subView.type === 'reportPreview') {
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
            <h1 className="text-lg font-extrabold">Hasil Laporan</h1>
            <p className="text-xs text-lime-100">Laporan penjualan periode {period}</p>
          </div>
        </div>

        <div className="px-5 mt-4 space-y-3.5 print:px-0 print:mt-0 print:space-y-4">
          <div className="bg-white rounded-[22px] p-4 card-shadow border border-emerald-100 space-y-3 print:rounded-none print:shadow-none print:border-none print:p-0">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <p className="text-xs font-extrabold text-emerald-800 uppercase">
                  UMKM ALAT TANGKAP IKAN F★TIH TANGGOK
                </p>
                <p className="text-sm font-extrabold text-[#1E293B] mt-0.5">
                  Laporan Penjualan ({period})
                </p>
                <p className="text-[10px] text-slate-500">Jl. Harapan, Marpoyan Damai, Pekanbaru</p>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  Dibuat: {printedTimestamp} WIB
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

          <div className="print:hidden">
            <button
              type="button"
              onClick={() => setSubView({ type: 'reportFull' })}
              className="w-full py-3.5 rounded-2xl bg-pakujang-btn text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md"
            >
              <Eye className="w-4 h-4" />
              Lihat Hasil Lengkap
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (subView.type === 'reportFull') {
    const reportTimestamp = new Date().toLocaleString('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    const reportProductSales = new Map<
      string,
      { name: string; quantity: number; subtotal: number }
    >();
    orders.forEach((order) => {
      if (order.cancelled) return;
      order.items.forEach((item) => {
        const existing = reportProductSales.get(item.productName);
        if (existing) {
          existing.quantity += item.quantity;
          existing.subtotal += item.unitPrice * item.quantity;
        } else {
          reportProductSales.set(item.productName, {
            name: item.productName,
            quantity: item.quantity,
            subtotal: item.unitPrice * item.quantity,
          });
        }
      });
    });

    return (
      <div className="flex-1 flex flex-col pb-6">
        <div className="print:hidden sticky top-0 z-10 bg-pakujang-header px-4 pt-4 pb-4 text-white shadow-md">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSubView({ type: 'reportPreview' })}
              aria-label="Kembali ke ringkasan laporan"
              className="w-9 h-9 shrink-0 rounded-full bg-white/15 flex items-center justify-center"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0 flex-1">
              <h1 className="text-base font-extrabold">Laporan Lengkap</h1>
              <p className="text-[11px] text-lime-100">Geser untuk melihat seluruh kolom</p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => setReportZoom((zoom) => Math.max(0.5, +(zoom - 0.1).toFixed(1)))}
                disabled={reportZoom <= 0.5}
                aria-label="Perkecil laporan"
                className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center disabled:opacity-40"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="w-10 text-center text-[10px] font-bold">
                {Math.round(reportZoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setReportZoom((zoom) => Math.min(1.5, +(zoom + 0.1).toFixed(1)))}
                disabled={reportZoom >= 1.5}
                aria-label="Perbesar laporan"
                className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center disabled:opacity-40"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="px-3 pt-3">
          <div className="overflow-auto rounded-xl border border-emerald-100 bg-slate-200 shadow-inner">
            <article
              style={{ zoom: reportZoom }}
              className="w-[794px] min-h-[1123px] bg-white px-10 py-9 text-slate-800 shadow-lg"
            >
              <header className="border-b-2 border-emerald-700 pb-4">
                <h2 className="text-[19px] font-extrabold text-emerald-900">
                  UMKM ALAT TANGKAP IKAN F★TIH TANGGOK
                </h2>
                <div className="mt-1 flex items-end justify-between gap-6">
                  <div>
                    <p className="text-[11px] text-slate-600">
                      Jl. Harapan, Marpoyan Damai, Pekanbaru - Riau
                    </p>
                    <p className="mt-1 text-[13px] font-bold text-emerald-800">
                      Ringkasan Laporan Penjualan - Periode {period}
                    </p>
                  </div>
                  <p className="shrink-0 text-right text-[9px] text-slate-500">
                    Dibuat: {reportTimestamp} WIB
                  </p>
                </div>
              </header>

              <section className="mt-5 grid grid-cols-4 gap-2.5">
                {[
                  { label: `Total Pendapatan (${period})`, value: formatRupiah(revenue) },
                  { label: 'Jumlah Transaksi', value: `${orders.length} transaksi` },
                  { label: 'Pesanan Selesai', value: `${completedOrders.length} pesanan` },
                  { label: 'Total Unit Terjual', value: `${totalUnits} unit` },
                ].map((metric) => (
                  <div
                    key={metric.label}
                    className="rounded-lg border border-emerald-200 bg-[#F4F9F4] px-3 py-2.5"
                  >
                    <p className="text-[9px] text-slate-600">{metric.label}</p>
                    <p className="mt-1 text-[12px] font-extrabold text-emerald-900">
                      {metric.value}
                    </p>
                  </div>
                ))}
              </section>

              <p className="mt-3 text-[10px] text-slate-600">
                Retur Diproses: {returnOrders.length} pengajuan
                <span className="mx-3 text-slate-300">|</span>
                Produk Aktif di Katalog: {products.filter((product) => product.isActive).length} produk
              </p>

              <section className="mt-5">
                <h3 className="mb-2 text-[13px] font-extrabold text-slate-800">
                  Rincian Transaksi Penjualan
                </h3>
                <table className="w-full table-fixed border-collapse text-[9px]">
                  <thead>
                    <tr className="bg-emerald-600 text-left text-white">
                      <th className="w-[12%] px-2 py-2">No. Order</th>
                      <th className="w-[12%] px-2 py-2">Tanggal</th>
                      <th className="w-[14%] px-2 py-2">Pembeli</th>
                      <th className="w-[14%] px-2 py-2">Kota Tujuan</th>
                      <th className="w-[6%] px-2 py-2">Unit</th>
                      <th className="w-[13%] px-2 py-2">Bayar</th>
                      <th className="w-[13%] px-2 py-2">Status</th>
                      <th className="w-[16%] px-2 py-2 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((order, index) => (
                      <tr
                        key={order.id}
                        className={index % 2 === 1 ? 'bg-slate-50' : 'bg-white'}
                      >
                        <td className="border-b border-slate-200 px-2 py-1.5 font-bold text-emerald-800">
                          #{order.id}
                        </td>
                        <td className="border-b border-slate-200 px-2 py-1.5">
                          {formatOrderDate(order)}
                        </td>
                        <td className="border-b border-slate-200 px-2 py-1.5">
                          {order.buyerName}
                        </td>
                        <td className="border-b border-slate-200 px-2 py-1.5">{order.city}</td>
                        <td className="border-b border-slate-200 px-2 py-1.5">
                          {order.items.reduce((sum, item) => sum + item.quantity, 0)}
                        </td>
                        <td className="border-b border-slate-200 px-2 py-1.5">
                          {order.paymentMethod}
                        </td>
                        <td className="border-b border-slate-200 px-2 py-1.5">
                          {order.cancelled ? 'Dibatalkan' : order.status}
                        </td>
                        <td className="border-b border-slate-200 px-2 py-1.5 text-right font-bold">
                          {formatRupiah(order.total)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>

              <section className="mt-6">
                <h3 className="mb-2 text-[13px] font-extrabold text-slate-800">
                  Ringkasan Penjualan per Produk
                </h3>
                <table className="w-full border-collapse text-[9px]">
                  <thead>
                    <tr className="bg-[#F4F9F4] text-left font-bold text-emerald-900">
                      <th className="px-2 py-2">Nama Produk</th>
                      <th className="w-[20%] px-2 py-2">Unit Terjual</th>
                      <th className="w-[30%] px-2 py-2 text-right">Subtotal Penjualan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Array.from(reportProductSales.values()).map((product) => (
                      <tr key={product.name}>
                        <td className="border-b border-slate-200 px-2 py-1.5">{product.name}</td>
                        <td className="border-b border-slate-200 px-2 py-1.5">
                          {product.quantity} unit
                        </td>
                        <td className="border-b border-slate-200 px-2 py-1.5 text-right font-bold">
                          {formatRupiah(product.subtotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>

              <footer className="mt-10 border-t border-slate-200 pt-2 text-[9px] text-slate-500">
                Dokumen resmi dibuat otomatis oleh aplikasi UMKM Alat Tangkap Ikan F★TIH TANGGOK.
              </footer>
            </article>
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
            <p className="text-xs text-lime-100 mt-0.5">Pantau omzet dan aktivitas usaha F★TIH TANGGOK</p>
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
              <p className="text-[10px] text-lime-200 mt-1">{periodOrders.length} transaksi aktif pada periode ini</p>
            </div>
            <BarChart3 className="w-8 h-8 text-lime-300" />
          </div>
          <div className="flex items-end gap-2 h-28 mt-5">
            {chartBars.map(([label, height]) => (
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

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleGenerateRealPdf}
            disabled={pdfAction}
            className="py-3.5 rounded-2xl border-2 border-emerald-700 bg-white text-emerald-800 text-xs font-bold shadow-sm flex items-center justify-center gap-1.5 disabled:opacity-60"
          >
            <Download className="w-4 h-4" />
            {pdfAction ? 'Menyimpan...' : 'Unduh PDF'}
          </button>
          <button
            type="button"
            onClick={() => setSubView({ type: 'reportPreview' })}
            className="py-3.5 rounded-2xl bg-pakujang-btn text-white text-xs font-bold shadow-lg flex items-center justify-center gap-1.5 hover:bg-emerald-800 active:scale-[0.97] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2"
          >
            <Eye className="w-4 h-4" />
            Lihat Hasil Laporan
          </button>
        </div>
      </div>
    </div>
  );
};
