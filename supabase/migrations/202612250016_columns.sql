-- Columns: essays and newsletters from writers with a public feed. Only the headline, a short excerpt, the
-- writer and the dates are stored. The column itself stays on the writer's site. Each row keeps when it was
-- published and when Frontier Drift retrieved it. Rows are append-only: moderation sets status to 'hidden'.
create table if not exists public.column_items (
  id bigint generated always as identity primary key,
  writer text not null check (char_length(writer) between 1 and 40),
  url text not null check (url like 'https://%' and char_length(url) <= 600),
  title text not null check (char_length(title) between 1 and 200),
  excerpt text not null check (char_length(excerpt) <= 400),
  published_at timestamptz not null,
  retrieved_at timestamptz not null,
  status text not null default 'published' check (status in ('published', 'hidden')),
  hidden_reason text,
  unique (writer, url)
);
create index if not exists column_items_published_idx on public.column_items (published_at desc) where status = 'published'
