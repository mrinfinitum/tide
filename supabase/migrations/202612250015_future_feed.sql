-- The 2045 feed: pictures of the future that people publish today, from open sources and hashtags.
-- Each row keeps its source, author, license as the source states it, and when it was published and retrieved.
-- Rows are append-only: the first observation is kept, and moderation sets status to 'hidden' instead of deleting.
create table if not exists public.future_feed_items (
  id bigint generated always as identity primary key,
  source text not null check (source in ('nasa', 'commons', 'mastodon', 'instagram')),
  source_id text not null check (char_length(source_id) between 1 and 200),
  url text not null check (url like 'https://%'),
  title text not null check (char_length(title) between 1 and 200),
  body text check (body is null or char_length(body) <= 400),
  author text check (author is null or char_length(author) <= 160),
  author_url text check (author_url is null or author_url like 'https://%'),
  license text check (license is null or char_length(license) <= 80),
  image_url text check (image_url is null or image_url like 'https://%'),
  image_alt text check (image_alt is null or char_length(image_alt) <= 300),
  image_width integer check (image_width is null or image_width > 0),
  image_height integer check (image_height is null or image_height > 0),
  topic text not null,
  tag text not null,
  published_at timestamptz not null,
  retrieved_at timestamptz not null,
  status text not null default 'published' check (status in ('published', 'hidden')),
  hidden_reason text,
  unique (source, source_id)
);
create index if not exists future_feed_items_published_idx on public.future_feed_items (published_at desc) where status = 'published'
