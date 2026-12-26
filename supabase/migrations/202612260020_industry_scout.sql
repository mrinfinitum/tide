-- The industry scout: daily proposals of names and feeds to add, with the stories that triggered each. Rows are
-- never updated: each day's proposals are kept, so the history shows when something first surfaced.
create table if not exists public.scout_proposals (
  id bigint generated always as identity primary key,
  run_date date not null,
  kind text not null check (kind in ('name','feed')),
  key text not null,
  label text not null,
  details jsonb not null,
  window_start timestamptz not null,
  window_end timestamptz not null,
  created_at timestamptz not null default now(),
  unique (run_date,kind,key)
);
create index if not exists scout_proposals_recent on public.scout_proposals (run_date desc,kind);

-- A dismissed proposal stays out of future runs. Removing the row brings it back.
create table if not exists public.scout_dismissals (
  kind text not null check (kind in ('name','feed')),
  key text not null,
  label text not null,
  reason text not null,
  dismissed_at timestamptz not null default now(),
  primary key (kind,key)
)
