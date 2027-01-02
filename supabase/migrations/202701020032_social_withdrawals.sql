-- Withdrawals for the social review app. Additive: one new table, nothing else changes.
--
-- The social-media session withdraws a post, with a reason, when what it was made for is gone (for example, the booking
-- it stood for was deleted). A withdrawal names the version that was newest at the time. It takes the post out of the
-- open queue and ends any approval of that version. A post that was already posted can't be withdrawn. Rows are only
-- ever inserted, so the post, its versions and the reason stay on record. A newer version put in later starts the post
-- over in the queue.
-- (The migration runner splits on semicolons, so comments here avoid them.)

create table if not exists public.social_withdrawals (
  id uuid primary key default gen_random_uuid(),
  version_id uuid not null references public.social_versions (id),
  reason text not null check (char_length(reason) between 1 and 500),
  withdrawn_at timestamptz not null default now()
);

create index if not exists social_withdrawals_version_idx on public.social_withdrawals (version_id)
