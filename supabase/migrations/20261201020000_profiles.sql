-- Profils : photos de profil et suppression du compte par l'utilisateur.
-- Le nom affiché et l'adresse de la photo sont gardés dans les métadonnées
-- du compte (auth.users.raw_user_meta_data) : aucune table à créer.

-- 1. Photos de profil : dossier public en lecture, une photo par compte
--    (<id du compte>/avatar.webp), 512 Ko au plus (l'app envoie ~10 Ko).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 524288, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Chaque compte ne gère que les fichiers de son propre dossier.
drop policy if exists "Avatar : lire le sien" on storage.objects;
create policy "Avatar : lire le sien" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Avatar : ajouter le sien" on storage.objects;
create policy "Avatar : ajouter le sien" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Avatar : remplacer le sien" on storage.objects;
create policy "Avatar : remplacer le sien" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Avatar : supprimer le sien" on storage.objects;
create policy "Avatar : supprimer le sien" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- 2. Suppression du compte par son propriétaire. Les données synchronisées
--    (public.user_data) partent avec lui (on delete cascade) ; l'app retire
--    la photo juste avant.
create or replace function public.delete_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Non connecté';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;
