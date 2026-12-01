-- Ligues de la semaine : groupes de 30 joueurs au plus, classés par l'XP
-- gagnée depuis lundi (UTC). En fin de semaine, les 7 premiers montent d'une
-- division, les 5 derniers descendent (groupes de plus de 10 joueurs), ainsi
-- que ceux qui n'ont rien joué. Les écritures passent uniquement par la
-- fonction league_sync() : personne ne peut modifier la ligne d'un autre.

create table if not exists public.league_groups (
  id uuid primary key default gen_random_uuid(),
  week date not null,
  division smallint not null check (division between 0 and 6),
  size integer not null default 0 check (size between 0 and 30),
  created_at timestamptz not null default now()
);

create index if not exists league_groups_open
  on public.league_groups (week, division, created_at)
  where size < 30;

create table if not exists public.league_members (
  week date not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  group_id uuid not null references public.league_groups (id) on delete cascade,
  division smallint not null check (division between 0 and 6),
  xp integer not null default 0 check (xp between 0 and 100000),
  name text not null check (char_length(name) between 1 and 40),
  avatar_url text check (avatar_url is null or char_length(avatar_url) <= 500),
  -- Résultat de la semaine précédente, calculé à l'inscription.
  previous_division smallint check (previous_division between 0 and 6),
  previous_rank integer check (previous_rank > 0),
  previous_size integer check (previous_size > 0),
  updated_at timestamptz not null default now(),
  primary key (week, user_id)
);

create index if not exists league_members_group
  on public.league_members (group_id, xp desc);

-- Lecture : les classements sont publics entre joueurs connectés (nom,
-- photo, XP). Aucune écriture directe.
alter table public.league_groups enable row level security;
alter table public.league_members enable row level security;

drop policy if exists "Ligues : lire les membres" on public.league_members;
create policy "Ligues : lire les membres" on public.league_members
  for select to authenticated
  using (true);

revoke insert, update, delete on public.league_members from anon, authenticated;
revoke all on public.league_groups from anon, authenticated;

-- Lundi de la semaine en cours (UTC).
create or replace function public.league_week()
returns date
language sql
stable
set search_path = ''
as $$
  select date_trunc('week', now() at time zone 'utc')::date;
$$;

-- Inscription à la ligue de la semaine (si besoin), mise à jour du nom, de
-- la photo et de l'XP (qui ne peut que monter dans la semaine). Renvoie la
-- ligne du joueur.
create or replace function public.league_sync(
  p_name text,
  p_avatar_url text,
  p_xp integer
)
returns public.league_members
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_week date := public.league_week();
  v_name text := left(coalesce(nullif(btrim(p_name), ''), 'Joueur'), 40);
  v_avatar text := case
    when p_avatar_url is not null and char_length(p_avatar_url) <= 500
      then p_avatar_url
  end;
  v_xp integer := least(greatest(coalesce(p_xp, 0), 0), 100000);
  v_row public.league_members;
  v_prev public.league_members;
  v_rank integer;
  v_size integer;
  v_division smallint := 0;
  v_group uuid;
begin
  if v_uid is null then
    raise exception 'Non connecté';
  end if;

  select * into v_row from public.league_members
    where week = v_week and user_id = v_uid;

  if not found then
    -- Division de la semaine : d'après le résultat de la semaine passée, ou
    -- la dernière division connue.
    select * into v_prev from public.league_members
      where week = v_week - 7 and user_id = v_uid;
    if found then
      select count(*) filter (where m.xp > v_prev.xp) + 1, count(*)
        into v_rank, v_size
        from public.league_members m
        where m.group_id = v_prev.group_id;
      v_division := v_prev.division;
      if v_prev.xp > 0 and v_rank <= 7 then
        v_division := least(v_division + 1, 6);
      elsif v_prev.xp = 0 or (v_size > 10 and v_rank > v_size - 5) then
        v_division := greatest(v_division - 1, 0);
      end if;
    else
      select division into v_division from public.league_members
        where user_id = v_uid order by week desc limit 1;
      v_division := coalesce(v_division, 0);
    end if;

    -- Un seul groupe ouvert à la fois par division : pas de doublon.
    perform pg_advisory_xact_lock(hashtext(v_week::text || ':' || v_division));
    select id into v_group from public.league_groups
      where week = v_week and division = v_division and size < 30
      order by created_at
      limit 1;
    if v_group is null then
      insert into public.league_groups (week, division)
        values (v_week, v_division)
        returning id into v_group;
    end if;
    update public.league_groups set size = size + 1 where id = v_group;

    insert into public.league_members (
      week, user_id, group_id, division, xp, name, avatar_url,
      previous_division, previous_rank, previous_size
    ) values (
      v_week, v_uid, v_group, v_division, v_xp, v_name, v_avatar,
      v_prev.division, v_rank, v_size
    )
    returning * into v_row;
  else
    update public.league_members
      set xp = greatest(xp, v_xp),
          name = v_name,
          avatar_url = v_avatar,
          updated_at = now()
      where week = v_week and user_id = v_uid
      returning * into v_row;
  end if;

  return v_row;
end;
$$;

revoke all on function public.league_sync(text, text, integer) from public, anon;
grant execute on function public.league_sync(text, text, integer) to authenticated;
grant execute on function public.league_week() to authenticated;

notify pgrst, 'reload schema';
