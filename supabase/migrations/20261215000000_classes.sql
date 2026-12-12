-- Plan Classe : un formateur (école, centre de formation, cybercafé) crée
-- une classe ; ses élèves la rejoignent avec un code ou un lien, puis leurs
-- progrès lui remontent automatiquement.
--
-- Règle de sécurité : aucune écriture directe. Tout passe par les fonctions
-- ci-dessous, qui vérifient qui appelle. Un élève ne voit que ses classes ;
-- un formateur ne voit que les élèves de ses classes.

-- ---------------------------------------------------------------------------
-- Classes
-- ---------------------------------------------------------------------------

create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  -- Nom du formateur, montré aux élèves (« Classe de M. Diallo »).
  owner_name text not null check (char_length(owner_name) between 1 and 40),
  -- Code d'invitation : 8 caractères sans ambiguïté (pas de 0/O ni 1/I).
  code text not null unique check (code ~ '^[2-9A-HJ-NP-Z]{8}$'),
  created_at timestamptz not null default now()
);

create index if not exists classes_owner on public.classes (owner_id);

-- ---------------------------------------------------------------------------
-- Élèves : une ligne par élève et par classe, avec ses derniers chiffres.
-- ---------------------------------------------------------------------------

create table if not exists public.class_members (
  class_id uuid not null references public.classes (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  avatar_url text check (avatar_url is null or char_length(avatar_url) <= 500),
  joined_at timestamptz not null default now(),
  -- Chiffres envoyés par l'app de l'élève (voir class_sync).
  xp integer not null default 0 check (xp between 0 and 10000000),
  streak integer not null default 0 check (streak between 0 and 100000),
  best_wpm integer not null default 0 check (best_wpm between 0 and 400),
  recent_wpm integer not null default 0 check (recent_wpm between 0 and 400),
  accuracy integer not null default 0 check (accuracy between 0 and 100),
  lessons_passed integer not null default 0 check (lessons_passed between 0 and 10000),
  stars integer not null default 0 check (stars between 0 and 30000),
  week_minutes integer not null default 0 check (week_minutes between 0 and 10080),
  last_played_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (class_id, user_id)
);

create index if not exists class_members_user on public.class_members (user_id);

alter table public.classes enable row level security;
alter table public.class_members enable row level security;

-- Le formateur de la classe ? (security definer : évite la récursion des
-- politiques entre les deux tables.)
create or replace function public.class_is_owner(p_class uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.classes
    where id = p_class and owner_id = (select auth.uid())
  );
$$;

create or replace function public.class_is_member(p_class uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.class_members
    where class_id = p_class and user_id = (select auth.uid())
  );
$$;

drop policy if exists "Classes : formateur ou élève" on public.classes;
create policy "Classes : formateur ou élève" on public.classes
  for select to authenticated
  using (
    owner_id = (select auth.uid()) or public.class_is_member(id)
  );

drop policy if exists "Élèves : soi-même ou son formateur" on public.class_members;
create policy "Élèves : soi-même ou son formateur" on public.class_members
  for select to authenticated
  using (
    user_id = (select auth.uid()) or public.class_is_owner(class_id)
  );

revoke insert, update, delete on public.classes from anon, authenticated;
revoke insert, update, delete on public.class_members from anon, authenticated;
revoke all on public.classes, public.class_members from anon;

-- ---------------------------------------------------------------------------
-- Fonctions
-- ---------------------------------------------------------------------------

-- Limites de la version d'essai (gratuite).
-- 20 classes par formateur, 200 élèves par classe.

create or replace function public.class_new_code()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  v_alphabet constant text := '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  v_code text;
begin
  loop
    v_code := '';
    for i in 1..8 loop
      v_code := v_code || substr(v_alphabet, 1 + floor(random() * 32)::int, 1);
    end loop;
    exit when not exists (select 1 from public.classes where code = v_code);
  end loop;
  return v_code;
end;
$$;

-- Crée une classe ; renvoie sa ligne (avec le code d'invitation).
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
  if v_name = '' then
    raise exception 'Nom de classe vide' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtext('classes:' || v_uid::text));
  if (select count(*) from public.classes where owner_id = v_uid) >= 20 then
    raise exception 'Trop de classes' using errcode = 'P0012';
  end if;
  insert into public.classes (owner_id, name, owner_name, code)
    values (v_uid, v_name, v_owner, public.class_new_code())
    returning * into v_row;
  return v_row;
end;
$$;

-- Rejoint une classe avec son code ; renvoie la classe.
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
  perform pg_advisory_xact_lock(hashtext('class:' || v_class.id::text));
  if (select count(*) from public.class_members where class_id = v_class.id) >= 200 then
    raise exception 'Classe complète' using errcode = 'P0011';
  end if;
  insert into public.class_members (class_id, user_id, name, avatar_url)
    values (v_class.id, v_uid, v_name, v_avatar);
  return v_class;
end;
$$;

-- L'élève quitte une classe.
create or replace function public.class_leave(p_class uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.class_members
  where class_id = p_class and user_id = (select auth.uid());
$$;

-- Le formateur retire un élève.
create or replace function public.class_remove_member(p_class uuid, p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.class_is_owner(p_class) then
    raise exception 'Classe introuvable' using errcode = 'P0014';
  end if;
  delete from public.class_members where class_id = p_class and user_id = p_user;
end;
$$;

-- Nouveau code d'invitation (l'ancien ne marche plus) ; renvoie la classe.
create or replace function public.class_reset_code(p_class uuid)
returns public.classes
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.classes;
begin
  if not public.class_is_owner(p_class) then
    raise exception 'Classe introuvable' using errcode = 'P0014';
  end if;
  update public.classes set code = public.class_new_code()
    where id = p_class
    returning * into v_row;
  return v_row;
end;
$$;

-- Supprime une classe (et la liste de ses élèves).
create or replace function public.class_delete(p_class uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.class_is_owner(p_class) then
    raise exception 'Classe introuvable' using errcode = 'P0014';
  end if;
  delete from public.classes where id = p_class;
end;
$$;

-- L'app de l'élève envoie ses chiffres à toutes ses classes. Renvoie le
-- nombre de classes mises à jour (0 : l'élève n'est dans aucune classe).
create or replace function public.class_sync(
  p_name text,
  p_avatar_url text,
  p_xp integer,
  p_streak integer,
  p_best_wpm integer,
  p_recent_wpm integer,
  p_accuracy integer,
  p_lessons_passed integer,
  p_stars integer,
  p_week_minutes integer,
  p_last_played_at timestamptz
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_count integer;
begin
  if v_uid is null then
    raise exception 'Non connecté' using errcode = 'P0001';
  end if;
  update public.class_members set
    name = left(coalesce(nullif(btrim(p_name), ''), name), 40),
    avatar_url = case
      when p_avatar_url is not null and char_length(p_avatar_url) <= 500
        then p_avatar_url
    end,
    xp = least(greatest(coalesce(p_xp, 0), 0), 10000000),
    streak = least(greatest(coalesce(p_streak, 0), 0), 100000),
    best_wpm = least(greatest(coalesce(p_best_wpm, 0), 0), 400),
    recent_wpm = least(greatest(coalesce(p_recent_wpm, 0), 0), 400),
    accuracy = least(greatest(coalesce(p_accuracy, 0), 0), 100),
    lessons_passed = least(greatest(coalesce(p_lessons_passed, 0), 0), 10000),
    stars = least(greatest(coalesce(p_stars, 0), 0), 30000),
    week_minutes = least(greatest(coalesce(p_week_minutes, 0), 0), 10080),
    last_played_at = case
      when p_last_played_at <= now() + interval '1 day' then p_last_played_at
      else last_played_at
    end,
    updated_at = now()
  where user_id = v_uid;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function public.class_is_owner(uuid) from public, anon;
revoke all on function public.class_is_member(uuid) from public, anon;
revoke all on function public.class_new_code() from public, anon, authenticated;
revoke all on function public.class_create(text, text) from public, anon;
revoke all on function public.class_join(text, text, text) from public, anon;
revoke all on function public.class_leave(uuid) from public, anon;
revoke all on function public.class_remove_member(uuid, uuid) from public, anon;
revoke all on function public.class_reset_code(uuid) from public, anon;
revoke all on function public.class_delete(uuid) from public, anon;
revoke all on function public.class_sync(
  text, text, integer, integer, integer, integer, integer, integer, integer,
  integer, timestamptz
) from public, anon;

grant execute on function public.class_is_owner(uuid) to authenticated;
grant execute on function public.class_is_member(uuid) to authenticated;
grant execute on function public.class_create(text, text) to authenticated;
grant execute on function public.class_join(text, text, text) to authenticated;
grant execute on function public.class_leave(uuid) to authenticated;
grant execute on function public.class_remove_member(uuid, uuid) to authenticated;
grant execute on function public.class_reset_code(uuid) to authenticated;
grant execute on function public.class_delete(uuid) to authenticated;
grant execute on function public.class_sync(
  text, text, integer, integer, integer, integer, integer, integer, integer,
  integer, timestamptz
) to authenticated;

notify pgrst, 'reload schema';
