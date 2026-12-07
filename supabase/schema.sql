-- Beauty Bar — booking requests, staff allowlist and the portfolio, with permissions.
--
-- How to use this:
--   1. Supabase dashboard → SQL Editor → New query.
--   2. Paste this whole file and press Run.
--   3. Sign in at /admin/ with the staff account (admin@beautybar.com).
--
-- Safe to re-run: every statement is idempotent, and running it again upgrades
-- a project that already has the earlier version of these tables.
--
-- Who is staff: only the user ids listed in public.staff. Right now that is
-- the single account dba814f3-f465-47b3-8d57-fce5bfbe49c7 (admin@beautybar.com).
-- Adding another id there gives that person admin access; removing it takes it
-- away immediately.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- 1. Booking requests
-- ---------------------------------------------------------------------------
create table if not exists public.bookings (
  id             uuid primary key default gen_random_uuid(),
  created_at     timestamptz not null default now(),
  service        text not null check (char_length(service) between 1 and 80),
  preferred_date date not null,
  preferred_time text not null check (char_length(preferred_time) between 1 and 20),
  customer_name  text not null check (char_length(customer_name) between 1 and 120),
  phone          text not null check (char_length(phone) between 7 and 40),
  status         text not null default 'new'
                 check (status in ('new', 'confirmed', 'completed', 'cancelled'))
);

create index if not exists bookings_created_at_idx
  on public.bookings (created_at desc);

-- ---------------------------------------------------------------------------
-- 2. Staff allowlist — the only accounts that may use /admin/
-- ---------------------------------------------------------------------------
create table if not exists public.staff (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  email      text,
  added_at   timestamptz not null default now()
);

alter table public.staff enable row level security;
-- No policies on purpose: nothing can read this table through the API, not even
-- staff. Only the function below (which runs with definer rights) can.

insert into public.staff (user_id, email)
values ('dba814f3-f465-47b3-8d57-fce5bfbe49c7', 'admin@beautybar.com')
on conflict (user_id) do update set email = excluded.email;

-- True only for the signed-in user ids on the allowlist above.
create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.staff s where s.user_id = auth.uid());
$$;

revoke all on function public.is_staff() from public;
grant execute on function public.is_staff() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Portfolio — projects, photos and photo storage
-- ---------------------------------------------------------------------------
create table if not exists public.projects (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  title       text not null check (char_length(title) between 1 and 120),
  description text check (description is null or char_length(description) <= 1200),
  published   boolean not null default false,
  sort_order  integer not null default 0
);

create index if not exists projects_published_idx
  on public.projects (published, sort_order, created_at);

create table if not exists public.project_images (
  id           uuid primary key default gen_random_uuid(),
  project_id   uuid not null references public.projects (id) on delete cascade,
  storage_path text not null check (char_length(storage_path) between 1 and 400),
  caption      text check (caption is null or char_length(caption) <= 400),
  role         text not null default 'gallery'
               check (role in ('gallery', 'before', 'after')),
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now()
);

create index if not exists project_images_project_idx
  on public.project_images (project_id, sort_order, created_at);

-- Public website photos live in a public bucket. Staff are the only accounts
-- that can upload, replace or remove files in it.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('work-photos', 'work-photos', true, 10485760,
        array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'])
on conflict (id) do update
  set public = true,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists projects_touch_updated_at on public.projects;
create trigger projects_touch_updated_at
  before update on public.projects
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- 4. Permissions
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;

-- The public website may only add a request, in the "new" state. It cannot
-- read, change or delete anything.
grant insert on public.bookings to anon;
-- Signed-in users reach the tables; Row Level Security then limits them to staff.
grant select, update, delete on public.bookings to authenticated;

grant select on public.projects, public.project_images to anon, authenticated;
grant insert, update, delete on public.projects, public.project_images to authenticated;

alter table public.bookings enable row level security;
alter table public.projects enable row level security;
alter table public.project_images enable row level security;

-- ---------------------------------------------------------------------------
-- 5. Policies — bookings
-- ---------------------------------------------------------------------------
drop policy if exists "website can create requests" on public.bookings;
create policy "website can create requests"
  on public.bookings
  for insert
  to anon, authenticated
  with check (status = 'new');

drop policy if exists "staff can read requests" on public.bookings;
create policy "staff can read requests"
  on public.bookings
  for select
  to authenticated
  using (public.is_staff());

drop policy if exists "staff can update requests" on public.bookings;
create policy "staff can update requests"
  on public.bookings
  for update
  to authenticated
  using (public.is_staff())
  with check (public.is_staff());

drop policy if exists "staff can delete requests" on public.bookings;
create policy "staff can delete requests"
  on public.bookings
  for delete
  to authenticated
  using (public.is_staff());

-- ---------------------------------------------------------------------------
-- 6. Policies — portfolio
-- ---------------------------------------------------------------------------
drop policy if exists "published projects are public" on public.projects;
create policy "published projects are public"
  on public.projects
  for select
  to anon, authenticated
  using (published or public.is_staff());

drop policy if exists "staff can add projects" on public.projects;
create policy "staff can add projects"
  on public.projects
  for insert
  to authenticated
  with check (public.is_staff());

drop policy if exists "staff can edit projects" on public.projects;
create policy "staff can edit projects"
  on public.projects
  for update
  to authenticated
  using (public.is_staff())
  with check (public.is_staff());

drop policy if exists "staff can delete projects" on public.projects;
create policy "staff can delete projects"
  on public.projects
  for delete
  to authenticated
  using (public.is_staff());

-- Photos are readable when their project is readable. The subquery runs under
-- the visitor's own permissions, so the project policy above decides it.
drop policy if exists "photos of visible projects are public" on public.project_images;
create policy "photos of visible projects are public"
  on public.project_images
  for select
  to anon, authenticated
  using (exists (select 1 from public.projects p where p.id = project_images.project_id));

drop policy if exists "staff can add photos" on public.project_images;
create policy "staff can add photos"
  on public.project_images
  for insert
  to authenticated
  with check (public.is_staff());

drop policy if exists "staff can edit photos" on public.project_images;
create policy "staff can edit photos"
  on public.project_images
  for update
  to authenticated
  using (public.is_staff())
  with check (public.is_staff());

drop policy if exists "staff can delete photos" on public.project_images;
create policy "staff can delete photos"
  on public.project_images
  for delete
  to authenticated
  using (public.is_staff());

-- ---------------------------------------------------------------------------
-- 7. Policies — photo storage
-- ---------------------------------------------------------------------------
drop policy if exists "work photos are public" on storage.objects;
create policy "work photos are public"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'work-photos');

drop policy if exists "staff can upload work photos" on storage.objects;
create policy "staff can upload work photos"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'work-photos' and public.is_staff());

drop policy if exists "staff can replace work photos" on storage.objects;
create policy "staff can replace work photos"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'work-photos' and public.is_staff())
  with check (bucket_id = 'work-photos' and public.is_staff());

drop policy if exists "staff can remove work photos" on storage.objects;
create policy "staff can remove work photos"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'work-photos' and public.is_staff());

-- ---------------------------------------------------------------------------
-- After running this file:
--
-- 1. Authentication → Sign In / Providers → Email → turn off "Allow new users
--    to sign up". The staff allowlist above already blocks non-staff accounts
--    from reading or changing anything, and this stops strangers creating
--    accounts at all.
--
-- 2. To give or remove admin access later, edit public.staff:
--      insert into public.staff (user_id, email) values ('<auth user id>', '<email>');
--      delete from public.staff where user_id = '<auth user id>';
--
-- 3. Projects and their photos are managed at /admin/ → Portfolio. The website
--    shows every project that is published, newest order first, with no code
--    changes needed.
-- ---------------------------------------------------------------------------
