-- Plan Classe, devoirs : le formateur donne une leçon ou un objectif de
-- vitesse à toute sa classe, et voit qui l'a fait.
-- À exécuter après 20261215000000_classes.sql. Réexécutable sans risque.

create table if not exists public.class_assignments (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes (id) on delete cascade,
  -- « lesson » : réussir une leçon ; « speed » : une partie à X mpm et Y %.
  kind text not null check (kind in ('lesson', 'speed')),
  lesson_id text check (lesson_id ~ '^[a-z0-9-]{1,60}$'),
  target_wpm integer check (target_wpm between 5 and 200),
  target_accuracy integer check (target_accuracy between 50 and 100),
  due_on date,
  created_at timestamptz not null default now(),
  check (
    (kind = 'lesson' and lesson_id is not null)
    or (kind = 'speed' and target_wpm is not null and target_accuracy is not null)
  )
);

create index if not exists class_assignments_class
  on public.class_assignments (class_id, created_at);

create table if not exists public.class_assignment_done (
  assignment_id uuid not null
    references public.class_assignments (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  done_at timestamptz not null default now(),
  wpm integer not null default 0 check (wpm between 0 and 400),
  accuracy integer not null default 0 check (accuracy between 0 and 100),
  primary key (assignment_id, user_id)
);

alter table public.class_assignments enable row level security;
alter table public.class_assignment_done enable row level security;

drop policy if exists "Devoirs : formateur ou élève" on public.class_assignments;
create policy "Devoirs : formateur ou élève" on public.class_assignments
  for select to authenticated
  using (public.class_is_owner(class_id) or public.class_is_member(class_id));

drop policy if exists "Devoirs faits : soi-même ou son formateur" on public.class_assignment_done;
create policy "Devoirs faits : soi-même ou son formateur" on public.class_assignment_done
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or exists (
      select 1 from public.class_assignments a
      where a.id = assignment_id and public.class_is_owner(a.class_id)
    )
  );

-- Aucune écriture directe : seulement par les fonctions ci-dessous.
revoke insert, update, delete on public.class_assignments from anon, authenticated;
revoke insert, update, delete on public.class_assignment_done from anon, authenticated;
grant select on public.class_assignments to authenticated;
grant select on public.class_assignment_done to authenticated;

-- Donner un devoir (formateur). 30 devoirs au plus par classe.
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

-- Retirer un devoir (formateur) : ses validations partent avec lui.
create or replace function public.class_unassign(p_assignment uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.class_assignments a
  where a.id = p_assignment and public.class_is_owner(a.class_id);
  if not found then
    raise exception 'Devoir introuvable' using errcode = 'P0014';
  end if;
end;
$$;

-- Devoir fait (app de l'élève). Un objectif de vitesse doit être atteint.
-- Renvoie true si la validation est enregistrée (ou l'était déjà).
create or replace function public.class_assignment_done(
  p_assignment uuid,
  p_wpm integer,
  p_accuracy integer
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.class_assignments;
begin
  if v_uid is null then
    raise exception 'Non connecté' using errcode = 'P0001';
  end if;
  select * into v_row from public.class_assignments where id = p_assignment;
  if not found or not exists (
    select 1 from public.class_members
    where class_id = v_row.class_id and user_id = v_uid
  ) then
    raise exception 'Devoir introuvable' using errcode = 'P0014';
  end if;
  if v_row.kind = 'speed' and (
    coalesce(p_wpm, 0) < v_row.target_wpm
    or coalesce(p_accuracy, 0) < v_row.target_accuracy
  ) then
    return false;
  end if;
  insert into public.class_assignment_done (assignment_id, user_id, wpm, accuracy)
  values (
    p_assignment, v_uid,
    least(greatest(coalesce(p_wpm, 0), 0), 400),
    least(greatest(coalesce(p_accuracy, 0), 0), 100)
  )
  on conflict (assignment_id, user_id) do nothing;
  return true;
end;
$$;

revoke all on function public.class_assign(uuid, text, text, integer, integer, date) from public, anon;
revoke all on function public.class_unassign(uuid) from public, anon;
revoke all on function public.class_assignment_done(uuid, integer, integer) from public, anon;
grant execute on function public.class_assign(uuid, text, text, integer, integer, date) to authenticated;
grant execute on function public.class_unassign(uuid) to authenticated;
grant execute on function public.class_assignment_done(uuid, integer, integer) to authenticated;

notify pgrst, 'reload schema';
