-- Forecast suggestions join the industry scout. Each day the scout also proposes stories that could become
-- present-day signals on the 2045 Horizon page (kind 'signal'). A person approves or dismisses each one on the
-- private review page. Approval only queues it: a signal is added to the site after its source has been read,
-- fetched and hashed, in the code (src/lib/frontier/forecasts.ts).
alter table public.scout_proposals drop constraint if exists scout_proposals_kind_check;
alter table public.scout_proposals add constraint scout_proposals_kind_check check (kind in ('name','feed','signal'));
alter table public.scout_dismissals drop constraint if exists scout_dismissals_kind_check;
alter table public.scout_dismissals add constraint scout_dismissals_kind_check check (kind in ('name','feed','signal'));

-- Approved forecast suggestions, waiting to be read and added. Removing the row returns it to the queue.
create table if not exists public.scout_approvals (
  kind text not null check (kind in ('signal')),
  key text not null,
  label text not null,
  url text not null,
  topic text not null,
  approved_at timestamptz not null default now(),
  primary key (kind,key)
)
