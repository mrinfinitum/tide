-- Weekly newsletter issues and who each was sent to. Additive: two new tables.
--
-- content is the issue as JSON text, kept as text so content_hash (SHA-256 of subject, intro and content) can be
-- checked again right before sending. Only an issue whose hash equals approved_hash is ever sent.
create table if not exists public.newsletter_issues (
  id uuid primary key,
  week_end date not null unique,
  status text not null default 'draft' check (status in ('draft', 'approved', 'sent')),
  subject text not null check (char_length(subject) between 1 and 150),
  intro text not null default '' check (char_length(intro) <= 4000),
  content text not null check (char_length(content) between 2 and 200000),
  content_hash text not null check (char_length(content_hash) = 64),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  approved_at timestamptz,
  approved_by uuid,
  approved_hash text check (approved_hash is null or char_length(approved_hash) = 64),
  sent_at timestamptz,
  check (status = 'draft' or (approved_at is not null and approved_by is not null and approved_hash = content_hash))
);

-- One row per issue and subscriber, written before the email leaves, so nobody is ever sent an issue twice.
-- It names the subscriber by id only. 'sending' left behind by an interrupted run, and 'unknown' (no clear answer
-- from the email provider), are never retried.
create table if not exists public.newsletter_deliveries (
  issue_id uuid not null references public.newsletter_issues (id),
  subscriber_id uuid not null references public.newsletter_subscribers (id) on delete cascade,
  status text not null check (status in ('sending', 'sent', 'failed', 'unknown')),
  attempted_at timestamptz not null default now(),
  error text check (error is null or char_length(error) <= 200),
  primary key (issue_id, subscriber_id)
);

create index if not exists newsletter_deliveries_attempted_idx on public.newsletter_deliveries (attempted_at)
