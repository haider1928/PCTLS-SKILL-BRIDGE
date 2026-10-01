-- PCTLS SkillBridge — additive migration against your ACTUAL live schema.
-- Confirmed against your database's real columns, enums, FKs and policies.
-- Nothing is renamed or dropped. Safe to run once. Re-running is safe too
-- (every statement guards itself with IF NOT EXISTS / OR REPLACE / DROP...IF EXISTS).

-- ========== 1. Moderation columns that were missing on services / skill_swaps ==========
-- portfolio_items already has `status moderation_status`; services and skill_swaps did not,
-- which is why nothing could ever show up in an admin queue for them. Default to 'approved'
-- so nothing you already have live disappears the moment this runs.
alter table public.services add column if not exists status moderation_status not null default 'approved';
alter table public.services add column if not exists is_official boolean not null default false;
alter table public.skill_swaps add column if not exists status moderation_status not null default 'approved';

-- Lets a general "opportunity" inquiry (no specific service/swap) point at the opportunity
-- it was sent from, so an admin approving it can tell what it's about.
alter table public.opportunity_requests add column if not exists opportunity_id uuid references public.opportunities(id) on delete set null;

-- ========== 2. Close a privilege-escalation gap ==========
-- Today "Users update own profile" has no column restriction: a signed-in student calling
-- `update profiles set role='admin'` on their own row would succeed. Same for `is_verified`/
-- `is_featured`, and for `status`/`is_official` on their own listings once those columns exist.
-- These triggers close that at the database level, independent of what the frontend sends.
create or replace function public.protect_profile_fields()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    new.role := old.role;
    new.is_verified := old.is_verified;
    new.is_featured := old.is_featured;
  end if;
  return new;
end $$;
drop trigger if exists protect_profile_fields on public.profiles;
create trigger protect_profile_fields before update on public.profiles
  for each row execute procedure public.protect_profile_fields();

create or replace function public.protect_listing_moderation()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if not public.is_admin() then
      new.status := 'pending';
      if tg_table_name = 'services' then new.is_official := false; end if;
    end if;
  elsif tg_op = 'UPDATE' then
    if not public.is_admin() then
      new.status := old.status;
      if tg_table_name = 'services' then new.is_official := old.is_official; end if;
    end if;
  end if;
  return new;
end $$;

drop trigger if exists protect_services_moderation on public.services;
create trigger protect_services_moderation before insert or update on public.services
  for each row execute procedure public.protect_listing_moderation();

drop trigger if exists protect_skill_swaps_moderation on public.skill_swaps;
create trigger protect_skill_swaps_moderation before insert or update on public.skill_swaps
  for each row execute procedure public.protect_listing_moderation();

drop trigger if exists protect_portfolio_moderation on public.portfolio_items;
create trigger protect_portfolio_moderation before insert or update on public.portfolio_items
  for each row execute procedure public.protect_listing_moderation();

-- ========== 3. Public SELECT policies now check the new status column too ==========
drop policy if exists "Public read active services" on public.services;
create policy "Public read active services" on public.services for select
using (((is_active = true and status = 'approved') or auth.uid() = student_id or is_admin()));

drop policy if exists "Public read active skill swaps" on public.skill_swaps;
create policy "Public read active skill swaps" on public.skill_swaps for select
using (((is_active = true and status = 'approved') or auth.uid() = student_id or is_admin()));

-- ========== 4. Auto-create a profile row on signup, if one doesn't already exist ==========
-- (Prevents a student who just registered from hitting missing-profile errors everywhere.)
create or replace function public.handle_new_skillbridge_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, campus)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(new.email, '@', 1)),
    nullif(new.raw_user_meta_data ->> 'campus', '')
  )
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute procedure public.handle_new_skillbridge_user();

-- ========== 5. Make yourself admin (run separately, AFTER the block above succeeds) ==========
-- update profiles set role = 'admin' where id = (select id from auth.users where email = 'haider_lakhvera@gmail.com');
