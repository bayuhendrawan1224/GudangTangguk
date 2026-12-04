import { Order } from '../types';

export function isBriPaymentApproved(order: Order): boolean {
  return order.paymentMethod !== 'Bank BRI' || order.paymentStatus === 'Sudah Bayar';
}

export function getPaymentHoldLabel(order: Order): string | null {
  if (isBriPaymentApproved(order)) return null;
  return order.paymentStatus === 'Menunggu Verifikasi'
    ? 'Menunggu ACC Pemilik'
    : 'Menunggu Pembayaran';
}
