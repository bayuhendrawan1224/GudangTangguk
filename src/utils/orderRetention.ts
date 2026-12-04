import { AppNotification, Order } from '../types';

export const ORDER_RETENTION_MS = 3 * 24 * 60 * 60 * 1000;

export function isBuyerOrderHistoryExpired(order: Order, now = Date.now()): boolean {
  const returnStatus = order.returnRequest?.status;
  if (returnStatus === 'Menunggu ACC Pemilik') return false;

  if (
    returnStatus === 'Disetujui — Pengembalian via Kurir Lokal / Kargo' ||
    returnStatus === 'Ditolak Pemilik'
  ) {
    const resolvedAt = order.returnRequest?.resolvedAt
      ? Date.parse(order.returnRequest.resolvedAt)
      : Number.NaN;
    return Number.isFinite(resolvedAt) && now - resolvedAt >= ORDER_RETENTION_MS;
  }

  if (order.cancelled) {
    return Boolean(
      order.cancelledAt && now - order.cancelledAt >= ORDER_RETENTION_MS
    );
  }

  if (returnStatus || order.status !== 'Sampai' || !order.deliveredAt) return false;
  return now - order.deliveredAt >= ORDER_RETENTION_MS;
}

export function isNotificationExpired(
  notification: AppNotification,
  orders: Order[],
  now = Date.now()
): boolean {
  const relatedOrder = notification.orderId
    ? orders.find((order) => order.id === notification.orderId)
    : undefined;
  if (relatedOrder) return isBuyerOrderHistoryExpired(relatedOrder, now);
  return (
    typeof notification.createdAt === 'number' &&
    now - notification.createdAt >= ORDER_RETENTION_MS
  );
}
