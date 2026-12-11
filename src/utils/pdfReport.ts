import { Capacitor, registerPlugin } from '@capacitor/core';
import { jsPDF } from 'jspdf';
import { Order, Product } from '../types';
import { formatOrderDate, formatRupiah } from './format';

interface ReportPdfInput {
  period: 'Harian' | 'Mingguan' | 'Bulanan';
  revenue: number;
  orders: Order[];
  products: Product[];
}

interface NativeReportFilePlugin {
  downloadPdf(options: { fileName: string; pdfBase64: string }): Promise<{ uri: string }>;
  printPdf(options: { fileName: string; pdfBase64: string }): Promise<void>;
}

const NativeReportFile = registerPlugin<NativeReportFilePlugin>('ReportFile');

function createSalesReportPdf({
  period,
  revenue,
  orders,
  products,
}: ReportPdfInput): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;

  const completedOrders = orders.filter((o) => o.status === 'Sampai');
  const totalUnits = orders.reduce(
    (sum, o) => sum + o.items.reduce((s, i) => s + i.quantity, 0),
    0
  );
  const returnOrders = orders.filter((o) => Boolean(o.returnRequest));
  const printedAt = new Date().toLocaleString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  // Green Header Band
  doc.setFillColor(20, 83, 45);
  doc.rect(0, 0, pageWidth, 34, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('UMKM ALAT TANGKAP IKAN F★TIH TANGGOK', margin, 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(217, 249, 157);
  doc.text('Jl. Harapan, Marpoyan Damai, Pekanbaru • Riau', margin, 20.5);
  doc.text(`Ringkasan Laporan Penjualan — Periode ${period}`, margin, 26.5);

  doc.setFontSize(8.5);
  doc.setTextColor(255, 255, 255);
  doc.text(`Dicetak: ${printedAt} WIB`, pageWidth - margin, 26.5, { align: 'right' });

  let y = 44;

  // KPI Summary Boxes
  const kpis = [
    { label: `Total Pendapatan (${period})`, value: formatRupiah(revenue) },
    { label: 'Jumlah Transaksi', value: `${orders.length} transaksi` },
    { label: 'Pesanan Selesai', value: `${completedOrders.length} pesanan` },
    { label: 'Total Unit Terjual', value: `${totalUnits} unit` },
  ];

  const boxGap = 4;
  const boxW = (contentWidth - boxGap * 3) / 4;
  const boxH = 19;

  kpis.forEach((kpi, idx) => {
    const x = margin + idx * (boxW + boxGap);
    doc.setFillColor(244, 249, 244);
    doc.setDrawColor(187, 247, 208);
    doc.roundedRect(x, y, boxW, boxH, 2.5, 2.5, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text(kpi.label, x + 3, y + 6.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(20, 83, 45);
    doc.text(kpi.value, x + 3, y + 14.5);
  });

  y += boxH + 6;

  // Return & Catalog Quick Summary Line
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Retur Diproses: ${returnOrders.length} pengajuan   |   Produk Aktif di Katalog: ${
      products.filter((p) => p.isActive).length
    } produk`,
    margin,
    y
  );

  y += 8;

  // Section 1: Rincian Transaksi Penjualan
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(30, 41, 59);
  doc.text('Rincian Transaksi Penjualan', margin, y);
  y += 4;

  // Table Header
  doc.setFillColor(22, 163, 74);
  doc.rect(margin, y, contentWidth, 8, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);

  const colX = {
    id: margin + 2,
    date: margin + 21,
    buyer: margin + 39,
    city: margin + 72,
    units: margin + 103,
    pay: margin + 115,
    status: margin + 139,
    total: pageWidth - margin - 2,
  };

  doc.text('No. Order', colX.id, y + 5.3);
  doc.text('Tanggal', colX.date, y + 5.3);
  doc.text('Pembeli', colX.buyer, y + 5.3);
  doc.text('Kota Tujuan', colX.city, y + 5.3);
  doc.text('Unit', colX.units, y + 5.3);
  doc.text('Bayar', colX.pay, y + 5.3);
  doc.text('Status', colX.status, y + 5.3);
  doc.text('Total', colX.total, y + 5.3, { align: 'right' });

  y += 8;

  // Table Rows
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);

  orders.forEach((order, index) => {
    if (y > 265) {
      doc.addPage();
      y = 20;
    }

    if (index % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(margin, y, contentWidth, 8, 'F');
    }

    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y + 8, pageWidth - margin, y + 8);

    const itemUnits = order.items.reduce((s, i) => s + i.quantity, 0);
    const statusText = order.cancelled ? 'Dibatalkan' : order.status;

    doc.setTextColor(20, 83, 45);
    doc.setFont('helvetica', 'bold');
    doc.text(`#${order.id}`, colX.id, y + 5.3);

    doc.setTextColor(30, 41, 59);
    doc.setFont('helvetica', 'normal');
    doc.text(formatOrderDate(order), colX.date, y + 5.3);
    doc.text(order.buyerName.slice(0, 20), colX.buyer, y + 5.3);
    doc.text(order.city.slice(0, 16), colX.city, y + 5.3);
    doc.text(`${itemUnits}`, colX.units, y + 5.3);
    doc.text(order.paymentMethod, colX.pay, y + 5.3);
    doc.text(statusText, colX.status, y + 5.3);

    doc.setFont('helvetica', 'bold');
    doc.text(formatRupiah(order.total), colX.total, y + 5.3, { align: 'right' });

    y += 8;
  });

  y += 9;

  // Section 2: Ringkasan Penjualan per Produk
  if (y > 235) {
    doc.addPage();
    y = 20;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(30, 41, 59);
  doc.text('Ringkasan Penjualan per Produk', margin, y);
  y += 4;

  const productSalesMap = new Map<string, { name: string; qty: number; subtotal: number }>();
  orders.forEach((order) => {
    if (order.cancelled) return;
    order.items.forEach((item) => {
      const existing = productSalesMap.get(item.productName);
      if (existing) {
        existing.qty += item.quantity;
        existing.subtotal += item.unitPrice * item.quantity;
      } else {
        productSalesMap.set(item.productName, {
          name: item.productName,
          qty: item.quantity,
          subtotal: item.unitPrice * item.quantity,
        });
      }
    });
  });

  doc.setFillColor(244, 249, 244);
  doc.rect(margin, y, contentWidth, 7.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(20, 83, 45);
  doc.text('Nama Produk', margin + 2, y + 5);
  doc.text('Unit Terjual', margin + 115, y + 5);
  doc.text('Subtotal Penjualan', pageWidth - margin - 2, y + 5, { align: 'right' });
  y += 7.5;

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(30, 41, 59);
  Array.from(productSalesMap.values()).forEach((row) => {
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y + 7.5, pageWidth - margin, y + 7.5);
    doc.text(row.name.slice(0, 50), margin + 2, y + 5);
    doc.text(`${row.qty} unit`, margin + 115, y + 5);
    doc.setFont('helvetica', 'bold');
    doc.text(formatRupiah(row.subtotal), pageWidth - margin - 2, y + 5, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    y += 7.5;
  });

  // Footer
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Dokumen resmi dibuat otomatis oleh aplikasi UMKM Alat Tangkap Ikan F★TIH TANGGOK.',
    margin,
    286
  );
  doc.text('Halaman 1', pageWidth - margin, 286, { align: 'right' });

  return doc;
}

function getPdfBase64(doc: jsPDF): string {
  const dataUri = doc.output('datauristring');
  const separator = dataUri.indexOf(',');
  if (separator < 0 || separator === dataUri.length - 1) {
    throw new Error('Data PDF tidak dapat disiapkan.');
  }
  return dataUri.slice(separator + 1);
}

export async function downloadSalesReportPdf(input: ReportPdfInput): Promise<string> {
  const fileName = `Laporan-Penjualan-Pak-Ujang-${input.period}.pdf`;
  const doc = createSalesReportPdf(input);

  if (Capacitor.isNativePlatform()) {
    await NativeReportFile.downloadPdf({ fileName, pdfBase64: getPdfBase64(doc) });
  } else {
    doc.save(fileName);
  }

  return fileName;
}

export async function printSalesReportPdf(input: ReportPdfInput): Promise<void> {
  if (!Capacitor.isNativePlatform()) {
    if (typeof window.print !== 'function') {
      throw new Error('Fitur cetak tidak tersedia di browser ini.');
    }
    window.print();
    return;
  }

  const fileName = `Laporan-Penjualan-Pak-Ujang-${input.period}.pdf`;
  const doc = createSalesReportPdf(input);
  await NativeReportFile.printPdf({ fileName, pdfBase64: getPdfBase64(doc) });
}
