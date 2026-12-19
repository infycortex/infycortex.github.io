-- InfyCortex Solution website — security check (read-only) + optional admin lock.
-- Run in: Supabase Dashboard -> SQL Editor -> New query -> paste -> Run.
--
-- PART A only reads system tables and changes nothing. Run it first.

-- A1. Tables in public schema that do NOT have RLS enabled (should be empty).
select tablename
from pg_tables
where schemaname = 'public'
  and rowsecurity = false
order by tablename;

-- A2. Which roles can do what on the site_* tables (anon should only INSERT
--     site_applications, site_enquiries and SELECT site_settings / site_projects / site_demos).
select table_name, grantee, string_agg(privilege_type, ', ' order by privilege_type) as privileges
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name like 'site_%'
  and grantee in ('anon', 'authenticated', 'PUBLIC')
group by table_name, grantee
order by table_name, grantee;

-- A3. Every RLS policy on the site_* tables and the storage bucket.
select schemaname, tablename, policyname, roles, cmd, qual, with_check
from pg_policies
where tablename like 'site_%'
   or (schemaname = 'storage' and tablename = 'objects' and policyname like 'project_media_%')
order by tablename, policyname;

-- A4. Admin accounts in this Supabase project (the one you log in with).
--     Note the id and email. If there is any account you do not recognise,
--     delete it in Dashboard -> Authentication -> Users and change your password.
select id, email, created_at, last_sign_in_at
from auth.users
order by created_at asc;


-- PART B — optional, do this only when A4 shows exactly the account(s) you use.
--
-- Today the admin policies allow ANY signed-in user ("to authenticated using (true)").
-- Public signups are disabled, so only existing accounts can sign in — but if another
-- account ever exists in this project (for example from the BizApp), it could read
-- every application, enquiry and client. Locking the policies to your own user id
-- closes that gap.
--
-- 1. Copy the id of your admin user from query A4.
-- 2. Replace PASTE-YOUR-USER-UUID inside the single quotes below.
-- 3. Uncomment the whole block (select it, Ctrl+/ in the SQL editor) and Run.
-- 4. Open the private dashboard and check that applications, enquiries and clients load.
--
-- begin;
--
-- drop policy if exists "site_apps_admin_all" on public.site_applications;
-- create policy "site_apps_admin_all" on public.site_applications
--   for all to authenticated
--   using (auth.uid() = 'PASTE-YOUR-USER-UUID'::uuid)
--   with check (auth.uid() = 'PASTE-YOUR-USER-UUID'::uuid);
--
-- drop policy if exists "site_enq_admin_all" on public.site_enquiries;
-- create policy "site_enq_admin_all" on public.site_enquiries
--   for all to authenticated
--   using (auth.uid() = 'PASTE-YOUR-USER-UUID'::uuid)
--   with check (auth.uid() = 'PASTE-YOUR-USER-UUID'::uuid);
--
-- drop policy if exists "site_projects_admin_all" on public.site_projects;
-- create policy "site_projects_admin_all" on public.site_projects
--   for all to authenticated
--   using (auth.uid() = 'PASTE-YOUR-USER-UUID'::uuid)
--   with check (auth.uid() = 'PASTE-YOUR-USER-UUID'::uuid);
--
-- drop policy if exists "site_demos_admin_all" on public.site_demos;
-- create policy "site_demos_admin_all" on public.site_demos
--   for all to authenticated
--   using (auth.uid() = 'PASTE-YOUR-USER-UUID'::uuid)
--   with check (auth.uid() = 'PASTE-YOUR-USER-UUID'::uuid);
--
-- drop policy if exists "site_clients_admin_all" on public.site_clients;
-- create policy "site_clients_admin_all" on public.site_clients
--   for all to authenticated
--   using (auth.uid() = 'PASTE-YOUR-USER-UUID'::uuid)
--   with check (auth.uid() = 'PASTE-YOUR-USER-UUID'::uuid);
--
-- drop policy if exists "site_settings_admin_write" on public.site_settings;
-- create policy "site_settings_admin_write" on public.site_settings
--   for update to authenticated
--   using (auth.uid() = 'PASTE-YOUR-USER-UUID'::uuid)
--   with check (auth.uid() = 'PASTE-YOUR-USER-UUID'::uuid);
--
-- drop policy if exists "project_media_admin_insert" on storage.objects;
-- create policy "project_media_admin_insert" on storage.objects
--   for insert to authenticated
--   with check (bucket_id = 'project-media' and auth.uid() = 'PASTE-YOUR-USER-UUID'::uuid);
--
-- drop policy if exists "project_media_admin_update" on storage.objects;
-- create policy "project_media_admin_update" on storage.objects
--   for update to authenticated
--   using (bucket_id = 'project-media' and auth.uid() = 'PASTE-YOUR-USER-UUID'::uuid)
--   with check (bucket_id = 'project-media' and auth.uid() = 'PASTE-YOUR-USER-UUID'::uuid);
--
-- drop policy if exists "project_media_admin_delete" on storage.objects;
-- create policy "project_media_admin_delete" on storage.objects
--   for delete to authenticated
--   using (bucket_id = 'project-media' and auth.uid() = 'PASTE-YOUR-USER-UUID'::uuid);
--
-- commit;
