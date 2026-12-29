-- Supabase SQL editor. An administrator uploads objects with a server-side secret.
begin;
insert into storage.buckets (id,name,public,file_size_limit)
values ('bigbug-private','bigbug-private',false,40000000)
on conflict (id) do update set public=false,file_size_limit=40000000;

drop policy if exists "BigBug Google members" on storage.objects;
create policy "BigBug Google members" on storage.objects for select to authenticated
using (bucket_id='bigbug-private' and name like 'files/%'
       and (select auth.jwt())->'app_metadata'->>'provider'='google');

-- Do not let broader existing policies give other clients access to this bucket.
drop policy if exists "BigBug private reads" on storage.objects;
create policy "BigBug private reads" on storage.objects as restrictive for select to anon,authenticated
using (bucket_id <> 'bigbug-private' or (
       (select auth.role())='authenticated' and name like 'files/%'
       and (select auth.jwt())->'app_metadata'->>'provider'='google'));
drop policy if exists "BigBug private inserts" on storage.objects;
create policy "BigBug private inserts" on storage.objects as restrictive for insert to anon,authenticated
with check (bucket_id <> 'bigbug-private');
drop policy if exists "BigBug private updates" on storage.objects;
create policy "BigBug private updates" on storage.objects as restrictive for update to anon,authenticated
using (bucket_id <> 'bigbug-private') with check (bucket_id <> 'bigbug-private');
drop policy if exists "BigBug private deletes" on storage.objects;
create policy "BigBug private deletes" on storage.objects as restrictive for delete to anon,authenticated
using (bucket_id <> 'bigbug-private');
commit;
