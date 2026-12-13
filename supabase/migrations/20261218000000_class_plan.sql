-- Offre Classe (payante) : un formateur abonné crée jusqu'à 3 classes de
-- 10 élèves. Ses élèves ont frappe Pro tant qu'ils sont dans une de ses
-- classes et que son offre est active.
--
-- Nécessite 20261212000000_pro_plan.sql et 20261217000000_class_assignments.sql.
-- Quand l'offre s'arrête, les classes restent visibles (lecture seule) :
-- plus de nouvelle classe, de nouvel élève ni de nouveau devoir.
--
-- Droits accordés seulement par le serveur : paiement (complete_payment) ou
-- code promo « class ». Aucune écriture directe depuis l'app.

-- ---------------------------------------------------------------------------
-- Droit « Classe »
-- ---------------------------------------------------------------------------

create table if not exists public.class_access (
  user_id uuid primary key references auth.users (id) on delete cascade,
  class_until timestamptz not null,
  plan text check (plan in ('class_monthly', 'class_yearly')),
  updated_at timestamptz not null default now()
);

alter table public.class_access enable row level security;

drop policy if exists "Offre Classe : la sienne" on public.class_access;
create policy "Offre Classe : la sienne" on public.class_access
  for select to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.class_access from anon;
revoke insert, update, delete on public.class_access from authenticated;
grant select on public.class_access to authenticated;

-- Offre Classe active pour ce compte ?
create or replace function public.class_plan_active(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.class_access
    where user_id = p_user and class_until > now()
  );
$$;

revoke all on function public.class_plan_active(uuid) from public, anon, authenticated;

-- Fin du Pro offert par une classe : la plus lointaine offre Classe active
-- d'un formateur dont l'élève est membre (null sinon).
create or replace function public.class_pro_until(p_user uuid)
returns timestamptz
language sql
stable
security definer
set search_path = ''
as $$
  select max(a.class_until)
  from public.class_members m
  join public.classes c on c.id = m.class_id
  join public.class_access a on a.user_id = c.owner_id
  where m.user_id = p_user and a.class_until > now();
$$;

revoke all on function public.class_pro_until(uuid) from public, anon, authenticated;

-- Pro actif, quelle qu'en soit la source (abonnement, offre Classe, classe).
create or replace function public.has_pro(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
      select 1 from public.pro_access
      where user_id = p_user and pro_until > now()
    )
    or public.class_plan_active(p_user)
    or public.class_pro_until(p_user) is not null;
$$;

revoke all on function public.has_pro(uuid) from public, anon, authenticated;

-- État des offres du compte connecté, lu par l'app.
create or replace function public.access_status()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_pro public.pro_access;
  v_class public.class_access;
  v_teacher timestamptz;
  v_own_until timestamptz;
  v_class_until timestamptz;
  v_until timestamptz;
  v_source text;
begin
  if v_uid is null then
    raise exception 'Non connecté' using errcode = 'P0001';
  end if;
  select * into v_pro from public.pro_access where user_id = v_uid;
  select * into v_class from public.class_access where user_id = v_uid;
  v_teacher := public.class_pro_until(v_uid);

  v_own_until := case when v_pro.pro_until > now() then v_pro.pro_until end;
  v_class_until := case when v_class.class_until > now() then v_class.class_until end;

  -- La source qui dure le plus longtemps.
  v_until := greatest(v_own_until, v_class_until, v_teacher);
  v_source := case
    when v_until is null then null
    when v_until = v_own_until then 'pro'
    when v_until = v_class_until then 'class'
    else 'teacher'
  end;

  return jsonb_build_object(
    'pro_until', coalesce(v_until, v_pro.pro_until),
    'plan', v_pro.plan,
    'pro_source', v_source,
    'class_until', v_class.class_until,
    'class_plan', v_class.plan,
    'class_owner', exists (select 1 from public.classes where owner_id = v_uid),
    'class_member', exists (select 1 from public.class_members where user_id = v_uid)
  );
end;
$$;

revoke all on function public.access_status() from public, anon;
grant execute on function public.access_status() to authenticated;

-- ---------------------------------------------------------------------------
-- Certificat : Pro par n'importe quelle source.
-- ---------------------------------------------------------------------------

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
  if not public.has_pro(v_uid) then
    raise exception 'Pro requis' using errcode = 'P0003';
  end if;
  return public.pro_save_certificate(v_uid, p_certificate, 'pro');
end;
$$;

revoke all on function public.unlock_certificate(jsonb) from public, anon;
grant execute on function public.unlock_certificate(jsonb) to authenticated;

-- ---------------------------------------------------------------------------
-- Codes promo : nouveau type « class » (pro_days = durée de l'offre Classe).
-- ---------------------------------------------------------------------------

alter table public.promo_codes drop constraint if exists promo_codes_grants_check;
alter table public.promo_codes
  add constraint promo_codes_grants_check
    check (grants in ('certificate', 'pro', 'class'));
alter table public.promo_codes drop constraint if exists promo_codes_check;
alter table public.promo_codes
  add constraint promo_codes_check
    check (grants = 'certificate' or pro_days is not null);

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
  elsif v_promo.grants = 'class' then
    insert into public.class_access (user_id, class_until)
      values (v_uid, now() + make_interval(days => v_promo.pro_days))
      on conflict (user_id) do update
        set class_until = greatest(public.class_access.class_until, now())
              + make_interval(days => v_promo.pro_days),
            updated_at = now()
      returning class_until into v_until;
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
    'class_until', case when v_promo.grants = 'class' then v_until end,
    'certificate', v_certificate
  );
end;
$$;

revoke all on function public.redeem_promo(text, jsonb) from public, anon;
grant execute on function public.redeem_promo(text, jsonb) to authenticated;

-- ---------------------------------------------------------------------------
-- Paiements : offres class_monthly et class_yearly.
-- ---------------------------------------------------------------------------

alter table public.payment_prices drop constraint if exists payment_prices_offer_check;
alter table public.payment_prices
  add constraint payment_prices_offer_check
    check (offer in ('monthly', 'yearly', 'certificate', 'class_monthly', 'class_yearly'));
alter table public.payments drop constraint if exists payments_offer_check;
alter table public.payments
  add constraint payments_offer_check
    check (offer in ('monthly', 'yearly', 'certificate', 'class_monthly', 'class_yearly'));

-- Prix : 10 000 FCFA par mois, 90 000 FCFA par an (EUR en centimes).
insert into public.payment_prices (currency, offer, amount) values
  ('XOF', 'class_monthly', 10000), ('XOF', 'class_yearly', 90000),
  ('XAF', 'class_monthly', 10000), ('XAF', 'class_yearly', 90000),
  ('GNF', 'class_monthly', 150000), ('GNF', 'class_yearly', 1350000),
  ('EUR', 'class_monthly', 1500), ('EUR', 'class_yearly', 13500)
on conflict (currency, offer) do update set amount = excluded.amount;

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
  v_class public.class_access;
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

  -- Même règle pour l'offre Classe.
  if p_offer in ('class_monthly', 'class_yearly') then
    select * into v_class from public.class_access where user_id = v_uid;
    if found
      and v_class.class_until > now() + interval '7 days'
      and (p_offer = 'class_monthly' or v_class.plan = 'class_yearly')
    then
      raise exception 'Déjà Classe' using errcode = 'P0005';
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

  v_period := case
    when v_payment.offer in ('yearly', 'class_yearly') then interval '1 year'
    else interval '1 month'
  end;

  if v_payment.offer = 'certificate' then
    perform public.pro_save_certificate(
      v_payment.user_id, v_payment.certificate, 'payment'
    );
  elsif v_payment.offer in ('class_monthly', 'class_yearly') then
    insert into public.class_access (user_id, class_until, plan)
      values (v_payment.user_id, now() + v_period, v_payment.offer)
      on conflict (user_id) do update
        set class_until = greatest(public.class_access.class_until, now()) + v_period,
            plan = case
              when public.class_access.plan = 'class_yearly'
                and public.class_access.class_until > now() then 'class_yearly'
              else excluded.plan
            end,
            updated_at = now();
  else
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

-- ---------------------------------------------------------------------------
-- Classes : réservées à l'offre Classe. 3 classes, 10 élèves par classe.
-- ---------------------------------------------------------------------------

create or replace function public.class_create(p_name text, p_owner_name text)
returns public.classes
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_name text := left(btrim(coalesce(p_name, '')), 60);
  v_owner text := left(coalesce(nullif(btrim(p_owner_name), ''), 'Formateur'), 40);
  v_row public.classes;
begin
  if v_uid is null then
    raise exception 'Non connecté' using errcode = 'P0001';
  end if;
  if not public.class_plan_active(v_uid) then
    raise exception 'Offre Classe requise' using errcode = 'P0016';
  end if;
  if v_name = '' then
    raise exception 'Nom de classe vide' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtext('classes:' || v_uid::text));
  if (select count(*) from public.classes where owner_id = v_uid) >= 3 then
    raise exception 'Trop de classes' using errcode = 'P0012';
  end if;
  insert into public.classes (owner_id, name, owner_name, code)
    values (v_uid, v_name, v_owner, public.class_new_code())
    returning * into v_row;
  return v_row;
end;
$$;

create or replace function public.class_join(
  p_code text,
  p_name text,
  p_avatar_url text
)
returns public.classes
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_code text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  v_name text := left(coalesce(nullif(btrim(p_name), ''), 'Élève'), 40);
  v_avatar text := case
    when p_avatar_url is not null and char_length(p_avatar_url) <= 500
      then p_avatar_url
  end;
  v_class public.classes;
begin
  if v_uid is null then
    raise exception 'Non connecté' using errcode = 'P0001';
  end if;
  select * into v_class from public.classes where code = v_code;
  if not found then
    raise exception 'Code inconnu' using errcode = 'P0010';
  end if;
  if v_class.owner_id = v_uid then
    raise exception 'Sa propre classe' using errcode = 'P0013';
  end if;
  if exists (
    select 1 from public.class_members
    where class_id = v_class.id and user_id = v_uid
  ) then
    return v_class;
  end if;
  if not public.class_plan_active(v_class.owner_id) then
    raise exception 'Classe fermée' using errcode = 'P0017';
  end if;
  perform pg_advisory_xact_lock(hashtext('class:' || v_class.id::text));
  if (select count(*) from public.class_members where class_id = v_class.id) >= 10 then
    raise exception 'Classe complète' using errcode = 'P0011';
  end if;
  insert into public.class_members (class_id, user_id, name, avatar_url)
    values (v_class.id, v_uid, v_name, v_avatar);
  return v_class;
end;
$$;

create or replace function public.class_assign(
  p_class uuid,
  p_kind text,
  p_lesson_id text,
  p_target_wpm integer,
  p_target_accuracy integer,
  p_due_on date
)
returns public.class_assignments
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.class_assignments;
begin
  if not public.class_is_owner(p_class) then
    raise exception 'Classe introuvable' using errcode = 'P0014';
  end if;
  if not public.class_plan_active(auth.uid()) then
    raise exception 'Offre Classe requise' using errcode = 'P0016';
  end if;
  if (select count(*) from public.class_assignments where class_id = p_class) >= 30 then
    raise exception 'Trop de devoirs' using errcode = 'P0015';
  end if;
  insert into public.class_assignments (
    class_id, kind, lesson_id, target_wpm, target_accuracy, due_on
  )
  values (
    p_class,
    p_kind,
    case when p_kind = 'lesson' then p_lesson_id end,
    case when p_kind = 'speed' then p_target_wpm end,
    case when p_kind = 'speed' then p_target_accuracy end,
    case when p_due_on >= current_date then p_due_on end
  )
  returning * into v_row;
  return v_row;
end;
$$;

-- Les droits d'exécution existants (create or replace les garde) :
-- class_create, class_join, class_assign restent ouverts aux comptes connectés.

notify pgrst, 'reload schema';
