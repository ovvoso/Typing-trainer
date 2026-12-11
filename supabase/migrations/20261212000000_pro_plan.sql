-- frappe Pro : offre en cours (mensuel, annuel) et pas de double achat.
--
-- Nécessite 20261211000000_payments.sql. Corrige : racheter Pro alors qu'il
-- est déjà actif repoussait la date de fin à chaque achat.

alter table public.pro_access
  add column if not exists plan text
    check (plan in ('monthly', 'yearly'));

create or replace function public.create_payment(
  p_offer text,
  p_currency text,
  p_country text,
  p_certificate jsonb default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_mode text;
  v_amount integer;
  v_code text;
  v_owner uuid;
  v_payment public.payments;
  v_access public.pro_access;
begin
  if v_uid is null then
    raise exception 'Non connecté' using errcode = 'P0001';
  end if;

  select mode into v_mode from public.payment_settings where id;
  if v_mode is distinct from 'live' and not (
    v_mode = 'test'
    and exists (select 1 from public.payment_testers where user_id = v_uid)
  ) then
    raise exception 'Paiement indisponible' using errcode = 'P0004';
  end if;

  if p_country is null or p_country !~ '^[A-Z]{2}$' then
    raise exception 'Pays invalide' using errcode = '22023';
  end if;

  select amount into v_amount from public.payment_prices
    where currency = p_currency and offer = p_offer;
  if not found then
    raise exception 'Offre ou devise inconnue' using errcode = '22023';
  end if;

  -- 10 demandes par heure au plus.
  if (
    select count(*) from public.payments
      where user_id = v_uid and created_at > now() - interval '1 hour'
  ) >= 10 then
    raise exception 'Trop d''essais' using errcode = 'P0002';
  end if;

  -- Déjà Pro pour plus de 7 jours : pas de second achat de la même offre
  -- (ni du mensuel pendant l'annuel). Passer du mensuel à l'annuel reste
  -- possible.
  if p_offer in ('monthly', 'yearly') then
    select * into v_access from public.pro_access where user_id = v_uid;
    if found
      and v_access.pro_until > now() + interval '7 days'
      and (p_offer = 'monthly' or v_access.plan = 'yearly')
    then
      raise exception 'Déjà Pro' using errcode = 'P0005';
    end if;
  end if;

  if p_offer = 'certificate' then
    v_code := upper(btrim(coalesce(p_certificate ->> 'code', '')));
    if v_code !~ '^FRP-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$'
      or char_length(btrim(coalesce(p_certificate ->> 'name', ''))) not between 1 and 40
      or coalesce(p_certificate ->> 'layout', 'azerty') not in ('azerty', 'bepo', 'qwerty')
      or jsonb_typeof(p_certificate -> 'wpm') is distinct from 'number'
      or jsonb_typeof(p_certificate -> 'accuracy') is distinct from 'number'
      or jsonb_typeof(p_certificate -> 'date') is distinct from 'number'
    then
      raise exception 'Certificat invalide' using errcode = '22023';
    end if;
    select user_id into v_owner from public.certificates where code = v_code;
    if found then
      if v_owner = v_uid then
        return jsonb_build_object('status', 'already_unlocked');
      end if;
      raise exception 'Certificat déjà enregistré' using errcode = 'P0001';
    end if;
  end if;

  insert into public.payments
    (user_id, offer, currency, amount, country, certificate, provider)
  values (
    v_uid,
    p_offer,
    p_currency,
    v_amount,
    p_country,
    case when p_offer = 'certificate' then p_certificate end,
    case when v_mode = 'test' then 'test' else 'pending' end
  )
  returning * into v_payment;

  return jsonb_build_object(
    'status', 'created',
    'id', v_payment.id,
    'offer', v_payment.offer,
    'currency', v_payment.currency,
    'amount', v_payment.amount,
    'provider', v_payment.provider
  );
end;
$$;

create or replace function public.complete_payment(
  p_id uuid,
  p_provider_ref text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_payment public.payments;
  v_period interval;
begin
  select * into v_payment from public.payments where id = p_id for update;
  if not found then
    raise exception 'Paiement inconnu' using errcode = 'P0001';
  end if;
  if v_payment.status = 'paid' then
    return 'paid';
  end if;
  if v_payment.status <> 'pending' then
    raise exception 'Paiement déjà clos' using errcode = 'P0001';
  end if;

  if v_payment.offer = 'certificate' then
    perform public.pro_save_certificate(
      v_payment.user_id, v_payment.certificate, 'payment'
    );
  else
    v_period := case v_payment.offer
      when 'yearly' then interval '1 year'
      else interval '1 month'
    end;
    insert into public.pro_access (user_id, pro_until, plan)
      values (v_payment.user_id, now() + v_period, v_payment.offer)
      on conflict (user_id) do update
        set pro_until = greatest(public.pro_access.pro_until, now()) + v_period,
            plan = case
              when public.pro_access.plan = 'yearly'
                and public.pro_access.pro_until > now() then 'yearly'
              else excluded.plan
            end,
            updated_at = now();
  end if;

  update public.payments
    set status = 'paid', provider_ref = p_provider_ref, completed_at = now()
    where id = p_id;
  return 'paid';
end;
$$;

revoke all on function public.complete_payment(uuid, text)
  from public, anon, authenticated;

notify pgrst, 'reload schema';
