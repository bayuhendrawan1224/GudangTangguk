import { DestinationCity, Order, ShippingMethod } from '../types';

export function formatRupiah(amount: number): string {
  return 'Rp' + Math.round(amount).toLocaleString('id-ID');
}

export function getOrderCreatedDate(order: Pick<Order, 'createdAt' | 'createdAtIso'>): Date {
  if (order.createdAtIso) {
    const parsed = new Date(order.createdAtIso);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  const date = new Date();
  if (order.createdAt.toLowerCase().includes('kemarin')) {
    date.setDate(date.getDate() - 1);
  }
  return date;
}

export function formatOrderDate(order: Pick<Order, 'createdAt' | 'createdAtIso'>): string {
  return getOrderCreatedDate(order).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatRelativeTime(timestamp: number, now = Date.now()): string {
  const elapsed = Math.max(0, now - timestamp);
  const minutes = Math.floor(elapsed / 60_000);
  if (minutes < 1) return 'Baru saja';
  if (minutes < 60) return `${minutes} menit lalu`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} jam lalu`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} hari lalu`;

  const weeks = Math.floor(days / 7);
  if (weeks < 5) return `${weeks} minggu lalu`;

  const months = Math.floor(days / 30);
  if (months < 12) return `${months} bulan lalu`;

  const years = Math.floor(days / 365);
  return `${years} tahun lalu`;
}

export function calculateShippingCost(
  city: DestinationCity,
  method: ShippingMethod
): number {
  if (method === 'Jemput Sendiri') return 0;
  if (method === 'Antar Lokal') {
    return city === 'Pekanbaru' || city === 'Bangkinang' ? 15000 : 25000;
  }
  // Kargo Luar Kota
  const cargoRates: Record<DestinationCity, number> = {
    Pekanbaru: 20000,
    Bangkinang: 25000,
    'Pangkalan Kerinci': 30000,
    'Air Molek': 35000,
    'Teluk Kuantan': 38000,
    'Rokan Hulu': 42000,
    Jambi: 55000,
  };
  return cargoRates[city] ?? 35000;
}

export function generateOrderId(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `PU-${num}`;
}
