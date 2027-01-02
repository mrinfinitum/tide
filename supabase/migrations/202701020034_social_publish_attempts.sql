-- Publishing from the review app (social.frontierdrift.org): one row per time the owner schedules an accepted post, or
-- presses Post now, to go out through Meta's API. Additive: one new table, nothing else changes.
--
-- The row exists before Meta is contacted, and the unique index allows one live row (scheduled, running or published)
-- per post and platform. Two presses, two timer runs or a crashed request can therefore never post the same thing
-- twice. Only a try that certainly posted nothing is marked failed, which frees the post. Rows are never deleted.

create table if not exists public.social_publish_attempts (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.social_posts (id),
  version_id uuid not null references public.social_versions (id),
  content_hash text not null check (content_hash ~ '^[0-9a-f]{64}$'),
  platform text not null check (platform in ('instagram')),
  state text not null check (state in ('scheduled', 'started', 'published', 'failed', 'canceled')),
  run_at timestamptz not null,
  container_id text check (container_id is null or char_length(container_id) <= 100),
  media_id text check (media_id is null or char_length(media_id) <= 100),
  detail text check (detail is null or char_length(detail) <= 1000),
  requested_by uuid not null,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz,
  check (state in ('scheduled', 'canceled') or started_at is not null)
);

create unique index if not exists social_publish_attempts_one_idx on public.social_publish_attempts (post_id, platform) where state in ('scheduled', 'started', 'published');

create index if not exists social_publish_attempts_open_idx on public.social_publish_attempts (run_at) where state in ('scheduled', 'started')
