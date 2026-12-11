import React, { useState } from 'react';
import {
  ArrowLeft,
  Copy,
  CreditCard,
  ExternalLink,
  MapPin,
  Navigation,
  Truck,
} from 'lucide-react';
import {
  CartItem,
  DestinationCity,
  Order,
  PaymentMethod,
  Product,
  SavedAddress,
  ShippingMethod,
  UserAccount,
} from '../../types';
import { DESTINATION_CITIES } from '../../data/initialData';
import { calculateShippingCost, formatRupiah, generateOrderId } from '../../utils/format';
import { PaymentProofScreen } from './PaymentProofScreen';

const OWNER_LOCATION_URL = 'https://maps.app.goo.gl/3U9sVzoBH31q4jxZ6';
const parseGoogleMapsUrl = (value: string): URL | null => {
  try {
    const url = new URL(value.trim());
    const hosts = ['maps.app.goo.gl', 'maps.google.com', 'google.com', 'www.google.com'];
    return url.protocol === 'https:' && hosts.includes(url.hostname) ? url : null;
  } catch {
    return null;
  }
};

interface CheckoutScreenProps {
  user: UserAccount;
  cart: CartItem[];
  products: Product[];
  primaryAddress?: SavedAddress;
  onBack: () => void;
  onCreateOrder: (order: Order) => Promise<void> | void;
  onProceedPayment: (order: Order) => void;
  onGoToTracking: () => void;
  onGoHome: () => void;
}

export const CheckoutScreen: React.FC<CheckoutScreenProps> = ({
  user,
  cart,
  products,
  primaryAddress,
  onBack,
  onCreateOrder,
  onProceedPayment,
  onGoToTracking,
  onGoHome,
}) => {
  const [name, setName] = useState(primaryAddress?.recipientName || user.name);
  const [phone, setPhone] = useState(
    primaryAddress?.phone || (user.contact.includes('@') ? '0812-7654-3210' : user.contact)
  );
  const [address, setAddress] = useState(
    primaryAddress?.address || user.address || 'Jl. HR. Soebrantas Km 12, Panam'
  );
  const [landmark, setLandmark] = useState(
    primaryAddress?.landmark && primaryAddress.landmark !== '-'
      ? primaryAddress.landmark
      : 'Dekat Masjid Al-Ikhlas'
  );
  const [city, setCity] = useState<DestinationCity>(
    primaryAddress?.city || user.city || 'Pekanbaru'
  );
  const [shipping, setShipping] = useState<ShippingMethod>('Antar Lokal');
  const [payment, setPayment] = useState<PaymentMethod>('Bank BRI');
  const [sharelock, setSharelock] = useState('');
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [locationMessage, setLocationMessage] = useState('');
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const subtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const shippingCost = calculateShippingCost(city, shipping);
  const total = subtotal + shippingCost;
  const paymentOptions: [PaymentMethod, string][] =
    shipping === 'Jemput Sendiri'
      ? [['COD', 'Bayar tunai saat mengambil pesanan']]
      : [
        ['Bank BRI', 'Transfer ke rekening F★TIH TANGGOK'],
          ['COD', 'Bayar tunai saat barang diterima'],
        ];

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard can be unavailable in embedded previews.
    }
  };

  const openMaps = () => {
    const mapUrl = parseGoogleMapsUrl(sharelock);
    if (!mapUrl) {
      setLocationError('Gunakan lokasi saat ini atau masukkan tautan Google Maps yang valid.');
      return;
    }
    window.open(mapUrl.href, '_blank', 'noopener,noreferrer');
  };

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLocationError('Browser ini tidak mendukung akses lokasi.');
      return;
    }

    setLocationError('');
    setLocationMessage('');
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setSharelock(
          `https://www.google.com/maps?q=${coords.latitude},${coords.longitude}`
        );
        setLocationMessage('Lokasi saat ini berhasil digunakan.');
        setIsLocating(false);
      },
      (geoError) => {
        const message =
          geoError.code === geoError.PERMISSION_DENIED
            ? 'Izin lokasi ditolak. Izinkan akses lokasi di pengaturan aplikasi atau browser lalu coba lagi.'
            : geoError.code === geoError.POSITION_UNAVAILABLE
              ? 'Lokasi perangkat tidak tersedia. Periksa GPS atau koneksi lalu coba lagi.'
              : 'Permintaan lokasi terlalu lama. Coba lagi.';
        setLocationError(message);
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

  const buildOrder = (): Order => {
    const id = generateOrderId();
    const now = new Date();
    const nowStr =
      now.toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }) + ' WIB';
    return {
      id,
      buyerId: user.id,
      buyerContact: user.contact,
      createdAt: 'Baru saja',
      createdAtIso: now.toISOString(),
      buyerName: name.trim(),
      buyerPhone: phone.trim(),
      address: `${address.trim()} • Patokan: ${landmark.trim()}`,
      city,
      shippingMethod: shipping,
      paymentMethod: payment,
      paymentStatus: payment === 'COD' ? 'Bayar di Tempat' : 'Belum Bayar',
      paymentDeadline: payment === 'COD' ? undefined : 'Hari ini, 23:59 WIB',
      paymentVerifiedAt: payment === 'COD' ? nowStr : undefined,
      transactionRef:
        payment === 'COD'
          ? `TRX-${id.replace('PU-', '')}${Math.floor(10 + Math.random() * 89)}`
          : undefined,
      buyerSharelock: shipping === 'Jemput Sendiri' ? '' : sharelock.trim(),
      items: cart.map((item) => {
        const product = products.find((p) => p.id === item.productId);
        if (!product) {
          throw new Error('Produk di keranjang tidak lagi tersedia.');
        }
        return {
          productId: item.productId,
          productName: product.name,
          variantLabel: item.variantLabel,
          image: product.image,
          unitPrice: item.unitPrice,
          quantity: item.quantity,
        };
      }),
      subtotal,
      shippingCost,
      total,
      status: 'Diproses',
    };
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !address.trim() || !landmark.trim()) {
      setError('Lengkapi data penerima, alamat, dan patokan lokasi.');
      return;
    }
    if (cart.length === 0) {
      setError('Keranjang belanja kosong.');
      return;
    }
    if (shipping !== 'Jemput Sendiri' && !parseGoogleMapsUrl(sharelock)) {
      setError('Pilih lokasi tujuan atau masukkan tautan Google Maps untuk pengiriman.');
      return;
    }
    setError('');
    setIsSubmitting(true);
    try {
      const order = buildOrder();
      await onCreateOrder(order);
      if (payment === 'COD') setCreatedOrder(order);
      else onProceedPayment(order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat pesanan.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (createdOrder) {
    return (
      <PaymentProofScreen
        order={createdOrder}
        onGoToTracking={onGoToTracking}
        onGoHome={onGoHome}
      />
    );
  }

  return (
    <div className="flex-1 bg-[#F4F9F4] pb-6">
      <div className="bg-pakujang-header px-5 pt-5 pb-7 rounded-b-[32px] text-white flex items-center gap-3">
        <button onClick={onBack} className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center"><ArrowLeft className="w-5 h-5" /></button>
        <div><h1 className="text-lg font-extrabold">Checkout</h1><p className="text-xs text-lime-100">Alamat, pengiriman, dan pembayaran</p></div>
      </div>

      <form onSubmit={submit} className="px-5 mt-4 space-y-3.5">
        {error && <div className="bg-red-50 border border-red-200 text-red-700 text-xs font-semibold p-3 rounded-xl">{error}</div>}
        <section className="bg-white rounded-[22px] p-4 card-shadow space-y-3">
          <h2 className="text-xs font-extrabold uppercase tracking-wide flex items-center gap-2"><MapPin className="w-4 h-4 text-emerald-700" /> Data Penerima</h2>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Nama Penerima" value={name} onChange={setName} />
            <Field label="No. HP / WhatsApp" value={phone} onChange={setPhone} />
          </div>
          <Field label="Alamat Lengkap" value={address} onChange={setAddress} />
          <Field label="Patokan Lokasi" value={landmark} onChange={setLandmark} />
          <label className="block">
            <span className="text-[10px] font-bold text-slate-600 block mb-1">Kota Tujuan</span>
            <select value={city} onChange={(e) => setCity(e.target.value as DestinationCity)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold">
              {DESTINATION_CITIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
        </section>

        <section className="bg-white rounded-[22px] p-4 card-shadow space-y-3">
          <h2 className="text-xs font-extrabold uppercase tracking-wide flex items-center gap-2"><Truck className="w-4 h-4 text-emerald-700" /> Pilihan Pengiriman</h2>
          <div className="grid grid-cols-3 gap-2">
            {(['Jemput Sendiri', 'Antar Lokal', 'Kargo Luar Kota'] as ShippingMethod[]).map((method) => (
              <button type="button" key={method} onClick={() => {
                setShipping(method);
                setPayment(method === 'Jemput Sendiri' ? 'COD' : 'Bank BRI');
              }} className={`p-2.5 rounded-xl border text-left ${shipping === method ? 'bg-emerald-50 border-emerald-600' : 'border-slate-200'}`}>
                <span className="block text-[10px] font-extrabold">{method}</span>
                <span className="text-[9px] font-bold text-emerald-700">{calculateShippingCost(city, method) === 0 ? 'Gratis' : formatRupiah(calculateShippingCost(city, method))}</span>
              </button>
            ))}
          </div>
        </section>

        {shipping === 'Jemput Sendiri' ? (
          <PickupInfo onCopy={copyText} />
        ) : (
          <section className="bg-white rounded-[22px] p-4 card-shadow space-y-3">
            <h2 className="text-xs font-extrabold uppercase tracking-wide">Titik Lokasi Pembeli <span className="text-red-600">*</span></h2>
            <p className="text-[10px] text-slate-500">
              Wajib untuk pengiriman. Gunakan lokasi saat ini atau tempel tautan tujuan di Google Maps.
            </p>
            <div className="relative w-full h-28 rounded-2xl overflow-hidden bg-emerald-50 border border-emerald-200">
              <div className="absolute inset-0 opacity-50" style={{ backgroundImage: 'linear-gradient(#86efac 1px, transparent 1px), linear-gradient(90deg, #86efac 1px, transparent 1px)', backgroundSize: '24px 24px' }} />
              <button
                type="button"
                onClick={openMaps}
                disabled={!parseGoogleMapsUrl(sharelock)}
                aria-label="Buka titik lokasi pembeli di Google Maps"
                className="absolute left-[45%] top-[35%] text-emerald-700 disabled:opacity-50"
              >
                <MapPin className="w-8 h-8 fill-emerald-600 text-white" />
              </button>
              <div className="absolute bottom-2 left-2 right-2 bg-white/95 rounded-xl p-2 flex items-center justify-between">
                <span className="text-[10px] font-bold text-slate-700">
                  {locationMessage || (sharelock ? 'Ketuk pin untuk membuka lokasi' : 'Lokasi belum dipilih')}
                </span>
                <button
                  type="button"
                  onClick={useCurrentLocation}
                  disabled={isLocating}
                  className="text-[9px] font-bold text-emerald-700 flex items-center gap-1 disabled:opacity-60"
                >
                  <Navigation className="w-3 h-3" />
                  {isLocating ? 'Mencari lokasi...' : 'Gunakan Lokasi Saat Ini'}
                </button>
              </div>
            </div>
            {locationError && (
              <p role="alert" className="text-[10px] font-semibold text-red-600">
                {locationError}
              </p>
            )}
            <Field
              label="Link Sharelock Lokasi Pembeli"
              value={sharelock}
              onChange={(value) => {
                setSharelock(value);
                setLocationMessage('');
                setLocationError('');
              }}
              placeholder="Gunakan lokasi saat ini atau tempel tautan Google Maps"
            />
            <div className="grid grid-cols-2 gap-2">
              <button type="button" disabled={!sharelock} onClick={() => copyText(sharelock)} className="py-2.5 rounded-xl border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-50"><Copy className="w-3.5 h-3.5" /> Salin</button>
              <button type="button" disabled={!parseGoogleMapsUrl(sharelock)} onClick={openMaps} className="py-2.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-50"><ExternalLink className="w-3.5 h-3.5" /> Buka Maps</button>
            </div>
          </section>
        )}

        <section className="bg-white rounded-[22px] p-4 card-shadow space-y-3">
          <h2 className="text-xs font-extrabold uppercase tracking-wide flex items-center gap-2"><CreditCard className="w-4 h-4 text-emerald-700" /> Metode Pembayaran</h2>
          <div className="space-y-2">
            {paymentOptions.map(([method, note]) => (
              <button type="button" key={method} onClick={() => setPayment(method)} className={`w-full p-3 rounded-xl border text-left flex justify-between ${payment === method ? 'bg-emerald-50 border-emerald-600' : 'border-slate-200'}`}>
                <span><span className="block text-xs font-extrabold">{method === 'COD' ? 'COD (Bayar di Tempat)' : method}</span><span className="text-[10px] text-slate-500">{note}</span></span>
                <span className={`w-4 h-4 rounded-full border-2 mt-1 ${payment === method ? 'border-emerald-600 bg-emerald-600 shadow-[inset_0_0_0_3px_white]' : 'border-slate-300'}`} />
              </button>
            ))}
          </div>
        </section>

        <div className="bg-[#14532D] text-white rounded-[22px] p-4">
          <div className="flex justify-between text-xs text-lime-100"><span>Subtotal + Ongkir</span><span>{formatRupiah(subtotal)} + {formatRupiah(shippingCost)}</span></div>
          <div className="flex justify-between items-end mt-2"><span className="text-sm font-bold">Total Bayar</span><span className="text-xl font-extrabold">{formatRupiah(total)}</span></div>
        </div>
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full py-4 rounded-2xl bg-pakujang-btn text-white text-sm font-bold shadow-lg disabled:opacity-60"
        >
          {isSubmitting ? 'Menyimpan Pesanan...' : 'Buat Pesanan'}
        </button>
      </form>
    </div>
  );
};

const Field = ({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string }) => (
  <label className="block">
    <span className="text-[10px] font-bold text-slate-600 block mb-1">{label}</span>
    <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500" />
  </label>
);

export const ReceiptCard = ({ order }: { order: Order }) => (
  <div className="bg-white rounded-[22px] p-4 card-shadow space-y-2.5">
    <div className="flex justify-between"><span className="text-xs font-extrabold">Nota Digital #{order.id}</span><span className="text-[10px] font-bold text-emerald-700">{order.paymentStatus}</span></div>
    {order.items.map((item) => <div key={`${item.productId}-${item.variantLabel}`} className="flex justify-between text-xs"><span>{item.quantity}x {item.productName}</span><span className="font-bold">{formatRupiah(item.unitPrice * item.quantity)}</span></div>)}
    <div className="border-t border-dashed border-emerald-200 pt-2 flex justify-between"><span className="text-sm font-extrabold">Total</span><span className="text-base font-extrabold text-emerald-800">{formatRupiah(order.total)}</span></div>
  </div>
);

export const PickupInfo = ({ onCopy }: { onCopy: (text: string) => void }) => {
  return (
    <div className="bg-white rounded-[22px] p-4 card-shadow space-y-3">
      <div><p className="text-xs font-extrabold">Lokasi Pengambilan F★TIH TANGGOK</p><p className="text-[11px] text-slate-600 mt-1">Buka pin lokasi pemilik untuk melihat rute pengambilan.</p></div>
      <div className="relative h-24 rounded-2xl bg-emerald-50 overflow-hidden border border-emerald-200">
        <div className="absolute inset-0 opacity-50" style={{ backgroundImage: 'linear-gradient(#86efac 1px, transparent 1px), linear-gradient(90deg, #86efac 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
        <button
          type="button"
          onClick={() => window.open(OWNER_LOCATION_URL, '_blank', 'noopener,noreferrer')}
          aria-label="Buka lokasi pengambilan F★TIH TANGGOK di Google Maps"
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
        >
          <MapPin className="w-8 h-8 text-emerald-700 fill-emerald-600" />
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => window.open(OWNER_LOCATION_URL, '_blank', 'noopener,noreferrer')} className="py-2.5 rounded-xl bg-pakujang-btn text-white text-[10px] font-bold">Buka Google Maps</button>
        <button type="button" onClick={() => onCopy(OWNER_LOCATION_URL)} className="py-2.5 rounded-xl border border-emerald-200 text-emerald-700 text-[10px] font-bold">Salin Link Sharelock Pemilik</button>
      </div>
    </div>
  );
};
