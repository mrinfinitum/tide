-- A record of everything Frontier Drift has posted on its social accounts, for the Posted overview at
-- social.frontierdrift.org/posted. Additive: one new table, nothing else changes.
--
-- Rows come from two places. Posts made through the review app are added when the social-media session reports them
-- (source app, with the approved version). Posts made before the app, or outside it, are imported from the social
-- logs and the live profiles (source import). A post taken down is kept and marked with removed_at, never deleted.
-- posted_on is the US Central date. posted_at is filled only when the exact time is known.
-- (The migration runner splits on semicolons, so comments here avoid them.)

create table if not exists public.social_posted (
  id uuid primary key default gen_random_uuid(),
  platform text not null check (platform in ('instagram', 'x', 'facebook', 'youtube')),
  url text not null unique check (url ~ '^https://' and char_length(url) <= 500),
  posted_on date not null,
  posted_at timestamptz,
  label text not null check (char_length(label) between 1 and 120),
  kind text not null check (kind in ('post', 'carousel', 'reel', 'story', 'short', 'reply', 'text')),
  series text check (series is null or series in ('2045', 'news', 'other')),
  caption text check (caption is null or char_length(caption) <= 5000),
  ai_label boolean,
  media_sha256 text references public.social_media (sha256),
  version_id uuid references public.social_versions (id),
  source text not null check (source in ('app', 'import')),
  removed_at timestamptz,
  recorded_at timestamptz not null default now(),
  check (source = 'import' or version_id is not null)
);

create index if not exists social_posted_day_idx on public.social_posted (posted_on desc, posted_at desc)
