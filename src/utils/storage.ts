export const STORAGE_KEYS = {
  ORDERS: 'pakujang_orders_v1',
  ORDER_NOTIFICATION_SNAPSHOT: 'pakujang_order_notification_snapshot_v1',
  PRODUCTS: 'pakujang_products_v1',
  NOTIFICATIONS: 'pakujang_notifications_v1',
} as const;

export function removeLegacyBuyerCredentials(): void {
  try {
    localStorage.removeItem('pakujang_registered_buyers_v1');
    localStorage.removeItem('pakujang_pending_backend_sync_v1');
    localStorage.removeItem('pakujang_buyer_addresses_v1');
    localStorage.removeItem('pakujang_buyer_notif_prefs_v1');
    localStorage.removeItem('pakujang_buyer_security_prefs_v1');
  } catch {
    // ignore storage errors in restricted environments
  }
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
