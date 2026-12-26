-- Optional accounts so people can keep their site preferences across browsers. Signing in is never needed to
-- use the site. Accounts hold no name and no plain email address: sign-in is by passkey or by an emailed link,
-- and a linked email is stored only as a keyed hash (HMAC-SHA-256 with a server-only key). Deleting an account
-- deletes every row below through the foreign keys. These rows are personal settings, not observations.
create table if not exists public.accounts (
  id uuid primary key,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

create table if not exists public.account_passkeys (
  credential_id text primary key check (char_length(credential_id) between 16 and 1400),
  account_id uuid not null references public.accounts (id) on delete cascade,
  public_key text not null,
  counter bigint not null default 0,
  transports text[] not null default '{}',
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);
create index if not exists account_passkeys_account_idx on public.account_passkeys (account_id);

create table if not exists public.account_emails (
  email_hash text primary key check (email_hash ~ '^[a-f0-9]{64}$'),
  account_id uuid not null unique references public.accounts (id) on delete cascade,
  verified_at timestamptz not null default now()
);

create table if not exists public.account_sessions (
  token_hash text primary key check (token_hash ~ '^[a-f0-9]{64}$'),
  account_id uuid not null references public.accounts (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  confirmed_at timestamptz
);
create index if not exists account_sessions_account_idx on public.account_sessions (account_id);
create index if not exists account_sessions_expires_idx on public.account_sessions (expires_at);

create table if not exists public.account_login_tokens (
  token_hash text primary key check (token_hash ~ '^[a-f0-9]{64}$'),
  email_hash text not null check (email_hash ~ '^[a-f0-9]{64}$'),
  purpose text not null check (purpose in ('sign-in', 'link', 'confirm')),
  account_id uuid references public.accounts (id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists account_login_tokens_expires_idx on public.account_login_tokens (expires_at);

create table if not exists public.account_challenges (
  id text primary key check (id ~ '^[a-f0-9]{64}$'),
  challenge text not null,
  purpose text not null check (purpose in ('register', 'sign-in', 'add', 'confirm')),
  account_id uuid,
  expires_at timestamptz not null
);
create index if not exists account_challenges_expires_idx on public.account_challenges (expires_at);

create table if not exists public.account_preferences (
  account_id uuid primary key references public.accounts (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Rate-limit events keyed by keyed hashes (never a raw IP address or email). Pruned daily.
create table if not exists public.account_rate_events (
  id bigint generated always as identity primary key,
  key text not null check (char_length(key) between 1 and 120),
  created_at timestamptz not null default now()
);
create index if not exists account_rate_events_key_idx on public.account_rate_events (key, created_at desc)
