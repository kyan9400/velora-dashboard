create table public.velora_workspaces (
  owner_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  revision bigint not null default 1 check (revision > 0),
  workspace jsonb not null check (
    jsonb_typeof(workspace) = 'object'
    and workspace ?& array['name','goal','deals','tasks']
    and jsonb_typeof(workspace->'deals') = 'array'
    and jsonb_typeof(workspace->'tasks') = 'array'
    and jsonb_typeof(workspace->'name') = 'string'
    and jsonb_typeof(workspace->'goal') = 'number'
    and octet_length(workspace::text) <= 1500000
  )
);

alter table public.velora_workspaces enable row level security;
revoke all on public.velora_workspaces from public, anon, authenticated;
grant select, insert (workspace), update (workspace, revision)
  on public.velora_workspaces to authenticated;

create policy "Read own sales workspace" on public.velora_workspaces
  for select to authenticated using ((select auth.uid()) = owner_id);
create policy "Initialize own sales workspace" on public.velora_workspaces
  for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy "Update own sales workspace" on public.velora_workspaces
  for update to authenticated using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
