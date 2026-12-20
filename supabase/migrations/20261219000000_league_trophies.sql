-- Vitrine de trophées des ligues : le résultat final de chaque semaine
-- passée du joueur (division, rang et taille du groupe, XP). Les lignes de
-- league_members sont déjà gardées semaine après semaine : rien à stocker de
-- plus, seulement une lecture qui calcule les rangs côté serveur.

create index if not exists league_members_user
  on public.league_members (user_id, week desc);

create or replace function public.league_results()
returns table (
  week date,
  division smallint,
  rank integer,
  size integer,
  xp integer
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    m.week,
    m.division,
    (
      select count(*)::integer
      from public.league_members o
      where o.group_id = m.group_id and o.xp > m.xp
    ) + 1,
    (
      select count(*)::integer
      from public.league_members o
      where o.group_id = m.group_id
    ),
    m.xp
  from public.league_members m
  where m.user_id = auth.uid()
    and m.week < public.league_week()
  order by m.week desc
  limit 520;
$$;

revoke all on function public.league_results() from public, anon;
grant execute on function public.league_results() to authenticated;

notify pgrst, 'reload schema';
