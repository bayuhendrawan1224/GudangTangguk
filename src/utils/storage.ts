export const STORAGE_KEYS = {
  ORDERS: 'pakujang_orders_v1',
  PRODUCTS: 'pakujang_products_v1',
  NOTIFICATIONS: 'pakujang_notifications_v1',
  REGISTERED_BUYERS: 'pakujang_registered_buyers_v1',
  BUYER_ADDRESSES: 'pakujang_buyer_addresses_v1',
  BUYER_NOTIF_PREFS: 'pakujang_buyer_notif_prefs_v1',
  BUYER_SECURITY_PREFS: 'pakujang_buyer_security_prefs_v1',
} as const;

export function makeBuyerId(contact: string): string {
  const normalized = contact.trim().toLowerCase();
  if (normalized === 'budi.nelayan@gmail.com' || normalized === '0812-7654-3210') {
    return 'buyer-budi';
  }
  const slug = normalized.replace(/[^a-z0-9]/g, '');
  return `buyer-${slug || 'guest'}`;
}

export function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveToStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors in restricted environments
  }
}

export function clearAllStorage(): void {
  try {
    Object.values(STORAGE_KEYS).forEach((k) => localStorage.removeItem(k));
  } catch {
    // ignore
  }
}
