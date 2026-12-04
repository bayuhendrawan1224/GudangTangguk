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
