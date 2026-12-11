-- Journal du coach (habitudes de frappe et dernières parties) : nouvelle
-- partie des données synchronisées. Sans danger pour les versions
-- précédentes de l'app (colonne facultative ; l'app synchronise sans elle
-- tant qu'elle manque).

alter table public.user_data
  add column if not exists coach jsonb;

-- Le garde-fou de taille compte aussi la nouvelle colonne.
alter table public.user_data
  drop constraint if exists user_data_size;
alter table public.user_data
  add constraint user_data_size check (
    coalesce(pg_column_size(history), 0)
      + coalesce(pg_column_size(lessons), 0)
      + coalesce(pg_column_size(daily), 0)
      + coalesce(pg_column_size(heatmap), 0)
      + coalesce(pg_column_size(rewards), 0)
      + coalesce(pg_column_size(words), 0)
      + coalesce(pg_column_size(coach), 0) < 1000000
  );

-- PostgREST relit le schéma pour connaître la nouvelle colonne.
notify pgrst, 'reload schema';
