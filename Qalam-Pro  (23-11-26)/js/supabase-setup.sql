-- Qalam Pro – cloud database setup. Paste ALL of this into Supabase → SQL Editor → New query → Run.
create table if not exists public.documents (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title      text not null check (char_length(title) between 1 and 120),
  html       text not null default '' check (char_length(html) <= 4000000),
  page       jsonb not null default '{}'::jsonb,
  version    integer not null default 1,        -- goes up by 1 on every save; used to detect conflicts
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists documents_user_updated on public.documents (user_id, updated_at desc);

-- Row Level Security: every user can only see and change their OWN documents.
alter table public.documents enable row level security;
drop policy if exists "documents_select_own" on public.documents;
drop policy if exists "documents_insert_own" on public.documents;
drop policy if exists "documents_update_own" on public.documents;
drop policy if exists "documents_delete_own" on public.documents;
create policy "documents_select_own" on public.documents for select to authenticated using (auth.uid() = user_id);
create policy "documents_insert_own" on public.documents for insert to authenticated with check (auth.uid() = user_id);
create policy "documents_update_own" on public.documents for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "documents_delete_own" on public.documents for delete to authenticated using (auth.uid() = user_id);
