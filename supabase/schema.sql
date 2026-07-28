-- ============================================================
-- SyncCanvas — Supabase Schema
-- Run this once in the Supabase SQL editor (Dashboard → SQL Editor)
-- ============================================================

-- 1. Profiles
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text not null,
  display_name text not null,
  color text not null default '#6965db',
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "profiles are readable by any authenticated user"
  on public.profiles for select using (auth.role() = 'authenticated');
create policy "users manage their own profile"
  on public.profiles for update using (auth.uid() = id);

create or replace function public.handle_new_user()
returns trigger as $$
declare
  palette text[] := array['#e64980','#f08c00','#2f9e44','#1971c2','#6965db','#e8590c'];
begin
  insert into public.profiles (id, email, display_name, color)
  values (new.id, new.email, split_part(new.email, '@', 1),
    palette[1 + (abs(hashtext(new.id::text)) % array_length(palette, 1))]);
  return new;
end;
$$ language plpgsql security definer;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. Boards (elements = whole whiteboard as a JSON array; the durable copy)
create table if not exists public.boards (
  id uuid default gen_random_uuid() primary key,
  owner_id uuid references public.profiles(id) on delete cascade not null,
  name text not null default 'Untitled board',
  elements jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.boards enable row level security;
create policy "authenticated users can read any board"
  on public.boards for select using (auth.role() = 'authenticated');
create policy "authenticated users can co-edit board contents"
  on public.boards for update using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');
create policy "users create boards as themselves"
  on public.boards for insert with check (auth.uid() = owner_id);
create policy "owners can delete their boards"
  on public.boards for delete using (auth.uid() = owner_id);
create index if not exists boards_owner_idx on public.boards(owner_id);

-- 3. Two-factor codes
create table if not exists public.two_factor_codes (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  code text not null,
  expires_at timestamptz not null,
  consumed boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.two_factor_codes enable row level security;
create policy "users manage their own otp rows"
  on public.two_factor_codes for all using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
create index if not exists two_factor_codes_user_idx on public.two_factor_codes(user_id);

-- 4. Realtime
alter publication supabase_realtime add table public.boards;
