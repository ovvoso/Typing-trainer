-- Plan Classe, fiche élève : touches difficiles et historique jour par jour.
-- À exécuter après 20261215000000_classes.sql. Réexécutable sans risque.

-- Touches où l'élève se trompe le plus (une lettre chacune, 8 au plus).
alter table public.class_members
  add column if not exists weak_keys text[] not null default '{}'
  check (cardinality(weak_keys) <= 8);

-- Une ligne par élève, par classe et par jour où il a joué. Gardée 180 jours.
create table if not exists public.class_progress (
  class_id uuid not null,
  user_id uuid not null,
  day date not null,
  recent_wpm integer not null default 0 check (recent_wpm between 0 and 400),
  accuracy integer not null default 0 check (accuracy between 0 and 100),
  minutes integer not null default 0 check (minutes between 0 and 1440),
  lessons_passed integer not null default 0 check (lessons_passed between 0 and 10000),
  xp integer not null default 0 check (xp between 0 and 10000000),
  primary key (class_id, user_id, day),
  -- Élève retiré ou parti : son historique part avec lui.
  foreign key (class_id, user_id)
    references public.class_members (class_id, user_id) on delete cascade
);

alter table public.class_progress enable row level security;

drop policy if exists "Historique : soi-même ou son formateur" on public.class_progress;
create policy "Historique : soi-même ou son formateur" on public.class_progress
  for select to authenticated
  using (
    user_id = (select auth.uid()) or public.class_is_owner(class_id)
  );

-- Aucune écriture directe : seulement par class_sync.
revoke insert, update, delete on public.class_progress from anon, authenticated;
grant select on public.class_progress to authenticated;

-- Nouvelle version de class_sync : mêmes paramètres, plus les touches
-- difficiles et la journée de l'élève. Les nouveaux paramètres ont une
-- valeur par défaut : une ancienne version de l'app continue de marcher.
drop function if exists public.class_sync(
  text, text, integer, integer, integer, integer, integer, integer, integer,
  integer, timestamptz
);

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
  p_last_played_at timestamptz,
  p_weak_keys text[] default null,
  p_day date default null,
  p_day_minutes integer default null
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_count integer;
  v_keys text[];
begin
  if v_uid is null then
    raise exception 'Non connecté' using errcode = 'P0001';
  end if;

  -- Touches : une lettre chacune, sans doublon, 8 au plus.
  if p_weak_keys is not null then
    select coalesce(array_agg(k order by ord), '{}') into v_keys
    from (
      select distinct on (k) k, ord
      from unnest(p_weak_keys) with ordinality as t(k, ord)
      where char_length(k) = 1
      order by k, ord
    ) keys;
    v_keys := v_keys[1:8];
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
    weak_keys = coalesce(v_keys, weak_keys),
    updated_at = now()
  where user_id = v_uid;
  get diagnostics v_count = row_count;

  -- Journée de l'élève (date locale, à un jour près de celle du serveur).
  if p_day is not null and p_day between current_date - 1 and current_date + 1 then
    insert into public.class_progress (
      class_id, user_id, day, recent_wpm, accuracy, minutes, lessons_passed, xp
    )
    select
      m.class_id, v_uid, p_day,
      m.recent_wpm, m.accuracy,
      least(greatest(coalesce(p_day_minutes, 0), 0), 1440),
      m.lessons_passed, m.xp
    from public.class_members m
    where m.user_id = v_uid
    on conflict (class_id, user_id, day) do update set
      recent_wpm = excluded.recent_wpm,
      accuracy = excluded.accuracy,
      minutes = excluded.minutes,
      lessons_passed = excluded.lessons_passed,
      xp = excluded.xp;

    delete from public.class_progress
    where user_id = v_uid and day < current_date - 180;
  end if;

  return v_count;
end;
$$;

revoke all on function public.class_sync(
  text, text, integer, integer, integer, integer, integer, integer, integer,
  integer, timestamptz, text[], date, integer
) from public, anon;
grant execute on function public.class_sync(
  text, text, integer, integer, integer, integer, integer, integer, integer,
  integer, timestamptz, text[], date, integer
) to authenticated;

notify pgrst, 'reload schema';
