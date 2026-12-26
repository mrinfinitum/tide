-- Email-and-password sign-in for the optional accounts. The email address stays a keyed hash in
-- account_emails, and the password is kept only as an scrypt hash with its own random salt and settings.
-- Deleting an account deletes its password row through the foreign key.
create table if not exists public.account_passwords (
  account_id uuid primary key references public.accounts (id) on delete cascade,
  password_hash text not null check (password_hash like 'scrypt$%' and char_length(password_hash) between 40 and 200),
  updated_at timestamptz not null default now()
)
