-- The image a publisher attached to a story in its own feed. Optional: most aggregated feeds carry none,
-- and nothing is substituted when it is missing.
alter table public.news_items add column if not exists image_url text
