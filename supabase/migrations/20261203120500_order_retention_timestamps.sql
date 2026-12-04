create or replace function public.protect_buyer_order_fields()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  buyer_editable_keys text[] := array[
    'cancelled',
    'cancelledAt',
    'cancellationReason',
    'hiddenFromTracking',
    'returnRequest',
    'paymentStatus',
    'paymentProofImage',
    'paymentProofSubmittedAt'
  ];
  payment_status_changed boolean;
  payment_proof_changed boolean;
begin
  if old.buyer_id = (select auth.uid()) and not public.is_store_owner() then
    if new.id is distinct from old.id
      or new.buyer_id is distinct from old.buyer_id
      or new.status is distinct from old.status
      or new.total is distinct from old.total
      or (new.data - buyer_editable_keys) is distinct from (old.data - buyer_editable_keys)
    then
      raise exception 'Pembeli tidak diizinkan mengubah detail pesanan ini.';
    end if;

    payment_status_changed :=
      new.data ->> 'paymentStatus' is distinct from old.data ->> 'paymentStatus';
    payment_proof_changed :=
      new.data -> 'paymentProofImage' is distinct from old.data -> 'paymentProofImage'
      or new.data -> 'paymentProofSubmittedAt' is distinct from old.data -> 'paymentProofSubmittedAt';

    if payment_status_changed
      and (
        old.data ->> 'paymentStatus' is distinct from 'Belum Bayar'
        or new.data ->> 'paymentStatus' is distinct from 'Menunggu Verifikasi'
      )
    then
      raise exception 'Pembeli hanya dapat mengirim bukti untuk pembayaran yang belum dibayar.';
    end if;

    if payment_status_changed or payment_proof_changed then
      if new.data ->> 'paymentStatus' is distinct from 'Menunggu Verifikasi'
        or nullif(trim(new.data ->> 'paymentProofImage'), '') is null
        or nullif(trim(new.data ->> 'paymentProofSubmittedAt'), '') is null
      then
        raise exception 'Bukti transfer dan waktu pengiriman harus diisi; pembayaran menunggu persetujuan pemilik.';
      end if;
    end if;
  end if;

  return new;
end;
$$;

create or replace function public.stamp_order_retention_timestamps()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  resolution_status text;
  previous_resolution_status text;
  server_now timestamptz := clock_timestamp();
begin
  if new.status = 'Sampai' and old.status is distinct from 'Sampai' then
    new.data := jsonb_set(
      new.data,
      '{deliveredAt}',
      to_jsonb((extract(epoch from server_now) * 1000)::bigint),
      true
    );
  end if;

  if new.data ->> 'cancelled' = 'true'
    and old.data ->> 'cancelled' is distinct from 'true'
  then
    new.data := jsonb_set(
      new.data,
      '{cancelledAt}',
      to_jsonb((extract(epoch from server_now) * 1000)::bigint),
      true
    );
  end if;

  resolution_status := new.data #>> '{returnRequest,status}';
  previous_resolution_status := old.data #>> '{returnRequest,status}';
  if resolution_status in (
      'Disetujui — Pengembalian via Kurir Lokal / Kargo',
      'Ditolak Pemilik'
    )
    and resolution_status is distinct from previous_resolution_status
  then
    new.data := jsonb_set(
      new.data,
      '{returnRequest,resolvedAt}',
      to_jsonb(
        to_char(
          server_now at time zone 'UTC',
          'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'
        )
      ),
      true
    );
  end if;

  return new;
end;
$$;

drop trigger if exists a_stamp_order_retention_timestamps_before_update on public.orders;
create trigger a_stamp_order_retention_timestamps_before_update
  before update on public.orders
  for each row execute procedure public.stamp_order_retention_timestamps();

revoke all on function public.stamp_order_retention_timestamps() from public, anon, authenticated;

create or replace function public.guard_buyer_return_resolution()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if old.buyer_id = (select auth.uid())
    and not public.is_store_owner()
    and new.data ->> 'cancelledAt' is distinct from old.data ->> 'cancelledAt'
    and not (
      new.data ->> 'cancelled' = 'true'
      and old.data ->> 'cancelled' is distinct from 'true'
    )
  then
    raise exception 'Pembeli tidak dapat mengubah waktu pembatalan pesanan.';
  end if;

  if old.buyer_id = (select auth.uid())
    and not public.is_store_owner()
    and new.data -> 'returnRequest' is distinct from old.data -> 'returnRequest'
    and (
      new.data #>> '{returnRequest,status}' is distinct from 'Menunggu ACC Pemilik'
      or new.data #>> '{returnRequest,resolvedAt}' is not null
    )
  then
    raise exception 'Pembeli tidak dapat mengesahkan atau menetapkan waktu keputusan retur.';
  end if;

  return new;
end;
$$;

drop trigger if exists protect_buyer_return_resolution_before_update on public.orders;
create trigger protect_buyer_return_resolution_before_update
  before update on public.orders
  for each row execute procedure public.guard_buyer_return_resolution();

revoke all on function public.guard_buyer_return_resolution() from public, anon, authenticated;
