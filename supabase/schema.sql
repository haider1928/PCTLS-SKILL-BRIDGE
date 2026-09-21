-- PCTLS SkillBridge schema. Run in the Supabase SQL editor before enabling live data.
create extension if not exists "uuid-ossp";

create table if not exists campuses (id uuid primary key default uuid_generate_v4(), name text unique not null, city text, active boolean default true);
create table if not exists categories (id uuid primary key default uuid_generate_v4(), name text unique not null, kind text default 'skill');
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade, full_name text not null, campus text, avatar_url text,
  headline text, bio text, skills text[] default '{}', verified boolean default false, featured boolean default false,
  availability text default 'Available', level text default 'Beginner', status text default 'pending', created_at timestamptz default now()
);
alter table profiles add column if not exists status text default 'pending';

-- Creates the student profile on sign-up using auth metadata supplied by /register.
create or replace function public.handle_new_skillbridge_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, campus, status)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    nullif(new.raw_user_meta_data ->> 'campus', ''),
    'pending'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_skillbridge_user();
create table if not exists portfolio_items (
  id uuid primary key default uuid_generate_v4(), profile_id uuid references profiles(id) on delete cascade not null,
  title text not null, description text, role text, tools text[] default '{}', live_url text, github_url text, media_url text,
  team_tags text[] default '{}', status text default 'pending', created_at timestamptz default now()
);
alter table portfolio_items add column if not exists status text default 'pending';
create table if not exists services (
  id uuid primary key default uuid_generate_v4(), profile_id uuid references profiles(id) on delete cascade not null,
  title text not null, category text, description text, price numeric, price_label text, delivery_days integer, media_url text,
  status text default 'pending', created_at timestamptz default now()
);
alter table services add column if not exists status text default 'pending';
create table if not exists skill_swaps (
  id uuid primary key default uuid_generate_v4(), profile_id uuid references profiles(id) on delete cascade not null,
  offered_skill text not null, wanted_skill text not null, description text, status text default 'active', created_at timestamptz default now()
);
alter table skill_swaps add column if not exists status text default 'active';
create table if not exists opportunities (
  id uuid primary key default uuid_generate_v4(), title text not null, organization text, type text, deadline date,
  compensation text, eligibility text, description text, application_url text, status text default 'published', created_at timestamptz default now()
);
alter table opportunities add column if not exists status text default 'published';
create table if not exists opportunity_requests (
  id uuid primary key default uuid_generate_v4(), sender_name text not null, organization text, email text not null, phone text,
  request_type text not null, budget text, message text not null, context text, status text default 'pending', created_at timestamptz default now()
);

alter table profiles enable row level security; alter table portfolio_items enable row level security; alter table services enable row level security;
alter table skill_swaps enable row level security; alter table opportunities enable row level security; alter table opportunity_requests enable row level security;
create policy "public approved profiles" on profiles for select using (status = 'approved');
create policy "public approved portfolio" on portfolio_items for select using (status = 'approved');
create policy "public approved services" on services for select using (status = 'approved');
create policy "public active swaps" on skill_swaps for select using (status = 'active');
create policy "public published opportunities" on opportunities for select using (status = 'published');
create policy "anyone may submit request" on opportunity_requests for insert with check (true);
create policy "students update self profile" on profiles for update using (auth.uid() = id);
create policy "students create self profile" on profiles for insert with check (auth.uid() = id);

insert into storage.buckets (id, name, public) values ('avatars','avatars',true),('portfolio_media','portfolio_media',true),('service_media','service_media',true) on conflict (id) do nothing;
