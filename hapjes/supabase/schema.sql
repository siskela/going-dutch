-- Eerste Hapjes: database schema for Supabase.
-- Paste this whole file into Supabase → SQL Editor → New query → Run. Running it twice is safe.
--
-- Model: one "household" (your family) holds the baby's details, the food library,
-- the feeding logs and the reflux episodes. Both parents' accounts are members of it.
-- Row Level Security makes sure an account can only ever see its own household's rows.

create extension if not exists pgcrypto;

-- ── Tables ────────────────────────────────────────────────────────────────

create table if not exists public.households (
  id          uuid primary key default gen_random_uuid(),
  baby_name   text not null,
  birth_date  date not null,
  start_date  date,
  invite_code text not null unique default upper(encode(gen_random_bytes(5), 'hex')),
  settings    jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);

create table if not exists public.members (
  household_id uuid not null references public.households(id) on delete cascade,
  user_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  display_name text not null,
  created_at   timestamptz not null default now(),
  primary key (household_id, user_id)
);

create table if not exists public.foods (
  id              uuid primary key default gen_random_uuid(),
  household_id    uuid not null references public.households(id) on delete cascade,
  name            text not null,
  emoji           text,
  category        text not null,
  sort_order      integer not null default 0,
  min_months      integer not null default 4,
  weekly          boolean not null default false,  -- keep giving weekly (peanut, egg)
  tip             text,
  status_override text check (status_override in ('new','trying','accepted','reacted')),
  override_at     timestamptz,
  archived        boolean not null default false,
  created_at      timestamptz not null default now()
);

create table if not exists public.logs (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  food_id      uuid not null references public.foods(id) on delete cascade,
  fed_at       timestamptz not null default now(),
  spoons       numeric,
  fed_by       text,
  reactions    text[] not null default '{}',
  cause        text not null default 'unsure' check (cause in ('food','reflux','unsure')),
  notes        text,
  photo_path   text,
  created_by   uuid default auth.uid(),
  created_at   timestamptz not null default now()
);

create table if not exists public.reflux (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  at           timestamptz not null default now(),
  severity     text check (severity in ('mild','moderate','severe')),
  symptoms     text[] not null default '{}',
  notes        text,
  created_by   uuid default auth.uid(),
  created_at   timestamptz not null default now()
);

-- Added later: Dutch food name. Re-running this file adds it to existing projects.
alter table public.foods add column if not exists name_nl text;

create index if not exists foods_household_idx  on public.foods  (household_id);
create index if not exists logs_household_idx   on public.logs   (household_id, fed_at desc);
create index if not exists reflux_household_idx on public.reflux (household_id, at desc);
create index if not exists members_user_idx     on public.members (user_id);

-- ── Access rules ──────────────────────────────────────────────────────────

create or replace function public.is_member(h uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.members where household_id = h and user_id = auth.uid());
$$;

alter table public.households enable row level security;
alter table public.members    enable row level security;
alter table public.foods      enable row level security;
alter table public.logs       enable row level security;
alter table public.reflux     enable row level security;

drop policy if exists "members read household"   on public.households;
drop policy if exists "members update household" on public.households;
create policy "members read household"   on public.households for select using (public.is_member(id));
create policy "members update household" on public.households for update using (public.is_member(id)) with check (public.is_member(id));

drop policy if exists "members read members" on public.members;
drop policy if exists "edit own member row"  on public.members;
create policy "members read members" on public.members for select using (public.is_member(household_id));
create policy "edit own member row"  on public.members for update using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "household foods"  on public.foods;
drop policy if exists "household logs"   on public.logs;
drop policy if exists "household reflux" on public.reflux;
create policy "household foods"  on public.foods  for all using (public.is_member(household_id)) with check (public.is_member(household_id));
create policy "household logs"   on public.logs   for all using (public.is_member(household_id)) with check (public.is_member(household_id));
create policy "household reflux" on public.reflux for all using (public.is_member(household_id)) with check (public.is_member(household_id));

-- Creating and joining a household go through these two functions,
-- so nobody can insert themselves into someone else's household directly.

create or replace function public.create_household(p_baby_name text, p_birth_date date, p_start_date date, p_display_name text)
returns public.households language plpgsql security definer set search_path = public as $$
declare h public.households;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  insert into public.households (baby_name, birth_date, start_date)
    values (p_baby_name, p_birth_date, p_start_date) returning * into h;
  insert into public.members (household_id, user_id, display_name) values (h.id, auth.uid(), p_display_name);
  return h;
end $$;

create or replace function public.join_household(p_code text, p_display_name text)
returns uuid language plpgsql security definer set search_path = public as $$
declare h uuid; n int;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  select id into h from public.households where invite_code = upper(trim(p_code));
  if h is null then raise exception 'Invite code not found'; end if;
  select count(*) into n from public.members where household_id = h;
  if n >= 4 and not public.is_member(h) then raise exception 'This household is full'; end if;
  insert into public.members (household_id, user_id, display_name) values (h, auth.uid(), p_display_name)
    on conflict (household_id, user_id) do update set display_name = excluded.display_name;
  return h;
end $$;

revoke all on function public.create_household(text, date, date, text) from public, anon;
revoke all on function public.join_household(text, text) from public, anon;
grant execute on function public.create_household(text, date, date, text) to authenticated;
grant execute on function public.join_household(text, text) to authenticated;

-- ── Real-time sync ────────────────────────────────────────────────────────

do $$
declare t text;
begin
  foreach t in array array['households','members','foods','logs','reflux'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- ── Photo storage (private bucket, one folder per household) ─────────────

insert into storage.buckets (id, name, public) values ('photos', 'photos', false)
  on conflict (id) do nothing;

drop policy if exists "household photos read"   on storage.objects;
drop policy if exists "household photos write"  on storage.objects;
drop policy if exists "household photos delete" on storage.objects;
create policy "household photos read" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] in (select household_id::text from public.members where user_id = auth.uid()));
create policy "household photos write" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] in (select household_id::text from public.members where user_id = auth.uid()));
create policy "household photos delete" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] in (select household_id::text from public.members where user_id = auth.uid()));
