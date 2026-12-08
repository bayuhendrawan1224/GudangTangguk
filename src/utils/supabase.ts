import { createClient } from '@supabase/supabase-js';
import { DESTINATION_CITIES } from '../data/initialData';
import {
  BuyerNotificationPrefs,
  BuyerSecurityPrefs,
  Order,
  Product,
  SavedAddress,
  UserAccount,
  UserRole,
} from '../types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

export const supabase = createClient(
  supabaseUrl || 'https://project-not-configured.supabase.co',
  supabaseKey || 'project-not-configured'
);

function requireSupabaseConfig(): void {
  if (!isSupabaseConfigured) {
    throw new Error('Isi VITE_SUPABASE_URL dan VITE_SUPABASE_PUBLISHABLE_KEY di file .env.');
  }
}

function formatSupabaseErrorMessage(rawMessage: string): string {
  const msg = rawMessage.toLowerCase();
  if (msg.includes('invalid login credentials')) {
    return 'Email/No. HP atau kata sandi salah.';
  }
  if (msg.includes('email not confirmed')) {
    return 'Email belum dikonfirmasi. Cek kotak masuk/spam email Anda, atau matikan "Confirm email" di Supabase Auth.';
  }
  if (msg.includes('phone logins are disabled') || msg.includes('unsupported phone provider')) {
    return 'Login Nomor HP belum diaktifkan di Supabase. Gunakan Email untuk daftar/masuk, atau aktifkan provider Phone di Supabase Authentication.';
  }
  if (msg.includes('user already registered')) {
    return 'Email atau Nomor HP ini sudah terdaftar. Silakan langsung masuk.';
  }
  if (msg.includes('password should be at least')) {
    return 'Kata sandi minimal 6 karakter.';
  }
  if (msg.includes('auth session missing')) {
    return 'Sesi pemulihan tidak ditemukan atau tautannya sudah kedaluwarsa. Minta tautan pemulihan baru.';
  }
  if (msg.includes('pembeli tidak diizinkan mengubah detail pesanan ini')) {
    return 'Supabase menganggap akun aktif sebagai pembeli untuk pesanan ini. Pastikan profil akun pemilik memiliki role "owner", lalu keluar dan masuk kembali dengan akun pemilik.';
  }
  if (msg.includes('row-level security')) {
    return 'Akses ditolak oleh kebijakan keamanan database (RLS).';
  }
  if (msg.includes('failed to fetch') || msg.includes('network')) {
    return 'Tidak dapat menghubungi server Supabase. Periksa koneksi internet dan URL di file .env.';
  }
  return rawMessage;
}

function throwIfError(error: { message: string } | null): void {
  if (error) throw new Error(formatSupabaseErrorMessage(error.message));
}

interface ProfileRow {
  id: string;
  name: string;
  contact: string;
  role: UserRole;
  buyer_category: string | null;
  city: string | null;
  address: string | null;
}

function accountFromProfile(profile: ProfileRow): UserAccount {
  const city = DESTINATION_CITIES.find((destination) => destination === profile.city);
  return {
    id: profile.id,
    name: profile.name,
    contact: profile.contact,
    role: profile.role,
    buyerCategory: profile.buyer_category ?? undefined,
    city,
    address: profile.address ?? undefined,
  };
}

async function getAccountForUser(userId: string): Promise<UserAccount> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, name, contact, role, buyer_category, city, address')
    .eq('id', userId)
    .single();
  throwIfError(error);
  if (!data) throw new Error('Profil akun Supabase tidak ditemukan.');
  return accountFromProfile(data as ProfileRow);
}

export async function restoreSupabaseSession(): Promise<UserAccount | null> {
  requireSupabaseConfig();
  const { data, error } = await supabase.auth.getSession();
  throwIfError(error);
  if (!data.session) return null;
  try {
    return await getAccountForUser(data.session.user.id);
  } catch (profileError) {
    await supabase.auth.signOut();
    throw profileError;
  }
}

function normalizePhone(contact: string): string {
  const digits = contact.replace(/[^\d+]/g, '');
  if (digits.startsWith('+')) return `+${digits.slice(1).replace(/\D/g, '')}`;
  if (digits.startsWith('0')) return `+62${digits.slice(1).replace(/\D/g, '')}`;
  if (digits.startsWith('62')) return `+${digits.replace(/\D/g, '')}`;
  throw new Error('Nomor HP harus memakai format Indonesia, contoh 0812... atau +62812....');
}

function authIdentifier(contact: string): { email: string } | { phone: string } {
  return contact.includes('@')
    ? { email: contact.trim().toLowerCase() }
    : { phone: normalizePhone(contact) };
}

export async function signInToSupabase(
  contact: string,
  password: string,
  expectedRole: UserRole
): Promise<UserAccount> {
  requireSupabaseConfig();
  const { data, error } = await supabase.auth.signInWithPassword({
    ...authIdentifier(contact),
    password,
  });
  throwIfError(error);
  if (!data.user) throw new Error('Supabase tidak mengembalikan akun pengguna.');

  let account: UserAccount;
  try {
    account = await getAccountForUser(data.user.id);
  } catch (profileError) {
    await supabase.auth.signOut();
    throw profileError;
  }
  if (account.role !== expectedRole) {
    await supabase.auth.signOut();
    throw new Error(
      account.role === 'owner'
        ? 'Akun ini terdaftar sebagai pemilik. Pilih peran Penjual untuk masuk.'
        : 'Akun ini terdaftar sebagai pembeli. Pilih peran Pembeli untuk masuk.'
    );
  }
  return account;
}

export async function sendPasswordResetEmail(email: string): Promise<void> {
  requireSupabaseConfig();
  const redirectUrlValue =
    import.meta.env.VITE_PASSWORD_RESET_REDIRECT_URL?.trim() || window.location.origin;
  let redirectUrl: URL;
  try {
    redirectUrl = new URL(redirectUrlValue);
  } catch {
    throw new Error('URL pemulihan kata sandi tidak valid. Periksa VITE_PASSWORD_RESET_REDIRECT_URL.');
  }
  if (redirectUrl.protocol !== 'https:' && redirectUrl.protocol !== 'http:') {
    throw new Error('URL pemulihan kata sandi harus menggunakan HTTP atau HTTPS.');
  }
  if (
    redirectUrl.hostname === 'localhost' ||
    redirectUrl.hostname.endsWith('.localhost') ||
    redirectUrl.hostname.startsWith('127.') ||
    redirectUrl.hostname === '0.0.0.0' ||
    redirectUrl.hostname === '[::1]'
  ) {
    throw new Error(
      'Tautan pemulihan tidak dapat memakai localhost. Isi VITE_PASSWORD_RESET_REDIRECT_URL dengan URL web publik aplikasi, lalu build ulang.'
    );
  }
  redirectUrl.searchParams.set('password-reset', 'true');
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
    redirectTo: redirectUrl.toString(),
  });
  throwIfError(error);
}

export async function updatePasswordFromRecovery(newPassword: string): Promise<void> {
  requireSupabaseConfig();
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  throwIfError(error);
}

export interface BuyerRegistration {
  name: string;
  contact: string;
  password: string;
  buyerCategory: string;
  city: string;
  address: string;
}

export async function registerBuyerWithSupabase(
  registration: BuyerRegistration
): Promise<{ account: UserAccount; requiresConfirmation: boolean }> {
  requireSupabaseConfig();
  const identifier = authIdentifier(registration.contact);
  const contact = 'email' in identifier ? identifier.email : identifier.phone;
  const { data, error } = await supabase.auth.signUp({
    ...identifier,
    password: registration.password,
    options: {
      data: {
        name: registration.name.trim(),
        contact,
        role: 'buyer',
        buyer_category: registration.buyerCategory,
        city: registration.city,
        address: registration.address,
      },
    },
  });
  throwIfError(error);
  if (!data.user) throw new Error('Supabase tidak mengembalikan akun yang dibuat.');

  // Supabase returns a user with empty identities if the email is already registered when confirmation is on.
  if (Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    throw new Error('Email atau Nomor HP ini sudah terdaftar. Silakan langsung masuk.');
  }

  const city = DESTINATION_CITIES.find((destination) => destination === registration.city);
  return {
    account: {
      id: data.user.id,
      name: registration.name.trim(),
      contact,
      role: 'buyer',
      buyerCategory: registration.buyerCategory,
      city,
      address: registration.address,
    },
    requiresConfirmation: !data.session,
  };
}

export async function signOutFromSupabase(): Promise<void> {
  requireSupabaseConfig();
  const { error } = await supabase.auth.signOut();
  throwIfError(error);
}

export async function updateSupabaseProfile(
  accountId: string,
  updates: Partial<UserAccount>
): Promise<void> {
  requireSupabaseConfig();
  const profileUpdates = {
    ...(updates.name !== undefined ? { name: updates.name } : {}),
    ...(updates.buyerCategory !== undefined ? { buyer_category: updates.buyerCategory } : {}),
    ...(updates.city !== undefined ? { city: updates.city } : {}),
    ...(updates.address !== undefined ? { address: updates.address } : {}),
  };
  if (Object.keys(profileUpdates).length === 0) return;
  const { error } = await supabase.from('profiles').update(profileUpdates).eq('id', accountId);
  throwIfError(error);
}

export async function updateSupabasePassword(
  contact: string,
  currentPassword: string,
  newPassword: string
): Promise<void> {
  requireSupabaseConfig();
  // Re-authenticate with current password so user confirms ownership before updating.
  const { error: verifyError } = await supabase.auth.signInWithPassword({
    ...authIdentifier(contact),
    password: currentPassword,
  });
  if (verifyError) {
    throw new Error('Kata sandi saat ini tidak sesuai.');
  }
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  throwIfError(error);
}

export interface BuyerSettings {
  addresses?: SavedAddress[];
  notificationPrefs?: BuyerNotificationPrefs;
  securityPrefs?: BuyerSecurityPrefs;
}

type BuyerSettingKey =
  | 'buyer_addresses'
  | 'buyer_notification_prefs'
  | 'buyer_security_prefs';

export async function loadBuyerSettings(userId: string): Promise<BuyerSettings> {
  requireSupabaseConfig();
  const { data, error } = await supabase
    .from('user_settings')
    .select('setting_key, setting_value')
    .eq('user_id', userId);
  throwIfError(error);

  const settings: BuyerSettings = {};
  for (const row of data ?? []) {
    if (row.setting_key === 'buyer_addresses') settings.addresses = row.setting_value as SavedAddress[];
    if (row.setting_key === 'buyer_notification_prefs') {
      settings.notificationPrefs = row.setting_value as BuyerNotificationPrefs;
    }
    if (row.setting_key === 'buyer_security_prefs') {
      settings.securityPrefs = row.setting_value as BuyerSecurityPrefs;
    }
  }
  return settings;
}

export async function saveBuyerSetting(
  userId: string,
  settingKey: BuyerSettingKey,
  settingValue: SavedAddress[] | BuyerNotificationPrefs | BuyerSecurityPrefs
): Promise<void> {
  requireSupabaseConfig();
  const { error } = await supabase.from('user_settings').upsert(
    { user_id: userId, setting_key: settingKey, setting_value: settingValue },
    { onConflict: 'user_id,setting_key' }
  );
  throwIfError(error);
}

export async function loadProducts(): Promise<Product[]> {
  requireSupabaseConfig();
  const { data, error } = await supabase.from('products').select('data').order('name');
  throwIfError(error);
  return (data ?? []).map((row) => row.data as Product);
}

function toProductRow(product: Product) {
  return {
    id: product.id,
    name: product.name,
    category: product.category,
    price: product.price,
    stock: product.stock,
    is_active: product.isActive,
    data: product,
  };
}

export async function saveProductToSupabase(product: Product): Promise<void> {
  requireSupabaseConfig();
  const { error } = await supabase
    .from('products')
    .upsert(toProductRow(product), { onConflict: 'id' });
  throwIfError(error);
}

export async function deleteProductFromSupabase(productId: string): Promise<void> {
  requireSupabaseConfig();
  const { error } = await supabase.from('products').delete().eq('id', productId);
  throwIfError(error);
}

export async function loadOrders(): Promise<Order[]> {
  requireSupabaseConfig();
  const { data, error } = await supabase
    .from('orders')
    .select('data, created_at')
    .order('created_at', { ascending: false });
  throwIfError(error);
  return (data ?? [])
    .map((row) => {
      const order = row.data as Order;
      if (order.createdAtIso) return order;

      const createdAtIso = row.created_at as string | undefined;
      if (!createdAtIso) return order;

      const hydratedOrder = { ...order };
      Object.defineProperty(hydratedOrder, 'createdAtIso', {
        value: createdAtIso,
        enumerable: false,
      });
      return hydratedOrder;
    });
}

export async function createOrderInSupabase(order: Order): Promise<void> {
  requireSupabaseConfig();
  const { error } = await supabase.from('orders').insert({
    id: order.id,
    buyer_id: order.buyerId,
    status: order.status,
    total: order.total,
    data: order,
  });
  throwIfError(error);
}

/**
 * Updates only the JSONB `data` column for buyer-editable fields such as
 * return requests, cancellations, and submitted payment proofs.
 */
export async function updateBuyerOrderInSupabase(order: Order): Promise<void> {
  requireSupabaseConfig();
  const { data, error } = await supabase
    .from('orders')
    .update({ data: order })
    .eq('id', order.id)
    .select('id')
    .maybeSingle();
  throwIfError(error);
  if (!data) {
    throw new Error('Pesanan tidak ditemukan atau akun ini tidak memiliki izin untuk mengubahnya.');
  }
}

export async function updateOwnerOrderInSupabase(order: Order): Promise<void> {
  requireSupabaseConfig();
  const { error } = await supabase
    .from('orders')
    .update({
      status: order.status,
      total: order.total,
      data: order,
    })
    .eq('id', order.id);
  throwIfError(error);
}

export function subscribeToDatabaseChanges(
  onProductsChanged: () => void,
  onOrdersChanged: () => void
): () => void {
  if (!isSupabaseConfigured) return () => {};
  const channel = supabase
    .channel('pakujang-db-sync')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, onProductsChanged)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, onOrdersChanged)
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}
