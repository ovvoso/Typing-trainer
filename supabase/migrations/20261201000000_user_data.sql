-- Données de progression synchronisées : une ligne par compte.
-- Chaque colonne JSON contient une enveloppe { version, data }, au même
-- format que le stockage local de l'app.

create table if not exists public.user_data (
  user_id uuid primary key references auth.users (id) on delete cascade,
  -- Incrémenté à chaque écriture : un appareil n'écrase jamais une version
  -- qu'il n'a pas lue (il relit, fusionne et recommence).
  revision bigint not null default 1 check (revision > 0),
  history jsonb,
  lessons jsonb,
  daily jsonb,
  heatmap jsonb,
  updated_at timestamptz not null default now(),
  -- Garde-fou : quelques dizaines de Ko suffisent largement.
  constraint user_data_size check (
    coalesce(pg_column_size(history), 0)
      + coalesce(pg_column_size(lessons), 0)
      + coalesce(pg_column_size(daily), 0)
      + coalesce(pg_column_size(heatmap), 0) < 1000000
  )
);

-- Sécurité au niveau des lignes : chaque compte ne voit et ne modifie que
-- sa propre ligne.
alter table public.user_data enable row level security;

drop policy if exists "Lire ses données" on public.user_data;
create policy "Lire ses données" on public.user_data
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Créer ses données" on public.user_data;
create policy "Créer ses données" on public.user_data
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Modifier ses données" on public.user_data;
create policy "Modifier ses données" on public.user_data
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Date de dernière modification, tenue par le serveur.
create or replace function public.user_data_touch()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists user_data_touch on public.user_data;
create trigger user_data_touch
  before update on public.user_data
  for each row execute function public.user_data_touch();
