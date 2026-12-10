-- frappe Pro : droits d'accès (Pro, certificats débloqués) et codes promo.
--
-- Règle de sécurité : l'app ne peut rien s'accorder. Elle lit ses propres
-- droits ; les écritures passent uniquement par des fonctions du serveur
-- (code promo aujourd'hui, paiement confirmé par le prestataire ensuite).

-- ---------------------------------------------------------------------------
-- Abonnement Pro : une ligne par compte, avec sa date de fin.
-- ---------------------------------------------------------------------------

create table if not exists public.pro_access (
  user_id uuid primary key references auth.users (id) on delete cascade,
  pro_until timestamptz not null,
  updated_at timestamptz not null default now()
);

alter table public.pro_access enable row level security;

drop policy if exists "Pro : lire son accès" on public.pro_access;
create policy "Pro : lire son accès" on public.pro_access
  for select to authenticated
  using ((select auth.uid()) = user_id);

revoke insert, update, delete on public.pro_access from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Certificats débloqués (téléchargement permis), enregistrés par le serveur.
-- ---------------------------------------------------------------------------

create table if not exists public.certificates (
  code text primary key check (code ~ '^FRP-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$'),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  wpm integer not null check (wpm between 0 and 400),
  accuracy integer not null check (accuracy between 0 and 100),
  layout text not null check (layout in ('azerty', 'bepo', 'qwerty')),
  taken_at timestamptz not null,
  -- Comment le certificat a été débloqué : 'pro', 'promo' ou 'payment'.
  unlocked_by text not null check (unlocked_by in ('pro', 'promo', 'payment')),
  created_at timestamptz not null default now()
);

create index if not exists certificates_user on public.certificates (user_id);

alter table public.certificates enable row level security;

drop policy if exists "Certificats : lire les siens" on public.certificates;
create policy "Certificats : lire les siens" on public.certificates
  for select to authenticated
  using ((select auth.uid()) = user_id);

revoke insert, update, delete on public.certificates from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Codes promo : créés à la main dans le SQL Editor (voir le README).
-- Personne ne peut les lire depuis l'app : on ne peut que les utiliser.
-- ---------------------------------------------------------------------------

create table if not exists public.promo_codes (
  code text primary key check (code ~ '^[A-Z0-9-]{4,32}$'),
  -- 'certificate' : débloque un certificat ; 'pro' : Pro pendant pro_days.
  grants text not null check (grants in ('certificate', 'pro')),
  pro_days integer check (pro_days between 1 and 3660),
  max_uses integer not null default 1 check (max_uses > 0),
  uses integer not null default 0 check (uses >= 0),
  expires_at timestamptz,
  active boolean not null default true,
  note text,
  created_at timestamptz not null default now(),
  check (grants <> 'pro' or pro_days is not null)
);

create table if not exists public.promo_redemptions (
  code text not null references public.promo_codes (code) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (code, user_id)
);

-- Essais ratés, pour freiner qui tenterait de deviner des codes.
create table if not exists public.promo_failures (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists promo_failures_user
  on public.promo_failures (user_id, created_at desc);

alter table public.promo_codes enable row level security;
alter table public.promo_redemptions enable row level security;
alter table public.promo_failures enable row level security;
revoke all on public.promo_codes from anon, authenticated;
revoke all on public.promo_redemptions from anon, authenticated;
revoke all on public.promo_failures from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Fonctions
-- ---------------------------------------------------------------------------

-- Enregistre un certificat débloqué (usage interne : pas appelable depuis
-- l'app). Le même code n'est enregistré qu'une fois.
create or replace function public.pro_save_certificate(
  p_user uuid,
  p_certificate jsonb,
  p_unlocked_by text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code text := upper(btrim(p_certificate ->> 'code'));
  v_owner uuid;
begin
  select user_id into v_owner from public.certificates where code = v_code;
  if found then
    if v_owner <> p_user then
      raise exception 'Certificat déjà enregistré' using errcode = 'P0001';
    end if;
    return v_code;
  end if;

  insert into public.certificates
    (code, user_id, name, wpm, accuracy, layout, taken_at, unlocked_by)
  values (
    v_code,
    p_user,
    left(btrim(p_certificate ->> 'name'), 40),
    (p_certificate ->> 'wpm')::integer,
    (p_certificate ->> 'accuracy')::integer,
    coalesce(nullif(p_certificate ->> 'layout', ''), 'azerty'),
    to_timestamp((p_certificate ->> 'date')::double precision / 1000),
    p_unlocked_by
  );
  return v_code;
end;
$$;

revoke all on function public.pro_save_certificate(uuid, jsonb, text)
  from public, anon, authenticated;

-- Utilise un code promo. `p_certificate` : le certificat à débloquer (pour
-- un code 'certificate'). Renvoie ce que le code a donné.
create or replace function public.redeem_promo(
  p_code text,
  p_certificate jsonb default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_code text := upper(btrim(coalesce(p_code, '')));
  v_promo public.promo_codes;
  v_until timestamptz;
  v_certificate text;
begin
  if v_uid is null then
    raise exception 'Non connecté' using errcode = 'P0001';
  end if;

  -- 5 essais ratés par heure au plus.
  if (
    select count(*) from public.promo_failures
      where user_id = v_uid and created_at > now() - interval '1 hour'
  ) >= 5 then
    raise exception 'Trop d''essais' using errcode = 'P0002';
  end if;

  select * into v_promo from public.promo_codes
    where code = v_code
    for update;

  if not found
    or not v_promo.active
    or (v_promo.expires_at is not null and v_promo.expires_at < now())
    or v_promo.uses >= v_promo.max_uses then
    insert into public.promo_failures (user_id) values (v_uid);
    return jsonb_build_object('status', 'invalid');
  end if;

  if exists (
    select 1 from public.promo_redemptions
      where code = v_code and user_id = v_uid
  ) then
    return jsonb_build_object('status', 'already_used');
  end if;

  if v_promo.grants = 'certificate' then
    if p_certificate is null then
      return jsonb_build_object('status', 'needs_certificate');
    end if;
    v_certificate := public.pro_save_certificate(v_uid, p_certificate, 'promo');
  else
    insert into public.pro_access (user_id, pro_until)
      values (v_uid, now() + make_interval(days => v_promo.pro_days))
      on conflict (user_id) do update
        set pro_until = greatest(public.pro_access.pro_until, now())
              + make_interval(days => v_promo.pro_days),
            updated_at = now()
      returning pro_until into v_until;
  end if;

  insert into public.promo_redemptions (code, user_id) values (v_code, v_uid);
  update public.promo_codes set uses = uses + 1 where code = v_code;

  return jsonb_build_object(
    'status', 'ok',
    'grants', v_promo.grants,
    'pro_until', v_until,
    'certificate', v_certificate
  );
end;
$$;

revoke all on function public.redeem_promo(text, jsonb) from public, anon;
grant execute on function public.redeem_promo(text, jsonb) to authenticated;

-- Débloque un certificat pour un abonné Pro (sans code ni paiement).
create or replace function public.unlock_certificate(p_certificate jsonb)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Non connecté' using errcode = 'P0001';
  end if;
  if not exists (
    select 1 from public.pro_access
      where user_id = v_uid and pro_until > now()
  ) then
    raise exception 'Pro requis' using errcode = 'P0003';
  end if;
  return public.pro_save_certificate(v_uid, p_certificate, 'pro');
end;
$$;

revoke all on function public.unlock_certificate(jsonb) from public, anon;
grant execute on function public.unlock_certificate(jsonb) to authenticated;

notify pgrst, 'reload schema';
