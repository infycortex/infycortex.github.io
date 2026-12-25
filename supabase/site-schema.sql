-- InfyCortex Solution website backend (Supabase / Postgres)
-- Run once in: Supabase Dashboard -> SQL Editor -> New query -> paste -> Run.
-- Safe to re-run. Uses the same project as the InfyCortex BizApp.
-- Public site can only INSERT applications/enquiries and READ settings.
-- Only signed-in admin users can read or change anything else.

-- 1. Tables -----------------------------------------------------------

create table if not exists public.site_applications (
  id uuid primary key default gen_random_uuid(),
  public_id text not null unique,
  full_name text not null check (char_length(full_name) between 2 and 120),
  email text not null check (char_length(email) between 5 and 190),
  phone text not null check (char_length(phone) between 10 and 20),
  city text not null check (char_length(city) between 2 and 100),
  college text not null check (char_length(college) between 2 and 190),
  course text not null check (char_length(course) between 2 and 160),
  domain text not null check (char_length(domain) between 2 and 60),
  commitment text not null check (char_length(commitment) between 2 and 60),
  skills text not null check (char_length(skills) between 1 and 500),
  why_text text not null check (char_length(why_text) between 20 and 4000),
  portfolio text check (portfolio is null or char_length(portfolio) <= 300),
  fee_amount integer not null default 199 check (fee_amount >= 0),
  payment_status text not null default 'unpaid'
    check (payment_status in ('unpaid', 'paid', 'refunded')),
  payment_ref text check (payment_ref is null or char_length(payment_ref) <= 120),
  status text not null default 'new'
    check (status in ('new', 'shortlisted', 'active', 'completed', 'rejected')),
  notes text check (notes is null or char_length(notes) <= 3000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Existing databases: the old "responded" status is merged into "shortlisted".
update public.site_applications set status = 'shortlisted' where status = 'responded';
alter table public.site_applications drop constraint if exists site_applications_status_check;
alter table public.site_applications add constraint site_applications_status_check
  check (status in ('new', 'shortlisted', 'active', 'completed', 'rejected'));

create index if not exists site_applications_created_idx on public.site_applications (created_at desc);
create index if not exists site_applications_email_idx on public.site_applications (lower(email));
create index if not exists site_applications_status_idx on public.site_applications (status);
create index if not exists site_applications_payment_idx on public.site_applications (payment_status);

create table if not exists public.site_enquiries (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(full_name) between 2 and 120),
  email text not null check (char_length(email) between 5 and 190),
  phone text not null check (char_length(phone) between 10 and 20),
  service text not null check (char_length(service) between 2 and 80),
  message text not null check (char_length(message) between 10 and 4000),
  status text not null default 'new'
    check (status in ('new', 'replied', 'closed')),
  notes text check (notes is null or char_length(notes) <= 3000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists site_enquiries_created_idx on public.site_enquiries (created_at desc);

create table if not exists public.site_settings (
  id integer primary key default 1 check (id = 1),
  fee_amount integer not null default 199 check (fee_amount >= 0),
  payment_link text not null default '',
  whatsapp text not null default '919021496257',
  internship_open boolean not null default true,
  notice text not null default '',
  updated_at timestamptz not null default now()
);

insert into public.site_settings (id) values (1) on conflict (id) do nothing;

-- 2. updated_at trigger ------------------------------------------------

create or replace function public.site_touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists site_applications_touch on public.site_applications;
create trigger site_applications_touch
  before update on public.site_applications
  for each row execute function public.site_touch_updated_at();

drop trigger if exists site_enquiries_touch on public.site_enquiries;
create trigger site_enquiries_touch
  before update on public.site_enquiries
  for each row execute function public.site_touch_updated_at();

drop trigger if exists site_settings_touch on public.site_settings;
create trigger site_settings_touch
  before update on public.site_settings
  for each row execute function public.site_touch_updated_at();

-- 3. Duplicate guard (light anti-spam on public inserts) ---------------

create or replace function public.site_block_duplicate()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Authenticated owner walk-in entries are allowed to add a repeat email right away.
  if coalesce(current_setting('role', true), '') = 'authenticated' then
    return new;
  end if;

  if tg_table_name = 'site_applications' then
    if exists (
      select 1 from public.site_applications
      where lower(email) = lower(new.email)
        and created_at > now() - interval '12 hours'
    ) then
      raise exception 'An application from this email was already received.';
    end if;
  elsif tg_table_name = 'site_enquiries' then
    if exists (
      select 1 from public.site_enquiries
      where lower(email) = lower(new.email)
        and created_at > now() - interval '1 hour'
    ) then
      raise exception 'An enquiry from this email was already received.';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists site_applications_guard on public.site_applications;
create trigger site_applications_guard
  before insert on public.site_applications
  for each row execute function public.site_block_duplicate();

drop trigger if exists site_enquiries_guard on public.site_enquiries;
create trigger site_enquiries_guard
  before insert on public.site_enquiries
  for each row execute function public.site_block_duplicate();

-- 4. Row Level Security ------------------------------------------------

alter table public.site_applications enable row level security;
alter table public.site_enquiries enable row level security;
alter table public.site_settings enable row level security;

drop policy if exists "site_apps_anon_insert" on public.site_applications;
create policy "site_apps_anon_insert" on public.site_applications
  for insert to anon
  with check (
    status = 'new'
    and payment_status = 'unpaid'
    and payment_ref is null
    and notes is null
  );

drop policy if exists "site_apps_admin_all" on public.site_applications;
create policy "site_apps_admin_all" on public.site_applications
  for all to authenticated
  using (true)
  with check (true);

drop policy if exists "site_enq_anon_insert" on public.site_enquiries;
create policy "site_enq_anon_insert" on public.site_enquiries
  for insert to anon
  with check (status = 'new' and notes is null);

drop policy if exists "site_enq_admin_all" on public.site_enquiries;
create policy "site_enq_admin_all" on public.site_enquiries
  for all to authenticated
  using (true)
  with check (true);

drop policy if exists "site_settings_public_read" on public.site_settings;
create policy "site_settings_public_read" on public.site_settings
  for select to anon, authenticated
  using (true);

drop policy if exists "site_settings_admin_write" on public.site_settings;
create policy "site_settings_admin_write" on public.site_settings
  for update to authenticated
  using (true)
  with check (true);

-- 5. Grants ------------------------------------------------------------

revoke all on public.site_applications from anon;
revoke all on public.site_enquiries from anon;
revoke all on public.site_settings from anon;

grant insert on public.site_applications to anon;
grant insert on public.site_enquiries to anon;
grant select on public.site_settings to anon;

grant select, insert, update, delete on public.site_applications to authenticated;
grant select, insert, update, delete on public.site_enquiries to authenticated;
grant select, insert, update, delete on public.site_settings to authenticated;

-- 6. Keep-alive RPC (the Cloudflare Worker cron calls this every 3 days
--    so the free Supabase project is not paused after 7 inactive days) --

create or replace function public.keepalive()
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
begin
  perform count(*) from public.site_settings;
  return v_now;
end;
$$;

revoke all on function public.keepalive() from public;
grant execute on function public.keepalive() to anon, authenticated;

-- 7. Our Work (portfolio projects) + photo storage ----------------------

create table if not exists public.site_projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 2 and 80),
  title text not null check (char_length(title) between 2 and 120),
  summary text not null check (char_length(summary) between 10 and 300),
  description text not null check (char_length(description) between 10 and 8000),
  category text not null check (category in ('software', 'hardware', 'both')),
  tags text[] not null default '{}',
  cover_image text check (cover_image is null or char_length(cover_image) <= 600),
  gallery jsonb not null default '[]'::jsonb,
  video_url text check (video_url is null or char_length(video_url) <= 600),
  project_url text check (project_url is null or char_length(project_url) <= 600),
  status text not null default 'published' check (status in ('published', 'draft')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists site_projects_status_idx on public.site_projects (status, sort_order, created_at desc);

-- Allow the new 'both' type on tables created before this update.
alter table public.site_projects drop constraint if exists site_projects_category_check;
alter table public.site_projects add constraint site_projects_category_check
  check (category in ('software', 'hardware', 'both'));

drop trigger if exists site_projects_touch on public.site_projects;
create trigger site_projects_touch
  before update on public.site_projects
  for each row execute function public.site_touch_updated_at();

alter table public.site_projects enable row level security;

drop policy if exists "site_projects_public_read" on public.site_projects;
create policy "site_projects_public_read" on public.site_projects
  for select to anon, authenticated
  using (status = 'published');

drop policy if exists "site_projects_admin_all" on public.site_projects;
create policy "site_projects_admin_all" on public.site_projects
  for all to authenticated
  using (true)
  with check (true);

revoke all on public.site_projects from anon;
grant select on public.site_projects to anon;
grant select, insert, update, delete on public.site_projects to authenticated;

-- Photo uploads from the private dashboard (cover + gallery images, compressed
-- in the browser before upload). Public bucket = anyone can view photos;
-- only a signed-in admin can upload, replace or delete them.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('project-media', 'project-media', true, 52428800,
        array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm', 'application/pdf'])
on conflict (id) do update
  set public = true,
      file_size_limit = 52428800,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm', 'application/pdf'];

drop policy if exists "project_media_public_read" on storage.objects;
create policy "project_media_public_read" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'project-media');

drop policy if exists "project_media_admin_insert" on storage.objects;
create policy "project_media_admin_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'project-media');

drop policy if exists "project_media_admin_update" on storage.objects;
create policy "project_media_admin_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'project-media')
  with check (bucket_id = 'project-media');

drop policy if exists "project_media_admin_delete" on storage.objects;
create policy "project_media_admin_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'project-media');

-- 8. Internship sample documents (offer letter + certificate) -----------
-- Uploaded from the private dashboard -> Settings. Empty string = the website shows
-- its built-in sample files from assets/samples/.

alter table public.site_settings
  add column if not exists sample_offer_pdf text not null default '',
  add column if not exists sample_offer_img text not null default '',
  add column if not exists sample_cert_pdf text not null default '',
  add column if not exists sample_cert_img text not null default '';

update storage.buckets
  set allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm', 'application/pdf']
  where id = 'project-media';

-- 9. Our Work: websites & applications (demos) ---------------------------
-- Simple showcase cards on the Our Work page: cover image, live link and a
-- short description. kind = 'website' for Websites tab, 'app' for
-- Applications tab. Photos go to the same project-media bucket.

create table if not exists public.site_demos (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('website', 'app')),
  title text not null check (char_length(title) between 2 and 120),
  link_url text not null check (link_url ~ '^https?://' and char_length(link_url) <= 600),
  summary text not null check (char_length(summary) between 10 and 300),
  cover_image text check (cover_image is null or char_length(cover_image) <= 600),
  status text not null default 'published' check (status in ('published', 'draft')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists site_demos_kind_idx on public.site_demos (kind, status, sort_order, created_at desc);

drop trigger if exists site_demos_touch on public.site_demos;
create trigger site_demos_touch
  before update on public.site_demos
  for each row execute function public.site_touch_updated_at();

alter table public.site_demos enable row level security;

drop policy if exists "site_demos_public_read" on public.site_demos;
create policy "site_demos_public_read" on public.site_demos
  for select to anon, authenticated
  using (status = 'published');

drop policy if exists "site_demos_admin_all" on public.site_demos;
create policy "site_demos_admin_all" on public.site_demos
  for all to authenticated
  using (true)
  with check (true);

revoke all on public.site_demos from anon;
grant select on public.site_demos to anon;
grant select, insert, update, delete on public.site_demos to authenticated;

-- 10. Internship documents: Offer Letter + Completion Certificate --------
-- Every internship application gets a unique document number the moment it
-- is saved (BEFORE INSERT trigger, safe across concurrent inserts):
--   Offer reference : ICS/INT/<year>/001
--   Certificate ID  : ICS/CERT/<year>/001   (same serial as the offer)
-- Private dashboard -> Applications -> expand a row -> Generate Offer Letter /
-- Generate Completion Certificate prints the document in the Internship Kit
-- format and saves the document dates + project summary back on the row.
-- Safe to re-run.

alter table public.site_applications
  add column if not exists offer_ref text,
  add column if not exists cert_id text,
  add column if not exists start_date date,
  add column if not exists end_date date,
  add column if not exists offer_date date,
  add column if not exists cert_issue_date date,
  add column if not exists offer_learning text
    check (offer_learning is null or char_length(offer_learning) <= 3000),
  add column if not exists project_summary text
    check (project_summary is null or char_length(project_summary) <= 600);

create unique index if not exists site_applications_cert_id_key
  on public.site_applications (cert_id) where cert_id is not null;
create unique index if not exists site_applications_offer_ref_key
  on public.site_applications (offer_ref) where offer_ref is not null;

create table if not exists public.site_counters (
  name text primary key,
  value integer not null default 0
);

alter table public.site_counters enable row level security;
revoke all on public.site_counters from anon, authenticated;

-- Next serial for the current year (1 -> 001, 2 -> 002, ...).
create or replace function public.site_next_intern_serial()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_year text := to_char(now(), 'YYYY');
  v_n integer;
begin
  insert into public.site_counters (name, value)
  values ('intern-' || v_year, 1)
  on conflict (name) do update set value = public.site_counters.value + 1
  returning value into v_n;
  return v_n;
end $$;

revoke all on function public.site_next_intern_serial() from public;

create or replace function public.site_assign_intern_ids()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_year text := to_char(now(), 'YYYY');
  v_n integer;
begin
  -- Public (anon) form inserts never choose their own numbers or document data.
  if coalesce(current_setting('role', true), '') = 'anon' then
    new.offer_ref := null;
    new.cert_id := null;
    new.start_date := null;
    new.end_date := null;
    new.offer_date := null;
    new.cert_issue_date := null;
    new.offer_learning := null;
    new.project_summary := null;
  end if;

  if nullif(btrim(coalesce(new.cert_id, '')), '') is null then
    v_n := public.site_next_intern_serial();
    new.cert_id := 'ICS/CERT/' || v_year || '/' || lpad(v_n::text, 3, '0');
    new.offer_ref := 'ICS/INT/' || v_year || '/' || lpad(v_n::text, 3, '0');
  elsif nullif(btrim(coalesce(new.offer_ref, '')), '') is null then
    new.offer_ref := replace(new.cert_id, '/CERT/', '/INT/');
  end if;
  return new;
end $$;

drop trigger if exists site_applications_doc_ids on public.site_applications;
create trigger site_applications_doc_ids
  before insert on public.site_applications
  for each row execute function public.site_assign_intern_ids();

-- Backfill: give existing applications their numbers (oldest first).
do $$
declare
  r record;
  v_year text;
  v_n integer;
begin
  for r in
    select id, created_at, cert_id, offer_ref
      from public.site_applications
     where nullif(btrim(coalesce(cert_id, '')), '') is null
        or nullif(btrim(coalesce(offer_ref, '')), '') is null
     order by created_at asc, id asc
  loop
    if nullif(btrim(coalesce(r.cert_id, '')), '') is null
       and nullif(btrim(coalesce(r.offer_ref, '')), '') is null then
      v_year := to_char(r.created_at, 'YYYY');
      insert into public.site_counters (name, value)
      values ('intern-' || v_year, 1)
      on conflict (name) do update set value = public.site_counters.value + 1
      returning value into v_n;
      update public.site_applications
         set cert_id = 'ICS/CERT/' || v_year || '/' || lpad(v_n::text, 3, '0'),
             offer_ref = 'ICS/INT/' || v_year || '/' || lpad(v_n::text, 3, '0')
       where id = r.id;
    elsif nullif(btrim(coalesce(r.offer_ref, '')), '') is null then
      update public.site_applications
         set offer_ref = replace(r.cert_id, '/CERT/', '/INT/')
       where id = r.id;
    else
      update public.site_applications
         set cert_id = replace(r.offer_ref, '/INT/', '/CERT/')
       where id = r.id;
    end if;
  end loop;
end $$;

-- Signature + company stamp images for the generated documents (uploaded
-- from Admin -> Settings). Empty string = clean signature line, no image.
alter table public.site_settings
  add column if not exists signature_image text not null default '',
  add column if not exists stamp_image text not null default '';

-- 11. Project Clients -----------------------------------------------------
-- Clients added from Admin -> Project Clients (walk-in / offline / call
-- enquiries). Every client gets a client number and an agreement reference
-- the moment it is saved:  ICS/CL/<year>/001 and ICS/AGR/<year>/001.
-- Safe to re-run.

create table if not exists public.site_clients (
  id uuid primary key default gen_random_uuid(),
  client_no text not null unique,
  full_name text not null check (char_length(full_name) between 2 and 120),
  company text check (company is null or char_length(company) <= 160),
  email text not null check (char_length(email) between 5 and 190),
  phone text not null check (char_length(phone) between 10 and 20),
  city text check (city is null or char_length(city) <= 100),
  project_title text not null default '' check (char_length(project_title) <= 160),
  service text not null default '' check (char_length(service) <= 120),
  college text check (college is null or char_length(college) <= 160),
  branch text check (branch is null or char_length(branch) <= 120),
  group_members text check (group_members is null or char_length(group_members) <= 300),
  budget integer check (budget is null or budget >= 0),
  advance integer check (advance is null or advance >= 0),
  timeline text check (timeline is null or char_length(timeline) <= 200),
  source text not null default 'Walk-in'
    check (source in ('Walk-in', 'Website', 'Referral', 'Other')),
  status text not null default 'new'
    check (status in ('new', 'active', 'completed', 'cancelled')),
  notes text check (notes is null or char_length(notes) <= 3000),
  agreement_no text unique,
  agreement_date date,
  start_date date,
  end_date date,
  scope text check (scope is null or char_length(scope) <= 4000),
  terms text check (terms is null or char_length(terms) <= 4000),
  thank_date date,
  thank_message text check (thank_message is null or char_length(thank_message) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists site_clients_created_idx on public.site_clients (created_at desc);
create index if not exists site_clients_status_idx on public.site_clients (status);

drop trigger if exists site_clients_touch on public.site_clients;
create trigger site_clients_touch
  before update on public.site_clients
  for each row execute function public.site_touch_updated_at();

create or replace function public.site_next_client_serial()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_year text := to_char(now(), 'YYYY');
  v_n integer;
begin
  insert into public.site_counters (name, value)
  values ('client-' || v_year, 1)
  on conflict (name) do update set value = public.site_counters.value + 1
  returning value into v_n;
  return v_n;
end $$;

revoke all on function public.site_next_client_serial() from public;

create or replace function public.site_assign_client_ids()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_year text := to_char(now(), 'YYYY');
  v_n integer;
begin
  if nullif(btrim(coalesce(new.client_no, '')), '') is null then
    v_n := public.site_next_client_serial();
    new.client_no := 'ICS/CL/' || v_year || '/' || lpad(v_n::text, 3, '0');
    if nullif(btrim(coalesce(new.agreement_no, '')), '') is null then
      new.agreement_no := 'ICS/AGR/' || v_year || '/' || lpad(v_n::text, 3, '0');
    end if;
  elsif nullif(btrim(coalesce(new.agreement_no, '')), '') is null then
    new.agreement_no := replace(new.client_no, '/CL/', '/AGR/');
  end if;
  return new;
end $$;

drop trigger if exists site_clients_ids on public.site_clients;
create trigger site_clients_ids
  before insert on public.site_clients
  for each row execute function public.site_assign_client_ids();

alter table public.site_clients enable row level security;
revoke all on public.site_clients from anon;
grant select, insert, update, delete on public.site_clients to authenticated;

drop policy if exists "site_clients_admin_all" on public.site_clients;
create policy "site_clients_admin_all" on public.site_clients
  for all to authenticated
  using (true)
  with check (true);

-- 12. Project Clients: College, Branch & Group members ---------------------
-- Optional academic details for college project clients. They are editable
-- in the client form and printed on the Project Agreement when filled.
-- Safe to re-run.

alter table public.site_clients
  add column if not exists college text check (college is null or char_length(college) <= 160),
  add column if not exists branch text check (branch is null or char_length(branch) <= 120),
  add column if not exists group_members text check (group_members is null or char_length(group_members) <= 300);

-- 13. Internship applications: remove Preferred Start Month ----------------
-- Batches start every month and the exact date is confirmed directly, so the
-- start_month field was removed from the form, admin screens and the app.
-- Safe to re-run.

alter table public.site_applications drop column if exists start_month;

-- Ask PostgREST to pick up the new tables / columns immediately.
notify pgrst, 'reload schema';
