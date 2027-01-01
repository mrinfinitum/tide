-- Post approval for Frontier Drift's social accounts (social.frontierdrift.org). Additive: seven new tables, nothing else changes.
--
-- The social-media session adds drafts, and the owner accepts or rejects each one. The app never posts to a network.
-- A version is never edited after it is stored: a change is a new version with a new content_hash. A decision applies
-- only to the content_hash it names, so approving one version never approves another. Decisions and publication
-- reports are append-only: the code only inserts them, so the record of who decided what, and when, is kept.
-- Media is stored here, keyed by the SHA-256 of the file that will be posted, and never replaced. A still is stored
-- whole (exact). A file too large to send, in practice a reel, is stored as a small preview clip or frame, and the
-- posting check still compares the full file's SHA-256.
-- (The migration runner splits on semicolons, so comments here avoid them.)

create table if not exists public.social_media (
  sha256 text primary key check (sha256 ~ '^[0-9a-f]{64}$'),
  mime text not null check (mime in ('image/jpeg', 'image/png', 'video/mp4')),
  bytes bigint not null check (bytes > 0),
  width int not null check (width > 0),
  height int not null check (height > 0),
  duration_ms int check (duration_ms is null or duration_ms > 0),
  preview bytea not null,
  preview_mime text not null check (preview_mime in ('image/jpeg', 'image/png', 'video/mp4')),
  preview_sha256 text not null check (preview_sha256 ~ '^[0-9a-f]{64}$'),
  preview_bytes int not null check (preview_bytes between 1 and 3145728),
  stored_at timestamptz not null default now(),
  check (octet_length(preview) = preview_bytes)
);

create table if not exists public.social_posts (
  id uuid primary key default gen_random_uuid(),
  label text not null check (char_length(label) between 1 and 120),
  created_at timestamptz not null default now()
);

create table if not exists public.social_versions (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.social_posts (id),
  number int not null check (number > 0),
  content jsonb not null,
  content_hash text not null check (content_hash ~ '^[0-9a-f]{64}$'),
  flags jsonb not null default '[]'::jsonb,
  note text check (note is null or char_length(note) <= 1000),
  created_at timestamptz not null default now(),
  unique (post_id, number)
);

create index if not exists social_versions_hash_idx on public.social_versions (content_hash);

create table if not exists public.social_batches (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  emailed_at timestamptz,
  email_result text check (email_result is null or char_length(email_result) <= 200)
);

create table if not exists public.social_batch_items (
  batch_id uuid not null references public.social_batches (id),
  version_id uuid not null references public.social_versions (id),
  position int not null check (position >= 0),
  primary key (batch_id, version_id)
);

create index if not exists social_batch_items_version_idx on public.social_batch_items (version_id);

-- decided_by is the reviewer's account id. It has no foreign key on purpose, so the record outlives the account.
create table if not exists public.social_decisions (
  id uuid primary key default gen_random_uuid(),
  version_id uuid not null references public.social_versions (id),
  content_hash text not null check (content_hash ~ '^[0-9a-f]{64}$'),
  decision text not null check (decision in ('accept', 'reject')),
  change_request text check (change_request is null or char_length(change_request) <= 4000),
  decided_by uuid not null,
  decided_at timestamptz not null default now(),
  check (decision = 'accept' or change_request is not null)
);

create index if not exists social_decisions_version_idx on public.social_decisions (version_id, decided_at desc);

create index if not exists social_decisions_time_idx on public.social_decisions (decided_at);

-- What the social-media session reports after it posts an approved version by hand.
create table if not exists public.social_publications (
  id uuid primary key default gen_random_uuid(),
  version_id uuid not null references public.social_versions (id),
  content_hash text not null check (content_hash ~ '^[0-9a-f]{64}$'),
  platform text not null check (platform in ('instagram', 'x', 'facebook', 'youtube')),
  url text check (url is null or char_length(url) <= 500),
  reported_at timestamptz not null default now()
);

create index if not exists social_publications_version_idx on public.social_publications (version_id)
