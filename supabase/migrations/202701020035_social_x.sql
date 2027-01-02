-- The review app's X connection (social.frontierdrift.org/x): sign-in, posting, full-size videos and what is live on X.
-- Three things are new and one existing rule is widened. Nothing is deleted.

-- The signed-in X account. One row at most. X's tokens are stored only encrypted (AES-256-GCM, src/lib/social/x-auth.ts),
-- under a key that is not in the database. refreshing_until stops two requests from renewing them at the same time.
create table if not exists public.social_x_connection (
  only_one boolean primary key default true check (only_one),
  x_user_id text not null check (x_user_id ~ '^[0-9]{1,19}$'),
  username text not null check (char_length(username) between 1 and 50),
  access_sealed text not null,
  refresh_sealed text not null,
  expires_at timestamptz not null,
  scopes text not null,
  connected_by uuid not null,
  connected_at timestamptz not null default now(),
  refreshing_until timestamptz,
  checked_at timestamptz
);

-- What X reported as live on the account. Stored because X charges for every post it returns. missing_at is set when a
-- full check no longer finds a post, and the row stays.
create table if not exists public.social_x_posts (
  id text primary key check (id ~ '^[0-9]{1,19}$'),
  body text not null,
  posted_at timestamptz not null,
  media jsonb not null default '[]'::jsonb,
  first_seen_at timestamptz not null default now(),
  missing_at timestamptz
);

create index if not exists social_x_posts_posted_idx on public.social_x_posts (posted_at desc);

-- Full-size files too large for one request, in practice reels, kept in numbered parts. verified_at is set only after
-- the parts together gave the file's own SHA-256, and no part is added or changed after that.
create table if not exists public.social_media_files (
  sha256 text primary key references public.social_media (sha256),
  part_count integer not null check (part_count between 1 and 200),
  verified_at timestamptz
);

create table if not exists public.social_media_parts (
  sha256 text not null references public.social_media_files (sha256),
  position integer not null check (position >= 0),
  data bytea not null check (octet_length(data) between 1 and 3145728),
  primary key (sha256, position)
);

-- Publishing tries can now be for X too.
alter table public.social_publish_attempts drop constraint if exists social_publish_attempts_platform_check;

alter table public.social_publish_attempts add constraint social_publish_attempts_platform_check check (platform in ('instagram', 'x'))
