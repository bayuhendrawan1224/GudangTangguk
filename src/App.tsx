import { useEffect, useState } from 'react';
import { MobileShell } from './components/MobileShell';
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
  clearAllStorage,
  loadFromStorage,
  saveToStorage,
  STORAGE_KEYS,
} from './utils/storage';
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

const DEFAULT_ADDRESSES: SavedAddress[] = [
  {
    id: 'addr-1',
    label: 'Rumah Utama',
    recipientName: 'Budi Santoso',
    phone: '0812-7654-3210',
    city: 'Pekanbaru',
    address: 'Jl. HR. Soebrantas Km 12, Panam',
    landmark: 'Dekat Masjid Al-Ikhlas',
    isPrimary: true,
  },
  {
    id: 'addr-2',
    label: 'Kolam Budidaya',
    recipientName: 'Budi Santoso',
    phone: '0812-7654-3210',
    city: 'Bangkinang',
    address: 'Jl. Lintas Kampar Km 4, Desa Salo',
    landmark: 'Sebelah jembatan sungai',
    isPrimary: false,
  },
];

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

export default function App() {
  const [user, setUser] = useState<UserAccount | null>(null);
  const [products, setProducts] = useState<Product[]>(() =>
    loadFromStorage(STORAGE_KEYS.PRODUCTS, INITIAL_PRODUCTS)
  );
  const [orders, setOrders] = useState<Order[]>(() =>
    loadFromStorage(STORAGE_KEYS.ORDERS, INITIAL_ORDERS)
  );
  const [notifications, setNotifications] = useState<AppNotification[]>(() =>
    loadFromStorage(STORAGE_KEYS.NOTIFICATIONS, INITIAL_NOTIFICATIONS)
  );
  const [registeredBuyers, setRegisteredBuyers] = useState<
    Array<{ account: UserAccount; password: string }>
  >(() => loadFromStorage(STORAGE_KEYS.REGISTERED_BUYERS, []));

  // Buyer state
  const [buyerTab, setBuyerTab] = useState<BuyerTab>('home');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [returnOrder, setReturnOrder] = useState<Order | null>(null);
  const [paymentOrder, setPaymentOrder] = useState<Order | null>(null);
  const [isAccountSettingsOpen, setIsAccountSettingsOpen] = useState(false);
  const [isTransactionHistoryOpen, setIsTransactionHistoryOpen] = useState(false);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>(() =>
    loadFromStorage(STORAGE_KEYS.BUYER_ADDRESSES, DEFAULT_ADDRESSES)
  );
  const [buyerNotifPrefs, setBuyerNotifPrefs] = useState<BuyerNotificationPrefs>(() =>
    loadFromStorage(STORAGE_KEYS.BUYER_NOTIF_PREFS, DEFAULT_NOTIF_PREFS)
  );
  const [buyerSecurityPrefs, setBuyerSecurityPrefs] = useState<BuyerSecurityPrefs>(() =>
    loadFromStorage(STORAGE_KEYS.BUYER_SECURITY_PREFS, DEFAULT_SECURITY_PREFS)
  );
  const [cart, setCart] = useState<CartItem[]>([
    {
      productId: 'prod-1',
      variantLabel: 'Ukuran L (45 cm)',
      unitPrice: 45000,
      quantity: 1,
    },
  ]);

  // Owner state
  const [ownerTab, setOwnerTab] = useState<OwnerTab>('dashboard');
  const [openCalcOnProducts, setOpenCalcOnProducts] = useState(false);
  const [openAddOnProducts, setOpenAddOnProducts] = useState(false);

  // Shared UI modals
  const [callTarget, setCallTarget] = useState<CallTarget | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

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
    saveToStorage(STORAGE_KEYS.REGISTERED_BUYERS, registeredBuyers);
  }, [registeredBuyers]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.BUYER_ADDRESSES, savedAddresses);
  }, [savedAddresses]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.BUYER_NOTIF_PREFS, buyerNotifPrefs);
  }, [buyerNotifPrefs]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.BUYER_SECURITY_PREFS, buyerSecurityPrefs);
  }, [buyerSecurityPrefs]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const showToast = (msg: string) => setToast(msg);

  const handleResetAllData = () => {
    clearAllStorage();
    setProducts(INITIAL_PRODUCTS);
    setOrders(INITIAL_ORDERS);
    setNotifications(INITIAL_NOTIFICATIONS);
    setRegisteredBuyers([]);
    setSavedAddresses(DEFAULT_ADDRESSES);
    setBuyerNotifPrefs(DEFAULT_NOTIF_PREFS);
    setBuyerSecurityPrefs(DEFAULT_SECURITY_PREFS);
    showToast('Data awal aplikasi berhasil dipulihkan');
  };

  const handleLogin = (account: UserAccount) => {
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
        : 'Masuk ke Dasbor Penjual Pak Ujang'
    );
  };

  const handleLogout = () => {
    setUser(null);
    setSelectedProduct(null);
    setIsCheckoutOpen(false);
    setReturnOrder(null);
    setPaymentOrder(null);
    setIsAccountSettingsOpen(false);
    setIsTransactionHistoryOpen(false);
    setNotifOpen(false);
    showToast('Anda telah keluar dari akun');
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

  const handleCreateOrder = (newOrder: Order) => {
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
      },
      ...prev,
    ]);
    showToast(`Pesanan #${newOrder.id} berhasil dibuat!`);
  };

  const handleSubmitReturn = (orderId: string, request: ReturnRequest) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, returnRequest: request } : o))
    );
    setReturnOrder((prev) => (prev ? { ...prev, returnRequest: request } : null));
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        role: 'owner',
        title: `Pengajuan Retur #${orderId}`,
        message: `Pembeli mengajukan retur: "${request.reason}"`,
        time: 'Baru saja',
        read: false,
      },
      ...prev,
    ]);
    showToast('Pengajuan retur berhasil dikirim ke Pemilik');
  };

  const handlePaymentPaid = (orderId: string) => {
    const verifiedAt =
      new Date().toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }) + ' WIB';
    const transactionRef = `TRX-${orderId.replace('PU-', '')}${Math.floor(10 + Math.random() * 89)}`;
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId
          ? {
              ...order,
              paymentStatus: 'Sudah Bayar',
              paymentVerifiedAt: verifiedAt,
              transactionRef,
            }
          : order
      )
    );
    setPaymentOrder((prev) =>
      prev?.id === orderId
        ? {
            ...prev,
            paymentStatus: 'Sudah Bayar',
            paymentVerifiedAt: verifiedAt,
            transactionRef,
          }
        : prev
    );
    showToast(`Bukti pembayaran #${orderId} terverifikasi`);
  };

  const handleCancelOrder = (orderId: string, reason: string) => {
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId
          ? { ...order, cancelled: true, cancellationReason: reason }
          : order
      )
    );
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        role: 'owner',
        title: `Pembatalan Pesanan #${orderId}`,
        message: reason,
        time: 'Baru saja',
        read: false,
      },
      ...prev,
    ]);
    showToast(`Pesanan #${orderId} dibatalkan`);
  };

  const handleHideFromTracking = (orderId: string) => {
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId ? { ...order, hiddenFromTracking: true } : order
      )
    );
    showToast(`Pesanan #${orderId} dihapus dari tracking`);
  };

  const handleOwnerUpdateOrder = (orderId: string, updates: Partial<Order>) => {
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, ...updates } : o)));
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        role: 'buyer',
        title: `Update Pesanan #${orderId}`,
        message: `Status diperbarui: ${updates.status || 'Info pengiriman diperbarui'}`,
        time: 'Baru saja',
        read: false,
      },
      ...prev,
    ]);
    showToast(`Status pesanan #${orderId} disinkronkan ke Pembeli`);
  };

  const handleOwnerApproveReturn = (
    orderId: string,
    courierName: string,
    courierPhone: string,
    courierMethod: string,
    resolutionNote: string
  ) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId && o.returnRequest
          ? {
              ...o,
              returnRequest: {
                ...o.returnRequest,
                status: 'Disetujui — Pengembalian via Kurir Lokal / Kargo',
                courierName,
                courierPhone,
                courierMethod,
                resolutionNote,
              },
            }
          : o
      )
    );
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        role: 'buyer',
        title: `Retur #${orderId} Disetujui`,
        message: `Kurir ${courierName} (${courierPhone}) siap menjemput barang retur.`,
        time: 'Baru saja',
        read: false,
      },
      ...prev,
    ]);
    showToast(`Retur #${orderId} disetujui & kurir ditugaskan`);
  };

  const handleOwnerRejectReturn = (orderId: string, resolutionNote: string) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId && o.returnRequest
          ? {
              ...o,
              returnRequest: {
                ...o.returnRequest,
                status: 'Ditolak Pemilik',
                resolutionNote,
              },
            }
          : o
      )
    );
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        role: 'buyer',
        title: `Retur #${orderId} Belum Disetujui`,
        message: resolutionNote || 'Silakan hubungi Pak Ujang untuk informasi lebih lanjut.',
        time: 'Baru saja',
        read: false,
      },
      ...prev,
    ]);
    showToast(`Pengajuan retur #${orderId} ditolak`);
  };

  const handleUpdateBuyerProfile = (updates: Partial<UserAccount>) => {
    setUser((prev) => (prev ? { ...prev, ...updates } : null));
    showToast('Profil pembeli berhasil diperbarui');
  };

  const handleSelectPrimaryAddress = (addressId: string) => {
    setSavedAddresses((prev) =>
      prev.map((a) => ({ ...a, isPrimary: a.id === addressId }))
    );
    const chosen = savedAddresses.find((a) => a.id === addressId);
    if (chosen) {
      setUser((prev) =>
        prev ? { ...prev, address: chosen.address, city: chosen.city } : null
      );
      showToast(`Alamat utama diubah ke ${chosen.label}`);
    }
  };

  const handleAddAddress = (addr: Omit<SavedAddress, 'id'>) => {
    const created: SavedAddress = { ...addr, id: `addr-${Date.now()}` };
    setSavedAddresses((prev) => [
      created,
      ...prev.map((a) => ({ ...a, isPrimary: false })),
    ]);
    setUser((prev) =>
      prev ? { ...prev, address: created.address, city: created.city } : null
    );
    showToast('Alamat pengiriman baru disimpan sebagai utama');
  };

  const handleDeleteAddress = (addressId: string) => {
    setSavedAddresses((prev) => prev.filter((a) => a.id !== addressId));
    showToast('Alamat dihapus');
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
            o.buyerId === user.id ||
            o.buyerContact?.toLowerCase() === user.contact.toLowerCase()
        )
      : [];

  const buyerActiveOrderCount = buyerOrders.filter(
    (o) => o.status !== 'Sampai' && !o.cancelled && !o.hiddenFromTracking
  ).length;
  const ownerActiveOrderCount = orders.filter(
    (o) => o.status !== 'Sampai' && !o.cancelled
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
    />
  ) : undefined;

  return (
    <MobileShell toast={toast} bottomNav={activeBottomNav}>
      {/* 1. LOGIN / REGISTRATION SCREEN */}
      {!user && (
        <LoginScreen
          onLogin={handleLogin}
          registeredBuyers={registeredBuyers}
          onRegisterBuyer={(acc, pwd) =>
            setRegisteredBuyers((prev) => [
              { account: acc, password: pwd },
              ...prev.filter((b) => b.account.id !== acc.id),
            ])
          }
          onResetData={handleResetAllData}
        />
      )}

      {/* 2. STRICT BUYER FLOW */}
      {user && user.role === 'buyer' && (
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
                showToast('Pengaturan notifikasi disimpan');
              }}
              onUpdateSecurityPrefs={(prefs, pwdChanged) => {
                setBuyerSecurityPrefs(prefs);
                showToast(
                  pwdChanged
                    ? 'Kata sandi akun berhasil diperbarui'
                    : 'Pengaturan keamanan akun diperbarui'
                );
              }}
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
                  name: 'Pak Ujang',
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
                  onBack={() => setBuyerTab('home')}
                  onOpenReturn={(o) => setReturnOrder(o)}
                  onResumePayment={(order) => setPaymentOrder(order)}
                  onCancelOrder={handleCancelOrder}
                  onHideFromTracking={handleHideFromTracking}
                  onChatOwner={(order) =>
                    setCallTarget({
                      name: 'Pak Ujang',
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
      {user && user.role === 'owner' && (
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
              onResetData={handleResetAllData}
            />
          )}
          {ownerTab === 'products' && (
            <OwnerProductsScreen
              products={products}
              showCalculatorInitial={openCalcOnProducts}
              openAddInitial={openAddOnProducts}
              onToggleActive={(id) =>
                setProducts((prev) =>
                  prev.map((p) => (p.id === id ? { ...p, isActive: !p.isActive } : p))
                )
              }
              onAddProduct={(prod) => {
                setProducts((prev) => [prod, ...prev]);
                showToast(`Produk "${prod.name}" ditambahkan`);
              }}
              onUpdateProduct={(id, updates) => {
                setProducts((prev) =>
                  prev.map((p) => (p.id === id ? { ...p, ...updates } : p))
                );
                showToast('Perubahan produk berhasil disimpan');
              }}
              onBack={() => setOwnerTab('dashboard')}
            />
          )}
          {ownerTab === 'orders' && (
            <OwnerOrdersScreen
              orders={orders}
              onUpdateOrder={handleOwnerUpdateOrder}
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
              onBack={() => setOwnerTab('dashboard')}
            />
          )}
        </>
      )}

      <CallModal target={callTarget} onClose={() => setCallTarget(null)} />
      <NotificationDrawer
        open={notifOpen}
        notifications={roleNotifications}
        onClose={() => setNotifOpen(false)}
        onMarkAllRead={markAllNotifsRead}
      />
    </MobileShell>
  );
}
