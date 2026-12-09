-- ============================================================================
-- Beauty Bar by Haley Russell — Complete Supabase Database & Storage Setup
-- ============================================================================
-- Includes:
--   1. public.bookings        (online appointment requests: service, hair_color, email, notes, US phone, status)
--   2. public.staff           (authorized admin allowlist)
--   3. public.projects        (portfolio works: title, category, caption/description, publish toggle, order)
--   4. public.project_images  (1 to 10 slides per work, caption, gallery/before/after role, slide order)
--   5. storage.buckets        ('work-photos' public bucket, 10 MB per image, image MIME types)
--   6. Starter portfolio works (2 real multi-slide Balayage works seeded only when projects is empty)
--   7. Row Level Security     (public read for published works, public insert for bookings, staff-only admin)
--
-- How to run:
--   1. Open Supabase Dashboard -> SQL Editor -> New query.
--   2. Paste this entire file and click Run.
--   3. Create your admin user in Authentication -> Users -> Add user
--      (then turn off public sign-ups under Authentication -> Providers -> Email).
--   4. Add that user's email/id to public.staff (see step 10 at the bottom) and sign in at /admin/.
--
-- Safe to re-run: every statement is idempotent.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- 1. Booking requests (with dedicated hair_color, email & notes columns)
-- ---------------------------------------------------------------------------
create table if not exists public.bookings (
  id             uuid primary key default gen_random_uuid(),
  created_at     timestamptz not null default now(),
  service        text not null check (char_length(service) between 1 and 120),
  hair_color     text check (hair_color is null or char_length(hair_color) <= 120),
  preferred_date date not null,
  preferred_time text not null check (char_length(preferred_time) between 1 and 20),
  customer_name  text not null check (char_length(customer_name) between 1 and 120),
  phone          text not null check (char_length(phone) between 7 and 40),
  email          text check (email is null or char_length(email) <= 160),
  notes          text check (notes is null or char_length(notes) <= 600),
  status         text not null default 'new'
                 check (status in ('new', 'confirmed', 'completed', 'cancelled'))
);

-- Upgrade safely if an earlier table already exists
alter table public.bookings
  add column if not exists hair_color text;

alter table public.bookings
  add column if not exists email text;

alter table public.bookings
  add column if not exists notes text;

create index if not exists bookings_created_at_idx
  on public.bookings (created_at desc);

create index if not exists bookings_status_idx
  on public.bookings (status, preferred_date asc);

-- ---------------------------------------------------------------------------
-- 2. Staff allowlist — only accounts in this table can access /admin/
-- ---------------------------------------------------------------------------
create table if not exists public.staff (
  user_id  uuid primary key references auth.users (id) on delete cascade,
  email    text,
  added_at timestamptz not null default now()
);

alter table public.staff enable row level security;
-- Intentionally no direct API policies: only public.is_staff() reads this table.

-- Safely seed existing staff user if present in auth.users (won't error on a fresh project)
insert into public.staff (user_id, email)
select id, email
from auth.users
where id = 'dba814f3-f465-47b3-8d57-fce5bfbe49c7'
   or lower(email) = 'admin@beautybar.com'
on conflict (user_id) do update set email = excluded.email;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.staff s where s.user_id = auth.uid()
  );
$$;

revoke all on function public.is_staff() from public;
grant execute on function public.is_staff() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Portfolio works (projects) & slides (1 to 10 images per work)
-- ---------------------------------------------------------------------------
create table if not exists public.projects (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  title       text not null check (char_length(title) between 1 and 120),
  category    text check (category is null or char_length(category) <= 80),
  description text check (description is null or char_length(description) <= 1200),
  published   boolean not null default false,
  sort_order  integer not null default 0
);

-- Upgrade safely if upgrading from an older schema without category
alter table public.projects
  add column if not exists category text;

create index if not exists projects_published_idx
  on public.projects (published, sort_order asc, created_at desc);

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
  on public.project_images (project_id, sort_order asc, created_at asc);

-- Keep updated_at current when editing a project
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

-- Enforce maximum 10 slides per work (supports 1, 2, 5, up to 10 photos seamlessly)
create or replace function public.enforce_max_project_images()
returns trigger
language plpgsql
as $$
declare
  img_count integer;
begin
  select count(*) into img_count
  from public.project_images
  where project_id = new.project_id;

  if img_count >= 10 then
    raise exception 'Each work can have a maximum of 10 photos.'
      using errcode = '23514';
  end if;
  return new;
end;
$$;

drop trigger if exists project_images_max_10 on public.project_images;
create trigger project_images_max_10
  before insert on public.project_images
  for each row execute function public.enforce_max_project_images();

-- ---------------------------------------------------------------------------
-- 4. Storage bucket for work photos (public read, staff-only upload/delete)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'work-photos',
  'work-photos',
  true,
  10485760, -- 10 MB per photo
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']
)
on conflict (id) do update
  set public = true,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- ---------------------------------------------------------------------------
-- 5. Schema & table grants + Row Level Security
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;

grant insert on public.bookings to anon;
grant select, insert, update, delete on public.bookings to authenticated;

grant select on public.projects, public.project_images to anon, authenticated;
grant insert, update, delete on public.projects, public.project_images to authenticated;

alter table public.bookings enable row level security;
alter table public.projects enable row level security;
alter table public.project_images enable row level security;

-- ---------------------------------------------------------------------------
-- 6. RLS Policies — bookings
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
-- 7. RLS Policies — portfolio projects & slides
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

drop policy if exists "photos of visible projects are public" on public.project_images;
create policy "photos of visible projects are public"
  on public.project_images
  for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.projects p
      where p.id = project_images.project_id
        and (p.published or public.is_staff())
    )
  );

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
-- 8. RLS Policies — 'work-photos' Storage bucket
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
-- 9. Seed starter portfolio works once if public.projects is empty
--    (Editable & deletable right inside /admin/ -> Portfolio Works)
-- ---------------------------------------------------------------------------
do $$
declare
  p1 uuid := '11111111-1111-4111-8111-111111111101';
  p2 uuid := '11111111-1111-4111-8111-111111111102';
begin
  if not exists (select 1 from public.projects) then
    insert into public.projects (id, title, category, description, published, sort_order)
    values
      (
        p1,
        'Lived-In Dimensional Balayage',
        'Partial Balayage',
        'Soft, hand-painted ribbons melted seamlessly from a natural brunette base into creamy blonde ends inside Suite #400.',
        true,
        0
      ),
      (
        p2,
        'Cool Ash Babylights & Shadow Root',
        'Full Babylight',
        'Ultra-fine neutral ash babylights with soft depth at the root for effortless movement and cool shine.',
        true,
        1
      );

    insert into public.project_images (project_id, storage_path, caption, role, sort_order)
    values
      (p1, '/assets/aistudio/IMG_0264_277c6878.jpeg', 'Finished dimensional balayage & glossy waves in Beauty Bar Suite #400', 'gallery', 0),
      (p1, '/assets/aistudio/IMG_0270_94bd876f.jpeg', 'Seamless brunette-to-blonde blend from the back', 'gallery', 1),
      (p1, '/assets/aistudio/IMG_0269_fe3ac2d3.jpeg', 'Sunlit face-framing ribbons and soft ends', 'gallery', 2),
      (p1, '/assets/aistudio/IMG_0268_780f56ef.jpeg', 'Rich tonal contrast sculpted in soft waves', 'gallery', 3),
      (p2, '/assets/aistudio/IMG_0267_6bd66347.jpeg', 'Cool dimensional ash waves finished in-studio', 'gallery', 0),
      (p2, '/assets/aistudio/IMG_0266_fd20372a.jpeg', 'Seamless shadow root melting into neutral blonde movement', 'gallery', 1);
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 10. Granting admin access to the owner's email (run after creating the user)
-- ---------------------------------------------------------------------------
-- insert into public.staff (user_id, email)
-- select id, email from auth.users where lower(email) = lower('owner@example.com')
-- on conflict (user_id) do update set email = excluded.email;
