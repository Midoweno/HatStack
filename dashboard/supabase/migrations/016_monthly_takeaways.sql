-- Run this in the Supabase SQL editor.
-- A written takeaway for each month, shown beside it on the Achievements
-- calendar and synced across devices.

create table if not exists monthly_takeaways (
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  month text not null, -- "2026-12"
  note text not null default '',
  updated_at timestamptz not null default now(),
  primary key (user_id, month)
);

alter table monthly_takeaways enable row level security;

create policy "monthly_takeaways: owner full access" on monthly_takeaways
  for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
