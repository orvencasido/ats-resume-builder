-- Run once in the Supabase SQL editor for new and existing projects.
create table if not exists public.cover_letters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  content jsonb not null,
  updated_at timestamptz not null default now()
);

create index if not exists cover_letters_user_updated_idx
  on public.cover_letters(user_id, updated_at desc);

alter table public.cover_letters enable row level security;
grant select, insert, update, delete on public.cover_letters to authenticated;
drop policy if exists "manage_own_letters" on public.cover_letters;
create policy "manage_own_letters" on public.cover_letters
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

notify pgrst, 'reload schema';
