create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null,
  contact text not null,
  role text not null default 'buyer' check (role in ('buyer', 'owner')),
  buyer_category text,
  city text,
  address text,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id text primary key,
  name text not null,
  category text not null,
  price numeric(12, 2) not null check (price >= 0),
  stock integer not null default 0 check (stock >= 0),
  is_active boolean not null default true,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id text primary key,
  buyer_id uuid not null references public.profiles (id),
  status text not null,
  total numeric(12, 2) not null check (total >= 0),
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_settings (
  user_id uuid not null references public.profiles (id) on delete cascade,
  setting_key text not null check (
    setting_key in ('buyer_addresses', 'buyer_notification_prefs', 'buyer_security_prefs')
  ),
  setting_value jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, setting_key)
);

create index if not exists orders_buyer_created_idx
  on public.orders (buyer_id, created_at desc);
create index if not exists products_active_name_idx
  on public.products (is_active, name);

create or replace function public.is_store_owner()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'owner'
  );
$$;

grant execute on function public.is_store_owner() to anon, authenticated;

create or replace function public.create_buyer_profile()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles (id, name, contact, role, buyer_category, city, address)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', 'Pembeli'),
    coalesce(new.raw_user_meta_data ->> 'contact', new.email, new.phone, ''),
    'buyer',
    new.raw_user_meta_data ->> 'buyer_category',
    new.raw_user_meta_data ->> 'city',
    new.raw_user_meta_data ->> 'address'
  );
  return new;
end;
$$;

drop trigger if exists create_buyer_profile_after_signup on auth.users;
create trigger create_buyer_profile_after_signup
  after insert on auth.users
  for each row execute procedure public.create_buyer_profile();

create or replace function public.protect_buyer_order_fields()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  buyer_editable_keys text[] := array[
    'cancelled',
    'cancellationReason',
    'hiddenFromTracking',
    'returnRequest',
    'paymentStatus',
    'paymentVerifiedAt',
    'transactionRef'
  ];
begin
  if old.buyer_id = (select auth.uid()) and not public.is_store_owner() then
    if new.id is distinct from old.id
      or new.buyer_id is distinct from old.buyer_id
      or new.status is distinct from old.status
      or new.total is distinct from old.total
      or (new.data - buyer_editable_keys) is distinct from (old.data - buyer_editable_keys)
    then
      raise exception 'Pembeli hanya dapat mengubah informasi retur, pembayaran demo, dan pembatalan.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_buyer_order_fields_before_update on public.orders;
create trigger protect_buyer_order_fields_before_update
  before update on public.orders
  for each row execute procedure public.protect_buyer_order_fields();

alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.user_settings enable row level security;

grant select on public.profiles to authenticated;
grant update (name, buyer_category, city, address) on public.profiles to authenticated;
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;
grant select, insert, update, delete on public.orders to authenticated;
grant select, insert, update, delete on public.user_settings to authenticated;

drop policy if exists "profiles are visible to their owner" on public.profiles;
create policy "profiles are visible to their owner"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_store_owner()));

drop policy if exists "buyers can update their profile fields" on public.profiles;
create policy "buyers can update their profile fields"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()) or (select public.is_store_owner()))
  with check (id = (select auth.uid()) or (select public.is_store_owner()));

drop policy if exists "active products are public" on public.products;
create policy "active products are public"
  on public.products for select to anon, authenticated
  using (is_active or (select public.is_store_owner()));

drop policy if exists "owners manage products" on public.products;
create policy "owners manage products"
  on public.products for all to authenticated
  using ((select public.is_store_owner()))
  with check ((select public.is_store_owner()));

drop policy if exists "buyers and owners can read orders" on public.orders;
create policy "buyers and owners can read orders"
  on public.orders for select to authenticated
  using (buyer_id = (select auth.uid()) or (select public.is_store_owner()));

drop policy if exists "buyers can create their own orders" on public.orders;
create policy "buyers can create their own orders"
  on public.orders for insert to authenticated
  with check (
    (select public.is_store_owner())
    or (
      buyer_id = (select auth.uid())
      and status = 'Diproses'
      and data ->> 'buyerId' = (select auth.uid())::text
      and data ->> 'status' = status
      and (data ->> 'total')::numeric = total
      and data ->> 'paymentStatus' in ('Belum Bayar', 'Bayar di Tempat')
    )
  );

drop policy if exists "buyers and owners can update orders" on public.orders;
create policy "buyers and owners can update orders"
  on public.orders for update to authenticated
  using (buyer_id = (select auth.uid()) or (select public.is_store_owner()))
  with check (buyer_id = (select auth.uid()) or (select public.is_store_owner()));

drop policy if exists "owners can delete orders" on public.orders;
create policy "owners can delete orders"
  on public.orders for delete to authenticated
  using ((select public.is_store_owner()));

drop policy if exists "buyers manage their own settings" on public.user_settings;
create policy "buyers manage their own settings"
  on public.user_settings for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

insert into public.products (id, name, category, price, stock, is_active, data)
values
(
  'prod-1', 'Tangguk Bulat 1 Inci', 'Tangguk', 45000, 28, true,
  '{"id":"prod-1","name":"Tangguk Bulat 1 Inci","category":"Tangguk","sizeSpec":"Diameter 45 cm (Ukuran L)","meshSpec":"Mata Jaring 1 Inci","material":"Rangka Bambu Pilihan & Jaring Nilon Kuat","price":45000,"stock":28,"image":"/images/tangguk.jpg","description":"Tangguk bulat anyaman tangan Pak Ujang dengan rangka bambu tua yang kokoh dan jaring nilon anti-sobek. Cocok untuk panen ikan nila, patin, dan lele di kolam maupun sungai.","variants":[{"label":"Ukuran M (35 cm)","sizeSpec":"Diameter 35 cm • 1 Inci","priceDelta":-8000},{"label":"Ukuran L (45 cm)","sizeSpec":"Diameter 45 cm • 1 Inci","priceDelta":0},{"label":"Ukuran XL (55 cm)","sizeSpec":"Diameter 55 cm • 1 Inci","priceDelta":12000}],"isActive":true,"rating":4.9,"soldCount":142}'::jsonb
),
(
  'prod-2', 'Tangguk Aquarium Organdi 10 cm', 'Tangguk Aquarium', 15000, 64, true,
  '{"id":"prod-2","name":"Tangguk Aquarium Organdi 10 cm","category":"Tangguk Aquarium","sizeSpec":"10 x 8 cm (Gagang 25 cm)","meshSpec":"Mata Halus 0.5 mm","material":"Kawat Stainless Anti-Karat & Kain Organdi Halus","price":15000,"stock":64,"image":"/images/tangguk-aquarium.jpg","description":"Serokan ikan hias aquarium berbahan jaring halus yang aman untuk sirip ikan cupang, guppy, dan burayak agar tidak terluka saat dipindahkan.","variants":[{"label":"Kecil (10 cm)","sizeSpec":"10 x 8 cm • Mesh Halus","priceDelta":0},{"label":"Sedang (15 cm)","sizeSpec":"15 x 12 cm • Mesh Halus","priceDelta":5000},{"label":"Besar (20 cm)","sizeSpec":"20 x 16 cm • Mesh Halus","priceDelta":10000}],"isActive":true,"rating":4.8,"soldCount":215}'::jsonb
),
(
  'prod-3', 'Kerontong K3 Super / Jumbo', 'Kerontong', 85000, 16, true,
  '{"id":"prod-3","name":"Kerontong K3 Super / Jumbo","category":"Kerontong","sizeSpec":"Kode K3 • Panjang 75 cm","meshSpec":"Mata Jaring 3/4 Inci","material":"Nilon PE Tebal & Ring Rotan Berlapis","price":85000,"stock":16,"image":"/images/kerontong.jpg","description":"Kerontong perangkap ikan dan udang sungai tipe K3 dengan corong masuk satu arah yang presisi. Tahan arus deras dan awet bertahun-tahun.","variants":[{"label":"K2 (Standar)","sizeSpec":"Panjang 60 cm • 3/4 Inci","priceDelta":-15000},{"label":"K3 (Super)","sizeSpec":"Panjang 75 cm • 3/4 Inci","priceDelta":0},{"label":"K4 (Besar)","sizeSpec":"Panjang 90 cm • 1 Inci","priceDelta":20000},{"label":"K5 (Jumbo)","sizeSpec":"Panjang 110 cm • 1 Inci","priceDelta":40000}],"isActive":true,"rating":4.9,"soldCount":98}'::jsonb
),
(
  'prod-4', 'Jaring Ikan 1/4 Inci', 'Jaring', 120000, 19, true,
  '{"id":"prod-4","name":"Jaring Ikan 1/4 Inci","category":"Jaring","sizeSpec":"Panjang 25 Meter x Tinggi 1.5 Meter","meshSpec":"Mata Jaring 1/4 Inci (Rapat)","material":"Senar Monofilament & Pemberat Timah","price":120000,"stock":19,"image":"/images/jaring.jpg","description":"Jaring bentang siap pakai lengkap dengan pelampung atas dan pemberat timah bawah. Ideal untuk menangkap ikan sepat, seluang, dan ikan rawa ukuran kecil-sedang.","variants":[{"label":"1/4 Inci (25m)","sizeSpec":"25m x 1.5m • 1/4 Inci","priceDelta":0},{"label":"1/2 Inci (25m)","sizeSpec":"25m x 1.8m • 1/2 Inci","priceDelta":10000},{"label":"1 Inci (50m)","sizeSpec":"50m x 2m • 1 Inci","priceDelta":55000}],"isActive":true,"rating":4.9,"soldCount":164}'::jsonb
),
(
  'prod-5', 'Keranjang Ikan Bambu Rotan', 'Keranjang Ikan', 65000, 22, true,
  '{"id":"prod-5","name":"Keranjang Ikan Bambu Rotan","category":"Keranjang Ikan","sizeSpec":"Kapasitas 25 Kg (Ukuran L)","meshSpec":"Anyaman Rapat Ventilasi Air","material":"Bambu Anyam & Tali Penguat Nilon Hijau","price":65000,"stock":22,"image":"/images/keranjang-ikan.jpg","description":"Keranjang penampungan dan angkut hasil tangkapan ikan segar. Dilengkapi penguat tali nilon agar kuat menahan beban berat saat bongkar muat.","variants":[{"label":"Ukuran M (15 Kg)","sizeSpec":"Kapasitas 15 Kg","priceDelta":-15000},{"label":"Ukuran L (25 Kg)","sizeSpec":"Kapasitas 25 Kg","priceDelta":0},{"label":"Ukuran XL (40 Kg)","sizeSpec":"Kapasitas 40 Kg","priceDelta":25000}],"isActive":true,"rating":4.7,"soldCount":73}'::jsonb
),
(
  'prod-6', 'Tangguk Gagang Panjang 1.5m', 'Tangguk', 55000, 14, true,
  '{"id":"prod-6","name":"Tangguk Gagang Panjang 1.5m","category":"Tangguk","sizeSpec":"Diameter 40 cm • Gagang 150 cm","meshSpec":"Mata Jaring 3/4 Inci","material":"Bambu Tua & Jaring PE Hijau","price":55000,"stock":14,"image":"/images/tangguk.jpg","description":"Tangguk bertangkai panjang khusus kolam dalam atau keramba apung. Memudahkan penangkapan ikan dari atas tepian tanpa harus turun ke air.","variants":[{"label":"Gagang 1.2m","sizeSpec":"Diameter 40 cm • 1.2m","priceDelta":-5000},{"label":"Gagang 1.5m","sizeSpec":"Diameter 40 cm • 1.5m","priceDelta":0}],"isActive":true,"rating":4.8,"soldCount":54}'::jsonb
)
on conflict (id) do nothing;
