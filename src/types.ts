export type UserRole = 'buyer' | 'owner';

export type Category =
  | 'Semua'
  | 'Tangguk'
  | 'Tangguk Aquarium'
  | 'Keranjang Ikan'
  | 'Kerontong'
  | 'Jaring';

export interface ProductVariant {
  label: string;
  sizeSpec: string;
  priceDelta: number;
  image?: string;
}

export interface Product {
  id: string;
  name: string;
  category: Exclude<Category, 'Semua'>;
  sizeSpec: string;
  meshSpec: string;
  material: string;
  price: number;
  stock: number;
  image: string;
  description: string;
  variants: ProductVariant[];
  isActive: boolean;
  rating: number;
  soldCount: number;
  unit?: 'Gulung' | 'Meter' | 'Kilo' | 'Rol' | 'Unit';
  agentPrice?: number;
  storePrice?: number;
  retailPrice?: number;
}

export interface CartItem {
  productId: string;
  variantLabel: string;
  unitPrice: number;
  quantity: number;
}

export type OrderStatus =
  | 'Diproses'
  | 'Dikemas'
  | 'Dikirim'
  | 'Sampai';

export type ShippingMethod = 'Jemput Sendiri' | 'Antar Lokal' | 'Kargo Luar Kota';
export type PaymentMethod = 'QRIS' | 'Bank BCA' | 'COD';
export type PaymentStatus = 'Belum Bayar' | 'Sudah Bayar' | 'Bayar di Tempat';

export type DestinationCity =
  | 'Pekanbaru'
  | 'Bangkinang'
  | 'Pangkalan Kerinci'
  | 'Air Molek'
  | 'Teluk Kuantan'
  | 'Rokan Hulu'
  | 'Jambi';

export type ReturnStatus =
  | 'Menunggu ACC Pemilik'
  | 'Disetujui — Pengembalian via Kurir Lokal / Kargo'
  | 'Ditolak Pemilik';

export interface ReturnRequest {
  orderId: string;
  reason: string;
  photoUrl: string;
  createdAt: string;
  status: ReturnStatus;
  courierName?: string;
  courierPhone?: string;
  courierMethod?: string;
  resolutionNote?: string;
}

export interface OrderItem {
  productId: string;
  productName: string;
  variantLabel: string;
  image: string;
  unitPrice: number;
  quantity: number;
}

export interface Order {
  id: string;
  buyerId: string;
  buyerContact: string;
  createdAt: string;
  buyerName: string;
  buyerPhone: string;
  address: string;
  city: DestinationCity;
  shippingMethod: ShippingMethod;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentDeadline?: string;
  paymentVerifiedAt?: string;
  transactionRef?: string;
  buyerSharelock?: string;
  items: OrderItem[];
  subtotal: number;
  shippingCost: number;
  total: number;
  status: OrderStatus;
  driverName?: string;
  driverPhone?: string;
  driverVehicle?: string;
  estimatedTime?: string;
  returnRequest?: ReturnRequest;
  cancelled?: boolean;
  cancellationReason?: string;
  deliveredAt?: number;
  hiddenFromTracking?: boolean;
}

export interface UserAccount {
  id: string;
  name: string;
  contact: string;
  role: UserRole;
  buyerCategory?: string;
  city?: DestinationCity;
  address?: string;
}

export interface SavedAddress {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  city: DestinationCity;
  address: string;
  landmark: string;
  isPrimary: boolean;
}

export interface BuyerNotificationPrefs {
  orderStatus: boolean;
  paymentConfirm: boolean;
  returnUpdates: boolean;
  promos: boolean;
  newStock: boolean;
}

export interface BuyerSecurityPrefs {
  twoFactor: boolean;
  loginAlerts: boolean;
  lastPasswordChange: string;
}

export interface AppNotification {
  id: string;
  role: UserRole;
  title: string;
  message: string;
  time: string;
  read: boolean;
}
