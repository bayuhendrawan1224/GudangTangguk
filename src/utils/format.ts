import { DestinationCity, ShippingMethod } from '../types';

export function formatRupiah(amount: number): string {
  return 'Rp' + Math.round(amount).toLocaleString('id-ID');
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

export function formatNowTime(): string {
  const now = new Date();
  return now.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
}
