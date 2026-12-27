-- Two-step sign-in for the optional accounts. A password (or an emailed link, for accounts with an
-- authenticator app) now opens only a pending step, finished with an authenticator code, an emailed code or
-- a passkey. Additive: one new table and a wider list of login-token purposes.

-- The authenticator app's shared secret, encrypted with AES-256-GCM under a key derived from the server's
-- email-hash key (never stored in the clear). last_step is the last 30-second step a code was used for, so a
-- code can't be used twice. Deleting the account deletes the row through the foreign key.
create table if not exists public.account_totp (
  account_id uuid primary key references public.accounts (id) on delete cascade,
  secret_sealed text not null check (secret_sealed like 'v1.%' and char_length(secret_sealed) between 40 and 300),
  last_step bigint,
  created_at timestamptz not null default now()
);

-- New single-use token purposes: the pending second step after a password or an emailed link, and the
-- six-digit code emailed for that step.
alter table public.account_login_tokens drop constraint if exists account_login_tokens_purpose_check;
alter table public.account_login_tokens add constraint account_login_tokens_purpose_check
  check (purpose in ('sign-in', 'link', 'confirm', 'two-step-password', 'two-step-email', 'two-step-code'));
