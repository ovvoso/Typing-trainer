-- frappe Pro : paiements (mode test d'abord, prestataire réel ensuite).
--
-- Règles de sécurité :
-- - le prix vient toujours du serveur (table payment_prices), jamais de l'app ;
-- - l'app crée seulement une demande de paiement « en attente » ;
-- - l'accès (Pro ou certificat) n'est donné que par complete_payment(),
--   appelée par le serveur : simulation (mode test, testeurs seulement) ou,
--   plus tard, Edge Function qui vérifie la notification signée du
--   prestataire. Un simple retour de la page de paiement ne donne rien.
--
-- Après ce script : passer en mode test et s'ajouter comme testeur (voir le
-- README, section « frappe Pro »). Le mode par défaut est 'off'.
--
-- Nécessite 20261210000000_pro.sql.

-- ---------------------------------------------------------------------------
-- Réglage : off (pas de paiement), test (simulation), live (prestataire).
-- ---------------------------------------------------------------------------

create table if not exists public.payment_settings (
  id boolean primary key default true check (id),
  mode text not null default 'off' check (mode in ('off', 'test', 'live')),
  updated_at timestamptz not null default now()
);

insert into public.payment_settings (id) values (true) on conflict do nothing;

-- Comptes qui peuvent simuler des paiements en mode test.
create table if not exists public.payment_testers (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Prix par devise, en unités de la devise (FCFA et francs guinéens n'ont
-- pas de centimes ; EUR en centimes).
-- ---------------------------------------------------------------------------

create table if not exists public.payment_prices (
  currency text not null check (currency in ('XOF', 'XAF', 'GNF', 'EUR')),
  offer text not null check (offer in ('monthly', 'yearly', 'certificate')),
  -- Montant en plus petite unité : FCFA, franc guinéen, centime d'euro.
  amount integer not null check (amount > 0),
  primary key (currency, offer)
);

insert into public.payment_prices (currency, offer, amount) values
  ('XOF', 'monthly', 2000),
  ('XOF', 'yearly', 15000),
  ('XOF', 'certificate', 1500),
  ('XAF', 'monthly', 2000),
  ('XAF', 'yearly', 15000),
  ('XAF', 'certificate', 1500),
  ('GNF', 'monthly', 30000),
  ('GNF', 'yearly', 225000),
  ('GNF', 'certificate', 22000),
  ('EUR', 'monthly', 300),
  ('EUR', 'yearly', 2300),
  ('EUR', 'certificate', 230)
on conflict do nothing;

-- ---------------------------------------------------------------------------
-- Paiements : une ligne par demande.
-- ---------------------------------------------------------------------------

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  offer text not null check (offer in ('monthly', 'yearly', 'certificate')),
  currency text not null,
  amount integer not null check (amount > 0),
  country text not null check (country ~ '^[A-Z]{2}$'),
  -- Certificat à débloquer (offre 'certificate').
  certificate jsonb,
  -- 'test' : simulé ; sinon le nom du prestataire.
  provider text not null,
  provider_ref text,
  status text not null default 'pending'
    check (status in ('pending', 'paid', 'failed', 'cancelled')),
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  check (offer <> 'certificate' or certificate is not null)
);

create index if not exists payments_user
  on public.payments (user_id, created_at desc);
create unique index if not exists payments_provider_ref
  on public.payments (provider, provider_ref)
  where provider_ref is not null;

alter table public.payment_settings enable row level security;
alter table public.payment_testers enable row level security;
alter table public.payment_prices enable row level security;
alter table public.payments enable row level security;

revoke all on public.payment_settings from anon, authenticated;
revoke all on public.payment_testers from anon, authenticated;
revoke insert, update, delete on public.payment_prices from anon, authenticated;
revoke insert, update, delete on public.payments from anon, authenticated;

-- Les prix sont publics.
drop policy if exists "Prix : lecture" on public.payment_prices;
create policy "Prix : lecture" on public.payment_prices
  for select to anon, authenticated
  using (true);
grant select on public.payment_prices to anon, authenticated;

drop policy if exists "Paiements : lire les siens" on public.payments;
create policy "Paiements : lire les siens" on public.payments
  for select to authenticated
  using ((select auth.uid()) = user_id);
grant select on public.payments to authenticated;

-- ---------------------------------------------------------------------------
-- Fonctions
-- ---------------------------------------------------------------------------

-- Mode de paiement et droits du compte connecté.
create or replace function public.payment_config()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'mode', (select mode from public.payment_settings where id),
    'tester', exists (
      select 1 from public.payment_testers where user_id = auth.uid()
    )
  );
$$;

revoke all on function public.payment_config() from public;
grant execute on function public.payment_config() to anon, authenticated;

-- Crée une demande de paiement « en attente ». Le prix est lu ici.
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

revoke all on function public.create_payment(text, text, text, jsonb)
  from public, anon;
grant execute on function public.create_payment(text, text, text, jsonb)
  to authenticated;

-- Paiement confirmé : donne l'accès. Usage interne (simulation, Edge
-- Function du prestataire). Une seule fois par paiement.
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
    insert into public.pro_access (user_id, pro_until)
      values (v_payment.user_id, now() + v_period)
      on conflict (user_id) do update
        set pro_until = greatest(public.pro_access.pro_until, now()) + v_period,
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

-- Mode test : le testeur simule l'issue de son propre paiement.
create or replace function public.simulate_payment(p_id uuid, p_success boolean)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_payment public.payments;
begin
  if v_uid is null then
    raise exception 'Non connecté' using errcode = 'P0001';
  end if;
  if (select mode from public.payment_settings where id) is distinct from 'test'
    or not exists (select 1 from public.payment_testers where user_id = v_uid)
  then
    raise exception 'Paiement indisponible' using errcode = 'P0004';
  end if;

  select * into v_payment from public.payments
    where id = p_id and user_id = v_uid and provider = 'test'
    for update;
  if not found then
    raise exception 'Paiement inconnu' using errcode = 'P0001';
  end if;
  if v_payment.status <> 'pending' then
    return v_payment.status;
  end if;

  if not p_success then
    update public.payments
      set status = 'failed', completed_at = now()
      where id = p_id;
    return 'failed';
  end if;
  return public.complete_payment(p_id, 'test-' || p_id::text);
end;
$$;

revoke all on function public.simulate_payment(uuid, boolean) from public, anon;
grant execute on function public.simulate_payment(uuid, boolean)
  to authenticated;

notify pgrst, 'reload schema';
