import { useCallback, useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { MobileShell } from './components/MobileShell';
import { AppSplash } from './components/AppSplash';
import { CallModal, CallTarget } from './components/CallModal';
import { NotificationDrawer } from './components/NotificationDrawer';
import { LoginScreen } from './screens/LoginScreen';
import { BuyerBottomNav, BuyerTab } from './screens/buyer/BuyerBottomNav';
import { BuyerHomeScreen } from './screens/buyer/BuyerHomeScreen';
import { ProductDetailScreen } from './screens/buyer/ProductDetailScreen';
import { CartScreen } from './screens/buyer/CartScreen';
import { CheckoutScreen } from './screens/buyer/CheckoutScreen';
import { PaymentScreen } from './screens/buyer/PaymentScreen';
import { OrderTrackingScreen } from './screens/buyer/OrderTrackingScreen';
import { ReturnRequestScreen } from './screens/buyer/ReturnRequestScreen';
import { BuyerProfileScreen } from './screens/buyer/BuyerProfileScreen';
import { AccountSettingsScreen } from './screens/buyer/AccountSettingsScreen';
import { TransactionHistoryScreen } from './screens/buyer/TransactionHistoryScreen';
import { OwnerBottomNav, OwnerTab } from './screens/owner/OwnerBottomNav';
import { OwnerDashboardScreen } from './screens/owner/OwnerDashboardScreen';
import { OwnerProductsScreen } from './screens/owner/OwnerProductsScreen';
import { OwnerOrdersScreen } from './screens/owner/OwnerOrdersScreen';
import { OwnerReportsScreen } from './screens/owner/OwnerReportsScreen';
import {
  INITIAL_NOTIFICATIONS,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
} from './data/initialData';
import {
  loadFromStorage,
  removeLegacyBuyerCredentials,
  saveToStorage,
  STORAGE_KEYS,
} from './utils/storage';
import {
  createOrderInSupabase,
  deleteProductFromSupabase,
  isSupabaseConfigured,
  loadBuyerSettings,
  loadOrders,
  loadProducts,
  restoreSupabaseSession,
  saveBuyerSetting,
  saveProductToSupabase,
  signOutFromSupabase,
  subscribeToDatabaseChanges,
  supabase,
  updateBuyerOrderInSupabase,
  updateOwnerOrderInSupabase,
  updateSupabasePassword,
  updateSupabaseProfile,
} from './utils/supabase';
import {
  removeExpiredNativeNotifications,
  requestNativeNotificationPermission,
  showNativeNotifications,
} from './utils/nativeNotifications';
import {
  isNotificationExpired,
  isBuyerOrderHistoryExpired,
  ORDER_RETENTION_MS,
} from './utils/orderRetention';
import { isBriPaymentApproved } from './utils/orderPayment';
import { formatRelativeTime } from './utils/format';
import {
  AppNotification,
  BuyerNotificationPrefs,
  BuyerSecurityPrefs,
  CartItem,
  Order,
  Product,
  ReturnRequest,
  SavedAddress,
  UserAccount,
} from './types';

const DEFAULT_NOTIF_PREFS: BuyerNotificationPrefs = {
  orderStatus: true,
  paymentConfirm: true,
  returnUpdates: true,
  promos: true,
  newStock: false,
};

const DEFAULT_SECURITY_PREFS: BuyerSecurityPrefs = {
  twoFactor: false,
  loginAlerts: true,
  lastPasswordChange: 'Diperbarui 30 hari lalu',
};

interface OrderNotificationSnapshot {
  id: string;
  status: Order['status'];
  paymentStatus: Order['paymentStatus'];
  hasPaymentProof: boolean;
  paymentProofSubmittedAt?: string;
  returnRequest?: Pick<ReturnRequest, 'status' | 'createdAt' | 'reason'>;
  cancelled?: boolean;
}

interface NotificationRoute {
  orderId?: string;
  target?: AppNotification['target'];
  title?: string;
  notificationId?: string;
}

function toOrderNotificationSnapshot(order: Order): OrderNotificationSnapshot {
  return {
    id: order.id,
    status: order.status,
    paymentStatus: order.paymentStatus,
    hasPaymentProof: Boolean(order.paymentProofImage),
    paymentProofSubmittedAt: order.paymentProofSubmittedAt,
    returnRequest: order.returnRequest
      ? {
          status: order.returnRequest.status,
          createdAt: order.returnRequest.createdAt,
          reason: order.returnRequest.reason,
        }
      : undefined,
    cancelled: order.cancelled,
  };
}

function getNotificationTimestamp(
  notification: AppNotification,
  orders: Order[]
): number | undefined {
  if (!notification.orderId) return undefined;
  const order = orders.find((item) => item.id === notification.orderId);
  if (!order) return undefined;

  const parseTimestamp = (value?: string) => {
    if (!value) return undefined;
    const timestamp = Date.parse(value);
    return Number.isFinite(timestamp) ? timestamp : undefined;
  };
  const title = notification.title.toLowerCase();

  if (title.includes('retur')) {
    const resolvedAt = parseTimestamp(order.returnRequest?.resolvedAt);
    if (resolvedAt) return resolvedAt;
    const requestedAt = parseTimestamp(order.returnRequest?.createdAt);
    if (requestedAt) return requestedAt;
  }
  if (title.includes('bukti transfer')) {
    const submittedAt = parseTimestamp(order.paymentProofSubmittedAt);
    if (submittedAt) return submittedAt;
  }
  return parseTimestamp(order.createdAtIso);
}

function getPasswordRecoveryUrlState(): {
  active: boolean;
  error: string | null;
} {
  if (typeof window === 'undefined') return { active: false, error: null };
  const searchParams = new URLSearchParams(window.location.search);
  const hashParams = new URLSearchParams(window.location.hash.slice(1));
  const errorCode =
    searchParams.get('error_code') ??
    hashParams.get('error_code') ??
    searchParams.get('error') ??
    hashParams.get('error');

  if (errorCode) {
    return {
      active: false,
      error:
        errorCode === 'otp_expired'
          ? 'Tautan pemulihan tidak valid atau sudah kedaluwarsa. Minta tautan baru dan buka email terbaru.'
          : 'Tautan pemulihan tidak dapat digunakan. Minta tautan baru untuk mengatur ulang kata sandi.',
    };
  }

  return {
    active:
      searchParams.get('password-reset') === 'true' ||
      searchParams.get('type') === 'recovery' ||
      hashParams.get('type') === 'recovery',
    error: null,
  };
}

function defaultAddressesFor(account: UserAccount): SavedAddress[] {
  if (!account.address || !account.city) return [];
  return [
    {
      id: `address-${account.id}`,
      label: 'Alamat Utama',
      recipientName: account.name,
      phone: account.contact,
      city: account.city,
      address: account.address,
      landmark: '',
      isPrimary: true,
    },
  ];
}

export default function App() {
  const [recoveryUrlState] = useState(getPasswordRecoveryUrlState);
  const [user, setUser] = useState<UserAccount | null>(null);
  const [hasFinishedIntro, setHasFinishedIntro] = useState(recoveryUrlState.active);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(recoveryUrlState.active);
  const [passwordRecoveryError, setPasswordRecoveryError] = useState(
    recoveryUrlState.error
  );
  const [products, setProducts] = useState<Product[]>(() =>
    loadFromStorage(STORAGE_KEYS.PRODUCTS, INITIAL_PRODUCTS)
  );
  const [orders, setOrders] = useState<Order[]>(() =>
    loadFromStorage(STORAGE_KEYS.ORDERS, INITIAL_ORDERS)
  );
  const [notifications, setNotifications] = useState<AppNotification[]>(() =>
    loadFromStorage(STORAGE_KEYS.NOTIFICATIONS, INITIAL_NOTIFICATIONS)
  );
  const [focusBuyerOrderId, setFocusBuyerOrderId] = useState<string | null>(null);
  const [focusOwnerOrderId, setFocusOwnerOrderId] = useState<string | null>(null);
  const [pendingNotificationRoute, setPendingNotificationRoute] =
    useState<NotificationRoute | null>(null);
  const [backendStatus, setBackendStatus] = useState<'loading' | 'online' | 'offline'>('loading');
  const [backendMessage, setBackendMessage] = useState<string | null>(null);

  // Buyer state
  const [buyerTab, setBuyerTab] = useState<BuyerTab>('home');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [returnOrder, setReturnOrder] = useState<Order | null>(null);
  const [paymentOrder, setPaymentOrder] = useState<Order | null>(null);
  const [isAccountSettingsOpen, setIsAccountSettingsOpen] = useState(false);
  const [isTransactionHistoryOpen, setIsTransactionHistoryOpen] = useState(false);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [buyerNotifPrefs, setBuyerNotifPrefs] =
    useState<BuyerNotificationPrefs>(DEFAULT_NOTIF_PREFS);
  const [buyerSecurityPrefs, setBuyerSecurityPrefs] =
    useState<BuyerSecurityPrefs>(DEFAULT_SECURITY_PREFS);
  const [cart, setCart] = useState<CartItem[]>([]);

  // Owner state
  const [ownerTab, setOwnerTab] = useState<OwnerTab>('dashboard');
  const [openCalcOnProducts, setOpenCalcOnProducts] = useState(false);
  const [openAddOnProducts, setOpenAddOnProducts] = useState(false);

  // Shared UI modals
  const [callTarget, setCallTarget] = useState<CallTarget | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const ordersRef = useRef<Order[]>(orders);
  ordersRef.current = orders;
  const notificationsRef = useRef<AppNotification[]>(notifications);
  notificationsRef.current = notifications;
  const nativeNotificationsReadyRef = useRef(false);
  const pendingNativeNotificationsRef = useRef<AppNotification[]>([]);

  const showToast = useCallback((msg: string) => setToast(msg), []);

  useEffect(() => {
    if (recoveryUrlState.active) return;
    const timer = window.setTimeout(() => setHasFinishedIntro(true), 1800);
    return () => window.clearTimeout(timer);
  }, [recoveryUrlState.active]);

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') setIsPasswordRecovery(true);
    });
    return () => subscription.unsubscribe();
  }, []);

  const navigateToNotification = useCallback(
    (route: NotificationRoute) => {
      if (!user) {
        setPendingNotificationRoute(route);
        return;
      }

      setNotifOpen(false);
      if (route.notificationId) {
        const updatedNotifications = notificationsRef.current.map((notification) =>
          notification.id === route.notificationId
            ? { ...notification, read: true }
            : notification
        );
        notificationsRef.current = updatedNotifications;
        setNotifications(updatedNotifications);
      }

      const orderId =
        route.orderId ?? route.title?.match(/#([^\s]+)/)?.[1] ?? null;
      if (user.role === 'owner') {
        const target =
          route.target ??
          (route.title?.toLowerCase().includes('retur')
            ? 'owner-returns'
            : 'owner-orders');
        setFocusOwnerOrderId(orderId);
        setOwnerTab(target === 'owner-returns' ? 'returns' : 'orders');
      } else {
        setFocusBuyerOrderId(orderId);
        setBuyerTab('orders');
      }
    },
    [user]
  );

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let active = true;
    let listener: { remove: () => Promise<void> } | undefined;
    void LocalNotifications.addListener(
      'localNotificationActionPerformed',
      ({ notification }) => {
        const extra = notification.extra as
          | {
              appNotificationId?: string;
              orderId?: string;
              target?: AppNotification['target'];
            }
          | undefined;
        const storedNotification = notificationsRef.current.find(
          (item) => item.id === extra?.appNotificationId
        );
        const title = notification.title ?? storedNotification?.title;
        const target =
          extra?.target ??
          storedNotification?.target ??
          (storedNotification?.role === 'owner'
            ? title?.toLowerCase().includes('retur')
              ? 'owner-returns'
              : 'owner-orders'
            : 'buyer-orders');
        navigateToNotification({
          notificationId: extra?.appNotificationId,
          orderId:
            extra?.orderId ??
            storedNotification?.orderId ??
            title?.match(/#([^\s]+)/)?.[1],
          target,
          title,
        });
      }
    )
      .then((handle) => {
        listener = handle;
        if (!active) void handle.remove();
      })
      .catch((error: unknown) => {
        if (active) {
          showToast(
            `Gagal mengaktifkan tombol notifikasi: ${
              error instanceof Error ? error.message : 'Kesalahan tidak diketahui.'
            }`
          );
        }
      });

    return () => {
      active = false;
      if (listener) void listener.remove();
    };
  }, [navigateToNotification, showToast]);

  useEffect(() => {
    if (!user || !pendingNotificationRoute) return;
    const route = pendingNotificationRoute;
    setPendingNotificationRoute(null);
    navigateToNotification(route);
  }, [user, pendingNotificationRoute, navigateToNotification]);

  const deliverNativeNotifications = useCallback(
    (freshNotifications: AppNotification[]) => {
      if (!Capacitor.isNativePlatform() || freshNotifications.length === 0) return;
      if (!nativeNotificationsReadyRef.current) {
        const queuedIds = new Set(
          pendingNativeNotificationsRef.current.map((notification) => notification.id)
        );
        pendingNativeNotificationsRef.current = [
          ...pendingNativeNotificationsRef.current,
          ...freshNotifications.filter((notification) => !queuedIds.has(notification.id)),
        ];
        return;
      }
      void showNativeNotifications(freshNotifications).catch((error: unknown) => {
        showToast(
          `Notifikasi HP gagal ditampilkan: ${
            error instanceof Error ? error.message : 'Kesalahan tidak diketahui.'
          }`
        );
      });
    },
    [showToast]
  );

  const initializeBackend = useCallback(async () => {
    setBackendStatus('loading');
    if (!isSupabaseConfigured) {
      setBackendStatus('offline');
      const message = 'Konfigurasikan URL dan publishable key Supabase di file .env.';
      setBackendMessage(message);
      setToast(message);
      return;
    }

    try {
      const account = await restoreSupabaseSession();
      const [remoteProducts, remoteOrders, buyerSettings] = await Promise.all([
        loadProducts(),
        account ? loadOrders() : Promise.resolve([]),
        account?.role === 'buyer'
          ? loadBuyerSettings(account.id)
          : Promise.resolve(null),
      ]);
      setProducts(remoteProducts);
      setOrders(remoteOrders);
      setNotifications((prev) =>
        prev.filter((n) => !['notif-1', 'notif-2', 'notif-3'].includes(n.id))
      );
      if (account) {
        setUser(account);
        if (account.role === 'buyer') {
          setSavedAddresses(buyerSettings?.addresses ?? defaultAddressesFor(account));
          setBuyerNotifPrefs(buyerSettings?.notificationPrefs ?? DEFAULT_NOTIF_PREFS);
          setBuyerSecurityPrefs(buyerSettings?.securityPrefs ?? DEFAULT_SECURITY_PREFS);
        }
      }
      setBackendMessage(null);
      setBackendStatus('online');
    } catch (error: unknown) {
      setBackendStatus('offline');
      const msg = `Gagal menghubungkan Supabase. ${
        error instanceof Error ? error.message : 'Kesalahan tidak diketahui.'
      }`;
      setBackendMessage(msg);
      setToast(msg);
    }
  }, []);

  useEffect(() => {
    removeLegacyBuyerCredentials();
    void initializeBackend();
  }, [initializeBackend]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.PRODUCTS, products);
  }, [products]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.ORDERS, orders);
  }, [orders]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.NOTIFICATIONS, notifications);
  }, [notifications]);

  useEffect(() => {
    if (backendStatus === 'loading') return;
    if (notifications.every((notification) => typeof notification.createdAt === 'number')) {
      return;
    }
    const now = Date.now();
    setNotifications((previous) =>
      previous.map((notification) =>
        typeof notification.createdAt === 'number'
          ? notification
          : {
              ...notification,
              createdAt: getNotificationTimestamp(notification, ordersRef.current) ?? now,
            }
      )
    );
  }, [backendStatus, notifications]);

  useEffect(() => {
    const cleanupExpiredData = () => {
      const now = Date.now();
      setNotifications((previous) => {
        let changed = false;
        const retained: AppNotification[] = [];
        for (const notification of previous) {
          const createdAt =
            typeof notification.createdAt === 'number' ? notification.createdAt : now;
          const datedNotification = { ...notification, createdAt };
          if (isNotificationExpired(datedNotification, ordersRef.current, now)) {
            changed = true;
            continue;
          }
          if (notification.createdAt !== createdAt) {
            changed = true;
            retained.push({ ...notification, createdAt });
          } else {
            retained.push(notification);
          }
        }
        return changed ? retained : previous;
      });
    };

    cleanupExpiredData();
    const interval = window.setInterval(cleanupExpiredData, 60 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  // Keep products and orders synchronized with Supabase while online
  useEffect(() => {
    if (backendStatus !== 'online' || !user) return;
    let active = true;
    let hasInitialOrderSnapshot = false;
    let orderRefreshRunning = false;
    let orderRefreshQueued = false;
    const snapshotStorageKey = `${STORAGE_KEYS.ORDER_NOTIFICATION_SNAPSHOT}:${user.id}`;

    const publishIncomingNotifications = (incomingNotifs: AppNotification[]) => {
      if (incomingNotifs.length === 0) return;
      const existingIds = new Set(
        notificationsRef.current.map((notification) => notification.id)
      );
      const freshNotifications = incomingNotifs.filter(
        (notification) => !existingIds.has(notification.id)
      );
      if (freshNotifications.length === 0) return;
      notificationsRef.current = [...freshNotifications, ...notificationsRef.current];
      setNotifications((prev) => [...freshNotifications, ...prev]);
      deliverNativeNotifications(freshNotifications);
    };

    const refreshProducts = async () => {
      try {
        const remote = await loadProducts();
        if (active) setProducts(remote);
      } catch {
        // ignore transient background refresh errors
      }
    };

    const refreshOrders = async () => {
      if (orderRefreshRunning) {
        orderRefreshQueued = true;
        return;
      }

      orderRefreshRunning = true;
      try {
        do {
          orderRefreshQueued = false;
          const remote = await loadOrders();
          if (!active) return;

          const isInitialSnapshot = !hasInitialOrderSnapshot;
          hasInitialOrderSnapshot = true;
          const savedSnapshot = isInitialSnapshot
            ? loadFromStorage<OrderNotificationSnapshot[] | null>(
                snapshotStorageKey,
                null
              )
            : null;
          const previousMap = new Map(
            (isInitialSnapshot
              ? savedSnapshot ?? remote.map(toOrderNotificationSnapshot)
              : ordersRef.current.map(toOrderNotificationSnapshot)
            ).map((order) => [order.id, order])
          );
          const incomingNotifs: AppNotification[] = [];

          if (isInitialSnapshot && !savedSnapshot) {
            if (user.role === 'owner') {
              for (const order of remote) {
                if (order.status === 'Sampai' || order.cancelled) continue;
                incomingNotifs.push({
                  id: `notif-new-${order.id}`,
                  role: 'owner',
                  title: `Pesanan Baru #${order.id}`,
                  message: `${order.buyerName} memesan ke ${order.city} (${order.shippingMethod}).`,
                  time: formatRelativeTime(
                    Date.parse(order.createdAtIso ?? '') || Date.now()
                  ),
                  read: false,
                  createdAt: Date.parse(order.createdAtIso ?? '') || Date.now(),
                  orderId: order.id,
                  target: 'owner-orders',
                });
              }
            } else {
              for (const order of remote) {
                const returnStatus = order.returnRequest?.status;
                if (
                  returnStatus &&
                  returnStatus !== 'Menunggu ACC Pemilik'
                ) {
                  incomingNotifs.push({
                    id: `notif-ret-${order.id}-${order.returnRequest!.createdAt}-${returnStatus}`,
                    role: 'buyer',
                    title:
                      returnStatus === 'Ditolak Pemilik'
                        ? `Retur #${order.id} Belum Disetujui`
                        : `Retur #${order.id} Disetujui`,
                    message:
                      returnStatus === 'Ditolak Pemilik'
                        ? order.returnRequest!.resolutionNote ||
                          'Silakan hubungi F★TIH TANGGOK untuk informasi lebih lanjut.'
                        : `Pengajuan retur disetujui. ${
                            order.returnRequest!.courierName
                              ? `Kurir ${order.returnRequest!.courierName} siap menjemput barang.`
                              : `Status retur: ${returnStatus}`
                          }`,
                    time: formatRelativeTime(
                      Date.parse(order.returnRequest!.resolvedAt ?? '') ||
                        Date.parse(order.returnRequest!.createdAt) ||
                        Date.now()
                    ),
                    read: false,
                    createdAt:
                      Date.parse(order.returnRequest!.resolvedAt ?? '') ||
                      Date.parse(order.returnRequest!.createdAt) ||
                      Date.now(),
                    orderId: order.id,
                    target: 'buyer-orders',
                  });
                }
              }
            }
          }

          for (const order of remote) {
            const prev = previousMap.get(order.id);
            if (user.role === 'owner') {
              if (!prev) {
                incomingNotifs.push({
                  id: `notif-new-${order.id}`,
                  role: 'owner',
                  title: `Pesanan Baru #${order.id}`,
                  message: `${order.buyerName} memesan ke ${order.city} (${order.shippingMethod}).`,
                  time: 'Baru saja',
                  read: false,
                  orderId: order.id,
                  target: 'owner-orders',
                });
              } else {
                if (
                  order.paymentProofImage &&
                  (!prev.hasPaymentProof ||
                    prev.paymentProofSubmittedAt !== order.paymentProofSubmittedAt)
                ) {
                  incomingNotifs.push({
                    id: `notif-payment-proof-${order.id}-${order.paymentProofSubmittedAt ?? 'submitted'}`,
                    role: 'owner',
                    title: `Bukti Transfer #${order.id}`,
                    message: `${order.buyerName} mengirim bukti pembayaran. Menunggu pemeriksaan pemilik.`,
                    time: 'Baru saja',
                    read: false,
                    orderId: order.id,
                    target: 'owner-orders',
                  });
                }
                if (
                  order.returnRequest?.status === 'Menunggu ACC Pemilik' &&
                  prev.returnRequest?.status !== 'Menunggu ACC Pemilik'
                ) {
                  incomingNotifs.push({
                    id: `notif-return-request-${order.id}-${order.returnRequest.createdAt}`,
                    role: 'owner',
                    title: `Komplain / Retur Baru #${order.id}`,
                    message: `${order.buyerName} mengajukan retur: "${order.returnRequest.reason}"`,
                    time: 'Baru saja',
                    read: false,
                    orderId: order.id,
                    target: 'owner-returns',
                  });
                }
                if (!prev.cancelled && order.cancelled) {
                  incomingNotifs.push({
                    id: `notif-cancel-${order.id}`,
                    role: 'owner',
                    title: `Pesanan #${order.id} Dibatalkan`,
                    message: order.cancellationReason || 'Pembeli membatalkan pesanan.',
                    time: 'Baru saja',
                    read: false,
                    orderId: order.id,
                    target: 'owner-orders',
                  });
                }
              }
            } else if (prev) {
              if (prev.paymentStatus !== order.paymentStatus) {
                incomingNotifs.push({
                  id: `notif-payment-status-${order.id}-${order.paymentStatus}`,
                  role: 'buyer',
                  title:
                    order.paymentStatus === 'Sudah Bayar'
                      ? `Pembayaran #${order.id} Disetujui`
                      : `Status Pembayaran #${order.id}`,
                  message:
                    order.paymentStatus === 'Sudah Bayar'
                      ? 'Bukti transfer berhasil dikonfirmasi pemilik. Mohon tunggu pesanan diproses.'
                      : order.paymentStatus === 'Menunggu Verifikasi'
                        ? 'Bukti transfer diterima dan sedang menunggu ACC pemilik.'
                        : `Status pembayaran: ${order.paymentStatus}`,
                  time: 'Baru saja',
                  read: false,
                  orderId: order.id,
                  target: 'buyer-orders',
                });
              }
              if (prev.status !== order.status) {
                incomingNotifs.push({
                  id: `notif-status-${order.id}-${order.status}`,
                  role: 'buyer',
                  title: `Update Pesanan #${order.id}`,
                  message: `Status diperbarui menjadi: ${order.status}`,
                  time: 'Baru saja',
                  read: false,
                  orderId: order.id,
                  target: 'buyer-orders',
                });
              }
              if (
                order.returnRequest &&
                prev.returnRequest?.status !== order.returnRequest.status
              ) {
                incomingNotifs.push({
                  id: `notif-ret-${order.id}-${order.returnRequest.createdAt}-${order.returnRequest.status}`,
                  role: 'buyer',
                  title: `Update Retur #${order.id}`,
                  message: `Status retur: ${order.returnRequest.status}`,
                  time: 'Baru saja',
                  read: false,
                  orderId: order.id,
                  target: 'buyer-orders',
                });
              }
            }
          }

          publishIncomingNotifications(incomingNotifs);

          ordersRef.current = remote;
          setOrders(remote);
          saveToStorage(
            snapshotStorageKey,
            remote.map(toOrderNotificationSnapshot)
          );
        } while (orderRefreshQueued && active);
      } catch {
        // ignore transient background refresh errors
      } finally {
        orderRefreshRunning = false;
      }
    };

    const unsubscribe = subscribeToDatabaseChanges(
      () => void refreshProducts(),
      () => void refreshOrders()
    );
    void refreshOrders();
    const onFocus = () => {
      void refreshProducts();
      void refreshOrders();
    };
    window.addEventListener('focus', onFocus);
    const interval = setInterval(onFocus, 15000);

    return () => {
      active = false;
      unsubscribe();
      window.removeEventListener('focus', onFocus);
      clearInterval(interval);
    };
  }, [backendStatus, user]);

  useEffect(() => {
    if (!user || !Capacitor.isNativePlatform()) {
      nativeNotificationsReadyRef.current = false;
      return;
    }

    let active = true;
    const cleanupNativeNotifications = () => {
      void removeExpiredNativeNotifications(
        Date.now() - ORDER_RETENTION_MS,
        ordersRef.current,
        notificationsRef.current
      ).catch((error: unknown) => {
        if (active) {
          showToast(
            `Gagal membersihkan notifikasi lama: ${
              error instanceof Error ? error.message : 'Kesalahan tidak diketahui.'
            }`
          );
        }
      });
    };
    cleanupNativeNotifications();
    const cleanupInterval = window.setInterval(cleanupNativeNotifications, 60 * 60 * 1000);
    nativeNotificationsReadyRef.current = false;
    pendingNativeNotificationsRef.current = [];
    void requestNativeNotificationPermission()
      .then((granted) => {
        if (!active) return;
        nativeNotificationsReadyRef.current = granted;
        if (!granted) {
          showToast('Izin notifikasi ditolak. Aktifkan notifikasi F★TIH TANGGOK di Pengaturan Android.');
        } else if (pendingNativeNotificationsRef.current.length > 0) {
          const pendingNotifications = pendingNativeNotificationsRef.current;
          pendingNativeNotificationsRef.current = [];
          deliverNativeNotifications(pendingNotifications);
        }
      })
      .catch((error: unknown) => {
        if (!active) return;
        showToast(
          `Gagal mengaktifkan notifikasi HP: ${
            error instanceof Error ? error.message : 'Kesalahan tidak diketahui.'
          }`
        );
      });

    return () => {
      active = false;
      clearInterval(cleanupInterval);
      nativeNotificationsReadyRef.current = false;
      pendingNativeNotificationsRef.current = [];
    };
  }, [user?.id, showToast, deliverNativeNotifications]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const handleLogin = async (account: UserAccount) => {
    let remoteProducts: Product[];
    let remoteOrders: Order[];
    const buyerSettingsPromise =
      account.role === 'buyer'
        ? loadBuyerSettings(account.id)
        : Promise.resolve(null);
    let buyerSettings: Awaited<typeof buyerSettingsPromise>;
    try {
      [remoteProducts, remoteOrders, buyerSettings] = await Promise.all([
        loadProducts(),
        loadOrders(),
        buyerSettingsPromise,
      ]);
    } catch (error) {
      await signOutFromSupabase();
      throw error;
    }
    setProducts(remoteProducts);
    setOrders(remoteOrders);
    setBackendStatus('online');
    setBackendMessage(null);
    setCart([]);
    setFavorites([]);
    if (account.role === 'buyer') {
      setSavedAddresses(buyerSettings?.addresses ?? defaultAddressesFor(account));
      setBuyerNotifPrefs(buyerSettings?.notificationPrefs ?? DEFAULT_NOTIF_PREFS);
      setBuyerSecurityPrefs(buyerSettings?.securityPrefs ?? DEFAULT_SECURITY_PREFS);
    } else {
      setSavedAddresses([]);
    }
    setUser(account);
    setSelectedProduct(null);
    setIsCheckoutOpen(false);
    setReturnOrder(null);
    setPaymentOrder(null);
    setIsAccountSettingsOpen(false);
    setIsTransactionHistoryOpen(false);
    setBuyerTab('home');
    setOwnerTab('dashboard');
    showToast(
      account.role === 'buyer'
        ? `Selamat datang, ${account.name}`
        : 'Masuk ke Dasbor Penjual F★TIH TANGGOK'
    );
  };

  const handleLogout = () => {
    signOutFromSupabase()
      .then(async () => {
        setUser(null);
        setOrders([]);
        setProducts([]);
        setCart([]);
        setFavorites([]);
        setSavedAddresses([]);
        setBuyerNotifPrefs(DEFAULT_NOTIF_PREFS);
        setBuyerSecurityPrefs(DEFAULT_SECURITY_PREFS);
        setProducts(await loadProducts());
        setSelectedProduct(null);
        setIsCheckoutOpen(false);
        setReturnOrder(null);
        setPaymentOrder(null);
        setIsAccountSettingsOpen(false);
        setIsTransactionHistoryOpen(false);
        setNotifOpen(false);
        showToast('Anda telah keluar dari akun');
      })
      .catch((error: unknown) => {
        showToast(
          `Gagal keluar dari Supabase: ${
            error instanceof Error ? error.message : 'Kesalahan tidak diketahui.'
          }`
        );
      });
  };

  const handlePasswordResetComplete = async () => {
    await signOutFromSupabase();
    setUser(null);
    setIsPasswordRecovery(false);
    window.history.replaceState({}, document.title, window.location.pathname);
  };

  const handleDismissPasswordRecoveryError = () => {
    setPasswordRecoveryError(null);
    window.history.replaceState({}, document.title, window.location.pathname);
  };

  const addToCart = (
    product: Product,
    variantLabel: string,
    unitPrice: number,
    quantity: number
  ) => {
    setCart((prev) => {
      const idx = prev.findIndex(
        (i) => i.productId === product.id && i.variantLabel === variantLabel
      );
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = { ...updated[idx], quantity: updated[idx].quantity + quantity };
        return updated;
      }
      return [...prev, { productId: product.id, variantLabel, unitPrice, quantity }];
    });
    showToast(`${product.name} ditambahkan ke keranjang`);
  };

  const handleBuyNow = (
    product: Product,
    variantLabel: string,
    unitPrice: number,
    quantity: number
  ) => {
    addToCart(product, variantLabel, unitPrice, quantity);
    setSelectedProduct(null);
    setIsCheckoutOpen(true);
  };

  const updateCartQty = (productId: string, variantLabel: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.productId === productId && item.variantLabel === variantLabel
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeCartItem = (productId: string, variantLabel: string) => {
    setCart((prev) =>
      prev.filter((i) => !(i.productId === productId && i.variantLabel === variantLabel))
    );
    showToast('Item dihapus dari keranjang');
  };

  const persistBuyerOrderUpdate = async (
    updatedOrder: Order,
    successToast: string
  ): Promise<boolean> => {
    if (backendStatus !== 'online') {
      showToast('Pengajuan belum terkirim ke pemilik. Hubungkan aplikasi ke Supabase lalu coba lagi.');
      return false;
    }

    const prevOrders = ordersRef.current;
    const optimisticOrders = prevOrders.map((order) =>
      order.id === updatedOrder.id ? updatedOrder : order
    );
    ordersRef.current = optimisticOrders;
    setOrders(optimisticOrders);
    try {
      await updateBuyerOrderInSupabase(updatedOrder);
      showToast(successToast);
      return true;
    } catch (error: unknown) {
      ordersRef.current = prevOrders;
      setOrders(prevOrders);
      showToast(
        `Gagal menyimpan ke Supabase: ${
          error instanceof Error ? error.message : 'Kesalahan tidak diketahui.'
        }`
      );
      return false;
    }
  };

  const persistOwnerOrderUpdate = (updatedOrder: Order, successToast: string) => {
    const prevOrders = ordersRef.current;
    const optimisticOrders = prevOrders.map((order) =>
      order.id === updatedOrder.id ? updatedOrder : order
    );
    ordersRef.current = optimisticOrders;
    setOrders(optimisticOrders);
    if (backendStatus === 'online') {
      updateOwnerOrderInSupabase(updatedOrder)
        .then(() => showToast(successToast))
        .catch((error: unknown) => {
          const currentOrder = ordersRef.current.find((order) => order.id === updatedOrder.id);
          const previousOrder = prevOrders.find((order) => order.id === updatedOrder.id);
          if (currentOrder === updatedOrder && previousOrder) {
            const rolledBackOrders = ordersRef.current.map((order) =>
              order.id === updatedOrder.id ? previousOrder : order
            );
            ordersRef.current = rolledBackOrders;
            setOrders(rolledBackOrders);
          }
          showToast(
            `Gagal memperbarui pesanan ke Supabase: ${
              error instanceof Error ? error.message : 'Kesalahan tidak diketahui.'
            }`
          );
        });
    } else {
      showToast(successToast);
    }
  };

  const persistOwnerProduct = (updatedProduct: Product, successToast: string) => {
    const prevProducts = products;
    setProducts((prev) => {
      const exists = prev.some((p) => p.id === updatedProduct.id);
      return exists
        ? prev.map((p) => (p.id === updatedProduct.id ? updatedProduct : p))
        : [updatedProduct, ...prev];
    });
    if (backendStatus === 'online') {
      saveProductToSupabase(updatedProduct)
        .then(() => showToast(successToast))
        .catch((error: unknown) => {
          setProducts(prevProducts);
          showToast(
            `Gagal menyimpan produk ke Supabase: ${
              error instanceof Error ? error.message : 'Kesalahan tidak diketahui.'
            }`
          );
        });
    } else {
      showToast(successToast);
    }
  };

  const persistOwnerProductDelete = (productId: string) => {
    const productToDelete = products.find((product) => product.id === productId);
    if (!productToDelete) return;
    const prevProducts = products;
    setProducts((prev) => prev.filter((product) => product.id !== productId));
    if (backendStatus === 'online') {
      deleteProductFromSupabase(productId)
        .then(() => showToast(`Produk "${productToDelete.name}" dihapus`))
        .catch((error: unknown) => {
          setProducts(prevProducts);
          showToast(
            `Gagal menghapus produk dari Supabase: ${
              error instanceof Error ? error.message : 'Kesalahan tidak diketahui.'
            }`
          );
        });
    } else {
      showToast(`Produk "${productToDelete.name}" dihapus`);
    }
  };

  const handleCreateOrder = async (newOrder: Order) => {
    if (backendStatus === 'online') {
      await createOrderInSupabase(newOrder);
    }
    setOrders((prev) => [newOrder, ...prev]);
    setCart([]);
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        role: 'owner',
        title: `Pesanan Baru #${newOrder.id}`,
        message: `${newOrder.buyerName} memesan ke ${newOrder.city} (${newOrder.shippingMethod}).`,
        time: 'Baru saja',
        read: false,
        orderId: newOrder.id,
        target: 'owner-orders',
      },
      ...prev,
    ]);
    showToast(`Pesanan #${newOrder.id} berhasil dibuat!`);
  };

  const handleSubmitReturn = async (orderId: string, request: ReturnRequest) => {
    const current = ordersRef.current.find((o) => o.id === orderId);
    if (!current) return;
    const updatedOrder: Order = { ...current, returnRequest: request };
    setReturnOrder((prev) => (prev ? { ...prev, returnRequest: request } : null));
    const saved = await persistBuyerOrderUpdate(
      updatedOrder,
      'Pengajuan retur berhasil dikirim ke Pemilik'
    );
    if (!saved) {
      setReturnOrder((prev) => (prev?.id === orderId ? current : prev));
      return;
    }
    setNotifications((prev) => [
      {
        id: `notif-return-request-${orderId}-${request.createdAt}`,
        role: 'owner',
        title: `Komplain / Retur Baru #${orderId}`,
        message: `Pembeli mengajukan retur: "${request.reason}"`,
        time: 'Baru saja',
        read: false,
        orderId,
        target: 'owner-returns',
      },
      ...prev,
    ]);
  };

  const handlePaymentPaid = (orderId: string, paymentProofImage: string) => {
    const current = ordersRef.current.find((o) => o.id === orderId);
    if (!current) return;
    const submittedAt =
      new Date().toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }) + ' WIB';
    const updatedOrder: Order = {
      ...current,
      paymentStatus: 'Menunggu Verifikasi',
      paymentProofSubmittedAt: submittedAt,
      paymentVerifiedAt: undefined,
      transactionRef: undefined,
      paymentProofImage,
    };
    setPaymentOrder((prev) => (prev?.id === orderId ? updatedOrder : prev));
    setNotifications((prev) => [
      {
        id: `notif-payment-proof-${orderId}-${Date.now()}`,
        role: 'owner',
        title: `Bukti Transfer #${orderId}`,
        message: `${current.buyerName} mengirim bukti pembayaran. Menunggu pemeriksaan pemilik.`,
        time: 'Baru saja',
        read: false,
        orderId,
        target: 'owner-orders',
      },
      ...prev,
    ]);
    persistBuyerOrderUpdate(updatedOrder, `Bukti transfer #${orderId} dikirim, menunggu ACC pemilik`);
  };

  const handleCancelOrder = (orderId: string, reason: string) => {
    const current = ordersRef.current.find((o) => o.id === orderId);
    if (!current) return;
    const updatedOrder: Order = {
      ...current,
      cancelled: true,
      cancelledAt: Date.now(),
      cancellationReason: reason,
    };
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        role: 'owner',
        title: `Pembatalan Pesanan #${orderId}`,
        message: reason,
        time: 'Baru saja',
        read: false,
        orderId,
        target: 'owner-orders',
      },
      ...prev,
    ]);
    persistBuyerOrderUpdate(updatedOrder, `Pesanan #${orderId} dibatalkan`);
  };

  const handleHideFromTracking = (orderId: string) => {
    const current = ordersRef.current.find((o) => o.id === orderId);
    if (!current) return;
    if (
      (!current.cancelled && current.status !== 'Sampai') ||
      current.returnRequest?.status === 'Menunggu ACC Pemilik'
    ) {
      showToast('Hanya pesanan selesai atau dibatalkan yang dapat disembunyikan.');
      return;
    }
    const updatedOrder: Order = { ...current, hiddenFromTracking: true };
    persistBuyerOrderUpdate(updatedOrder, `Pesanan #${orderId} dihapus dari daftar`);
  };

  const handleOwnerUpdateOrder = (orderId: string, updates: Partial<Order>) => {
    const current = ordersRef.current.find((o) => o.id === orderId);
    if (!current) return;
    const paymentApproved =
      current.paymentStatus === 'Menunggu Verifikasi' &&
      updates.paymentStatus === 'Sudah Bayar';
    if (
      updates.status &&
      !isBriPaymentApproved(current) &&
      !(paymentApproved && updates.status === 'Diproses')
    ) {
      showToast('Pesanan BRI belum dibayar atau belum di-ACC. Setujui bukti pembayaran sebelum memulai proses pesanan.');
      return;
    }
    const verifiedAt =
      new Date().toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }) + ' WIB';
    const transactionRef = paymentApproved
      ? `TRX-${orderId.replace('PU-', '')}${Math.floor(10 + Math.random() * 89)}`
      : undefined;
    const updatedOrder: Order = {
      ...current,
      ...updates,
      ...(paymentApproved
        ? {
            paymentVerifiedAt: verifiedAt,
            transactionRef,
          }
        : {}),
    };
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        role: 'buyer',
        title: paymentApproved
          ? `Pembayaran #${orderId} Disetujui`
          : `Update Pesanan #${orderId}`,
        message: paymentApproved
          ? 'Bukti transfer berhasil dikonfirmasi pemilik. Mohon tunggu pesanan diproses.'
          : `Status diperbarui: ${updates.status || 'Info pengiriman diperbarui'}`,
        time: 'Baru saja',
        read: false,
        orderId,
        target: 'buyer-orders',
      },
      ...prev,
    ]);
    persistOwnerOrderUpdate(
      updatedOrder,
      paymentApproved
        ? `Pembayaran #${orderId} berhasil dikonfirmasi`
        : `Status pesanan #${orderId} disinkronkan ke Pembeli`
    );
  };

  const handleOwnerSetOrderHidden = (orderId: string, hidden: boolean) => {
    const current = ordersRef.current.find((order) => order.id === orderId);
    if (
      !current ||
      (!current.cancelled && current.status !== 'Sampai') ||
      current.returnRequest?.status === 'Menunggu ACC Pemilik'
    ) {
      showToast('Hanya pesanan selesai atau dibatalkan tanpa retur yang menunggu ACC yang dapat disembunyikan.');
      return;
    }

    persistOwnerOrderUpdate(
      { ...current, hiddenFromOwner: hidden },
      hidden
        ? 'Pesanan disembunyikan dari daftar pemilik; laporan tetap tersimpan'
        : 'Pesanan ditampilkan kembali'
    );
  };

  const handleOwnerApproveReturn = (
    orderId: string,
    courierName: string,
    courierPhone: string,
    courierMethod: string,
    resolutionNote: string
  ) => {
    const current = ordersRef.current.find((o) => o.id === orderId);
    if (!current?.returnRequest) return;
    const updatedOrder: Order = {
      ...current,
      returnRequest: {
        ...current.returnRequest,
        status: 'Disetujui — Pengembalian via Kurir Lokal / Kargo',
        resolvedAt: new Date().toISOString(),
        courierName,
        courierPhone,
        courierMethod,
        resolutionNote,
      },
    };
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        role: 'buyer',
        title: `Retur #${orderId} Disetujui`,
        message: `Kurir ${courierName} (${courierPhone}) siap menjemput barang retur.`,
        time: 'Baru saja',
        read: false,
        orderId,
        target: 'buyer-orders',
      },
      ...prev,
    ]);
    persistOwnerOrderUpdate(updatedOrder, `Retur #${orderId} disetujui & kurir ditugaskan`);
  };

  const handleOwnerRejectReturn = (orderId: string, resolutionNote: string) => {
    const current = ordersRef.current.find((o) => o.id === orderId);
    if (!current?.returnRequest) return;
    const updatedOrder: Order = {
      ...current,
      returnRequest: {
        ...current.returnRequest,
        status: 'Ditolak Pemilik',
        resolvedAt: new Date().toISOString(),
        resolutionNote,
      },
    };
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        role: 'buyer',
        title: `Retur #${orderId} Belum Disetujui`,
        message: resolutionNote || 'Silakan hubungi F★TIH TANGGOK untuk informasi lebih lanjut.',
        time: 'Baru saja',
        read: false,
        orderId,
        target: 'buyer-orders',
      },
      ...prev,
    ]);
    persistOwnerOrderUpdate(updatedOrder, `Pengajuan retur #${orderId} ditolak`);
  };

  const handleUpdateBuyerProfile = async (updates: Partial<UserAccount>) => {
    if (!user) return;
    try {
      if (backendStatus === 'online') {
        await updateSupabaseProfile(user.id, updates);
      }
      setUser((prev) => (prev ? { ...prev, ...updates } : null));
      showToast('Profil pembeli berhasil diperbarui');
    } catch (error) {
      showToast(
        `Gagal memperbarui profil: ${
          error instanceof Error ? error.message : 'Kesalahan tidak diketahui.'
        }`
      );
    }
  };

  const persistBuyerSetting = (
    key: 'buyer_addresses' | 'buyer_notification_prefs' | 'buyer_security_prefs',
    value: SavedAddress[] | BuyerNotificationPrefs | BuyerSecurityPrefs
  ) => {
    if (backendStatus !== 'online' || user?.role !== 'buyer') return;
    saveBuyerSetting(user.id, key, value).catch((error: unknown) => {
      showToast(
        `Gagal menyimpan pengaturan ke Supabase: ${
          error instanceof Error ? error.message : 'Kesalahan tidak diketahui.'
        }`
      );
    });
  };

  const handleSelectPrimaryAddress = (addressId: string) => {
    const next = savedAddresses.map((a) => ({ ...a, isPrimary: a.id === addressId }));
    setSavedAddresses(next);
    persistBuyerSetting('buyer_addresses', next);
    const chosen = next.find((a) => a.id === addressId);
    if (chosen && user) {
      setUser((prev) =>
        prev ? { ...prev, address: chosen.address, city: chosen.city } : null
      );
      if (backendStatus === 'online') {
        void updateSupabaseProfile(user.id, { address: chosen.address, city: chosen.city }).catch(
          () => {}
        );
      }
      showToast(`Alamat utama diubah ke ${chosen.label}`);
    }
  };

  const handleAddAddress = (addr: Omit<SavedAddress, 'id'>) => {
    const created: SavedAddress = { ...addr, id: `addr-${Date.now()}` };
    const next = [created, ...savedAddresses.map((a) => ({ ...a, isPrimary: false }))];
    setSavedAddresses(next);
    persistBuyerSetting('buyer_addresses', next);
    if (user) {
      setUser((prev) =>
        prev ? { ...prev, address: created.address, city: created.city } : null
      );
      if (backendStatus === 'online') {
        void updateSupabaseProfile(user.id, {
          address: created.address,
          city: created.city,
        }).catch(() => {});
      }
    }
    showToast('Alamat pengiriman baru disimpan sebagai utama');
  };

  const handleDeleteAddress = (addressId: string) => {
    const next = savedAddresses.filter((a) => a.id !== addressId);
    setSavedAddresses(next);
    persistBuyerSetting('buyer_addresses', next);
    showToast('Alamat dihapus');
  };

  const handleChangePassword = async (currentPassword: string, newPassword: string) => {
    if (!user) throw new Error('Pengguna belum masuk.');
    if (backendStatus !== 'online') {
      throw new Error('Tidak terhubung ke Supabase.');
    }
    await updateSupabasePassword(user.contact, currentPassword, newPassword);
  };

  const roleNotifications = user
    ? notifications.filter((n) => n.role === user.role)
    : [];
  const unreadNotifCount = roleNotifications.filter((n) => !n.read).length;

  const markAllNotifsRead = () => {
    if (!user) return;
    setNotifications((prev) =>
      prev.map((n) => (n.role === user.role ? { ...n, read: true } : n))
    );
  };

  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);

  // Strict per-buyer data isolation: only show orders belonging to the logged-in buyer
  const buyerOrders =
    user?.role === 'buyer'
      ? orders.filter(
          (o) =>
            (o.buyerId === user.id ||
              o.buyerContact?.toLowerCase() === user.contact.toLowerCase()) &&
            !isBuyerOrderHistoryExpired(o)
        )
      : [];

  const buyerActiveOrderCount = buyerOrders.filter(
    (o) => o.status !== 'Sampai' && !o.cancelled && !o.hiddenFromTracking
  ).length;
  const ownerActiveOrderCount = orders.filter(
    (o) => o.status !== 'Sampai' && !o.cancelled
  ).length;
  const ownerPendingReturnCount = orders.filter(
    (o) => o.returnRequest?.status === 'Menunggu ACC Pemilik'
  ).length;

  const showBuyerBottomNav =
    user?.role === 'buyer' &&
    !returnOrder &&
    !isAccountSettingsOpen &&
    !isTransactionHistoryOpen &&
    !paymentOrder &&
    !isCheckoutOpen &&
    !selectedProduct;

  const showOwnerBottomNav = user?.role === 'owner';

  const activeBottomNav = showBuyerBottomNav ? (
    <BuyerBottomNav
      activeTab={buyerTab}
      onChange={(t) => setBuyerTab(t)}
      cartCount={cartCount}
      activeOrderCount={buyerActiveOrderCount}
    />
  ) : showOwnerBottomNav ? (
    <OwnerBottomNav
      activeTab={ownerTab}
      onChange={(t) => {
        setOpenCalcOnProducts(false);
        setOpenAddOnProducts(false);
        setOwnerTab(t);
      }}
      pendingCount={ownerActiveOrderCount}
      pendingReturnCount={ownerPendingReturnCount}
    />
  ) : undefined;

  if (!recoveryUrlState.active && (backendStatus === 'loading' || !hasFinishedIntro)) {
    return (
      <MobileShell>
        <AppSplash />
      </MobileShell>
    );
  }

  if (backendStatus === 'loading') {
    return (
      <MobileShell>
        <div className="flex flex-1 items-center justify-center bg-[#F4F9F4] text-sm font-semibold text-emerald-800">
          Menghubungkan database...
        </div>
      </MobileShell>
    );
  }

  return (
    <MobileShell
      toast={isPasswordRecovery ? null : toast}
      bottomNav={isPasswordRecovery ? undefined : activeBottomNav}
    >
      {/* 1. LOGIN / REGISTRATION SCREEN */}
      {(!user || isPasswordRecovery) && (
        <LoginScreen
          onLogin={handleLogin}
          isPasswordRecovery={isPasswordRecovery}
          passwordRecoveryError={passwordRecoveryError}
          onDismissPasswordRecoveryError={handleDismissPasswordRecoveryError}
          onPasswordResetComplete={handlePasswordResetComplete}
          backendMessage={backendMessage ?? undefined}
          isBackendOffline={backendStatus === 'offline'}
          onRetryBackend={initializeBackend}
        />
      )}

      {/* 2. STRICT BUYER FLOW */}
      {user && !isPasswordRecovery && user.role === 'buyer' && (
        <>
          {returnOrder ? (
            <ReturnRequestScreen
              order={orders.find((o) => o.id === returnOrder.id) || returnOrder}
              onBack={() => setReturnOrder(null)}
              onSubmitReturn={handleSubmitReturn}
            />
          ) : isAccountSettingsOpen ? (
            <AccountSettingsScreen
              user={user}
              addresses={savedAddresses}
              notifPrefs={buyerNotifPrefs}
              securityPrefs={buyerSecurityPrefs}
              onBack={() => setIsAccountSettingsOpen(false)}
              onUpdateProfile={handleUpdateBuyerProfile}
              onSelectPrimaryAddress={handleSelectPrimaryAddress}
              onAddAddress={handleAddAddress}
              onDeleteAddress={handleDeleteAddress}
              onUpdateNotifPrefs={(prefs) => {
                setBuyerNotifPrefs(prefs);
                persistBuyerSetting('buyer_notification_prefs', prefs);
                showToast('Pengaturan notifikasi disimpan');
              }}
              onUpdateSecurityPrefs={(prefs, pwdChanged) => {
                setBuyerSecurityPrefs(prefs);
                persistBuyerSetting('buyer_security_prefs', prefs);
                if (!pwdChanged) {
                  showToast('Pengaturan keamanan akun diperbarui');
                }
              }}
              onChangePassword={handleChangePassword}
            />
          ) : isTransactionHistoryOpen ? (
            <TransactionHistoryScreen
              orders={buyerOrders}
              onBack={() => setIsTransactionHistoryOpen(false)}
              onGoToTracking={() => {
                setIsTransactionHistoryOpen(false);
                setBuyerTab('orders');
              }}
              onGoHome={() => {
                setIsTransactionHistoryOpen(false);
                setBuyerTab('home');
              }}
            />
          ) : paymentOrder ? (
            <PaymentScreen
              order={orders.find((o) => o.id === paymentOrder.id) || paymentOrder}
              onBack={() => {
                setPaymentOrder(null);
                setBuyerTab('orders');
              }}
              onPaid={handlePaymentPaid}
              onGoToTracking={() => {
                setPaymentOrder(null);
                setBuyerTab('orders');
              }}
              onGoHome={() => {
                setPaymentOrder(null);
                setBuyerTab('home');
              }}
            />
          ) : isCheckoutOpen ? (
            <CheckoutScreen
              user={user}
              cart={cart}
              products={products}
              primaryAddress={savedAddresses.find((a) => a.isPrimary)}
              onBack={() => setIsCheckoutOpen(false)}
              onCreateOrder={handleCreateOrder}
              onProceedPayment={(order) => {
                setIsCheckoutOpen(false);
                setPaymentOrder(order);
              }}
              onGoToTracking={() => {
                setIsCheckoutOpen(false);
                setBuyerTab('orders');
              }}
              onGoHome={() => {
                setIsCheckoutOpen(false);
                setBuyerTab('home');
              }}
            />
          ) : selectedProduct ? (
            <ProductDetailScreen
              product={selectedProduct}
              isFavorite={favorites.includes(selectedProduct.id)}
              onToggleFavorite={(id) =>
                setFavorites((prev) =>
                  prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]
                )
              }
              onBack={() => setSelectedProduct(null)}
              onAddToCart={addToCart}
              onBuyNow={handleBuyNow}
              onChatOwner={() =>
                setCallTarget({
                  name: 'F★TIH TANGGOK',
                  phone: '0812-6700-1122',
                  roleLabel: 'Pemilik UMKM',
                  mode: 'whatsapp',
                })
              }
            />
          ) : (
            <>
              {buyerTab === 'home' && (
                <BuyerHomeScreen
                  user={user}
                  products={products}
                  unreadNotifs={unreadNotifCount}
                  onOpenNotifications={() => setNotifOpen(true)}
                  onSelectProduct={(p) => setSelectedProduct(p)}
                  onQuickAdd={(p) =>
                    addToCart(
                      p,
                      p.variants[0]?.label || p.sizeSpec,
                      p.price + (p.variants[0]?.priceDelta || 0),
                      1
                    )
                  }
                />
              )}
              {buyerTab === 'cart' && (
                <CartScreen
                  cart={cart}
                  products={products}
                  onUpdateQty={updateCartQty}
                  onRemoveItem={removeCartItem}
                  onCheckout={() => setIsCheckoutOpen(true)}
                  onBrowseProducts={() => setBuyerTab('home')}
                  onBack={() => setBuyerTab('home')}
                />
              )}
              {buyerTab === 'orders' && (
                <OrderTrackingScreen
                  orders={buyerOrders}
                  focusOrderId={focusBuyerOrderId}
                  onBack={() => setBuyerTab('home')}
                  onOpenReturn={(o) => setReturnOrder(o)}
                  onResumePayment={(order) => setPaymentOrder(order)}
                  onCancelOrder={handleCancelOrder}
                  onHideFromTracking={handleHideFromTracking}
                  onChatOwner={(order) =>
                    setCallTarget({
                      name: 'F★TIH TANGGOK',
                      phone: '0812-6700-1122',
                      roleLabel: `Tanya Pesanan #${order.id}`,
                      mode: 'whatsapp',
                    })
                  }
                  onOpenTransactions={() => setIsTransactionHistoryOpen(true)}
                />
              )}
              {buyerTab === 'profile' && (
                <BuyerProfileScreen
                  user={user}
                  orders={buyerOrders}
                  onLogout={handleLogout}
                  onBack={() => setBuyerTab('home')}
                  onOpenSettings={() => setIsAccountSettingsOpen(true)}
                  onOpenTransactions={() => setIsTransactionHistoryOpen(true)}
                />
              )}
            </>
          )}
        </>
      )}

      {/* 3. STRICT OWNER FLOW */}
      {user && !isPasswordRecovery && user.role === 'owner' && (
        <>
          {ownerTab === 'dashboard' && (
            <OwnerDashboardScreen
              products={products}
              orders={orders}
              unreadNotifs={unreadNotifCount}
              onOpenNotifications={() => setNotifOpen(true)}
              onNavigateTab={(t) => {
                setOpenCalcOnProducts(false);
                setOpenAddOnProducts(false);
                setOwnerTab(t);
              }}
              onOpenCalculator={() => {
                setOpenCalcOnProducts(true);
                setOpenAddOnProducts(false);
                setOwnerTab('products');
              }}
              onAddProduct={() => {
                setOpenAddOnProducts(true);
                setOpenCalcOnProducts(false);
                setOwnerTab('products');
              }}
              onLogout={handleLogout}
            />
          )}
          {ownerTab === 'products' && (
            <OwnerProductsScreen
              products={products}
              showCalculatorInitial={openCalcOnProducts}
              openAddInitial={openAddOnProducts}
              onToggleActive={(id) => {
                const target = products.find((p) => p.id === id);
                if (!target) return;
                const updated = { ...target, isActive: !target.isActive };
                persistOwnerProduct(
                  updated,
                  updated.isActive ? `Produk "${updated.name}" diaktifkan` : `Produk "${updated.name}" dinonaktifkan`
                );
              }}
              onAddProduct={(prod) => {
                persistOwnerProduct(prod, `Produk "${prod.name}" ditambahkan`);
              }}
              onUpdateProduct={(id, updates) => {
                const target = products.find((p) => p.id === id);
                if (!target) return;
                const updated = { ...target, ...updates };
                persistOwnerProduct(updated, 'Perubahan produk berhasil disimpan');
              }}
              onDeleteProduct={persistOwnerProductDelete}
              onBack={() => setOwnerTab('dashboard')}
            />
          )}
          {ownerTab === 'orders' && (
            <OwnerOrdersScreen
              orders={orders}
              focusOrderId={focusOwnerOrderId}
              onUpdateOrder={handleOwnerUpdateOrder}
              onSetOrderHidden={handleOwnerSetOrderHidden}
              onApproveReturn={handleOwnerApproveReturn}
              onRejectReturn={handleOwnerRejectReturn}
              onBack={() => setOwnerTab('dashboard')}
            />
          )}
          {ownerTab === 'returns' && (
            <OwnerOrdersScreen
              mode="returns"
              orders={orders}
              focusOrderId={focusOwnerOrderId}
              onUpdateOrder={handleOwnerUpdateOrder}
              onSetOrderHidden={handleOwnerSetOrderHidden}
              onApproveReturn={handleOwnerApproveReturn}
              onRejectReturn={handleOwnerRejectReturn}
              onBack={() => setOwnerTab('dashboard')}
            />
          )}
          {ownerTab === 'reports' && (
            <OwnerReportsScreen
              orders={orders}
              products={products}
              onDownload={(fileName) =>
                showToast(`File ${fileName} berhasil diunduh`)
              }
              onError={showToast}
              onBack={() => setOwnerTab('dashboard')}
            />
          )}
        </>
      )}

      {!isPasswordRecovery && (
        <>
          <CallModal target={callTarget} onClose={() => setCallTarget(null)} />
          <NotificationDrawer
            open={notifOpen}
            notifications={roleNotifications}
            onClose={() => setNotifOpen(false)}
            onMarkAllRead={markAllNotifsRead}
            onSelect={(notification) =>
              navigateToNotification({
                orderId: notification.orderId,
                target: notification.target,
                title: notification.title,
                notificationId: notification.id,
              })
            }
          />
        </>
      )}
    </MobileShell>
  );
}
