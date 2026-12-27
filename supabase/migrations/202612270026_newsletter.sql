-- The newsletter list, separate from accounts. Additive: one new table.
--
-- email_hash is a keyed one-way hash used to find a subscriber and to refuse duplicates.
-- email_sealed is the address encrypted with AES-256-GCM under a server-only key, needed to send mail.
-- It is cleared on unsubscribe, leaving only the hash, so that address is never emailed again unless
-- its owner signs up again.
-- consent_text is the exact wording beside the sign-up box, and confirmed_at is when the owner clicked the
-- emailed confirmation link: together they record what was agreed to and when.
-- confirm_token_hash is the SHA-256 of the single-use confirmation link, cleared once used.
create table if not exists public.newsletter_subscribers (
  id uuid primary key,
  email_hash text not null unique check (char_length(email_hash) = 64),
  email_sealed text check (email_sealed is null or (email_sealed like 'v1.%' and char_length(email_sealed) between 40 and 1200)),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'unsubscribed')),
  source text not null check (char_length(source) between 1 and 40),
  consent_text text not null check (char_length(consent_text) between 1 and 400),
  confirm_token_hash text unique check (confirm_token_hash is null or char_length(confirm_token_hash) = 64),
  confirm_expires_at timestamptz,
  created_at timestamptz not null default now(),
  confirmed_at timestamptz,
  unsubscribed_at timestamptz,
  check (status = 'unsubscribed' or email_sealed is not null)
);

create index if not exists newsletter_subscribers_status_idx on public.newsletter_subscribers (status)
