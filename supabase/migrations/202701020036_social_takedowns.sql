-- The owner's choice to delete a live post, made on the Live posts page at social.frontierdrift.org/posted.
-- Additive: one new table, nothing else changes.
--
-- One row per choice. requested means the post still has to come down: the app could not delete it itself, so the
-- social-media session does it by hand. done means it is down, and social_posted.removed_at is set with it. The unique
-- index allows one open or finished row per post, so two presses make one. Rows are never deleted.

create table if not exists public.social_takedowns (
  id uuid primary key default gen_random_uuid(),
  posted_id uuid not null references public.social_posted (id),
  state text not null check (state in ('requested', 'done', 'canceled')),
  detail text check (detail is null or char_length(detail) <= 1000),
  requested_by uuid not null,
  requested_at timestamptz not null default now(),
  finished_at timestamptz,
  check ((state = 'requested') = (finished_at is null))
);

create unique index if not exists social_takedowns_one_idx on public.social_takedowns (posted_id) where state in ('requested', 'done')
