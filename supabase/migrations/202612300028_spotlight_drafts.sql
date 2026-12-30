-- Drafted "In focus" stories from the daily job, waiting for an editor. Additive: one new table.
--
-- draft is the checked draft as the editor saw it, kept unchanged after the decision, so what was drafted, checked
-- and approved stays on the record. A story the checks turned away is stored too, as status dropped with its reason,
-- so the editor can see what was considered and the job does not research it again the next day.
-- usage records the model calls behind each draft: tokens, web searches and page fetches.
create table if not exists public.spotlight_drafts (
  id uuid primary key default gen_random_uuid(),
  run_date date not null,
  story_key text not null check (char_length(story_key) between 1 and 200),
  slug text unique check (slug is null or char_length(slug) between 1 and 80),
  title text not null check (char_length(title) between 1 and 300),
  draft jsonb,
  status text not null check (status in ('pending', 'approved', 'rejected', 'dropped')),
  reason text check (reason is null or char_length(reason) <= 400),
  model text not null check (char_length(model) between 1 and 80),
  usage jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  check (status = 'dropped' or (slug is not null and draft is not null))
);

create index if not exists spotlight_drafts_status_idx on public.spotlight_drafts (status, created_at desc);

create index if not exists spotlight_drafts_story_idx on public.spotlight_drafts (story_key, run_date desc)
