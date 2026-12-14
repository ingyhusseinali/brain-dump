-- Repeating reminders, daily habits and medications.
-- A routine shows up on its chosen weekdays; ticking it records a check for that
-- day only, so it comes back fresh the next time it is due.
create table public.routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null check (length(title) between 1 and 200),
  kind text not null default 'habit' check (kind in ('habit', 'reminder', 'medication')),
  area text not null default 'personal' check (area in ('career', 'education', 'money', 'health', 'home_family', 'friends', 'personal', 'spiritual', 'religion')),
  days smallint[] not null default '{0,1,2,3,4,5,6}', -- 0 = Sunday … 6 = Saturday
  at_minute smallint check (at_minute between 0 and 1439), -- local time of day, null = any time
  dose text, -- medications only, e.g. "1 tablet"
  active boolean not null default true,
  last_nudged_on date, -- the reminder for this day was already sent
  created_at timestamptz not null default now()
);

create table public.routine_checks (
  routine_id uuid not null references public.routines on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  on_date date not null,
  checked_at timestamptz not null default now(),
  primary key (routine_id, on_date)
);
create index routine_checks_user_date on public.routine_checks (user_id, on_date desc);

alter table public.routines enable row level security;
alter table public.routine_checks enable row level security;
create policy "own routines" on public.routines
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own routine checks" on public.routine_checks
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

alter publication supabase_realtime add table public.routines;
alter publication supabase_realtime add table public.routine_checks;
