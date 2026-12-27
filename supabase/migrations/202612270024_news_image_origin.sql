-- Where a story's picture came from, so every picture keeps its source and the time it was observed.
-- image_origin null (with a picture): the publisher's own feed, observed at available_at. Every picture stored
-- before this migration came from a feed.
-- image_origin 'article': the og:image on the publisher's article page (the story's url), read at image_checked_at.
-- image_checked_at is also set when the page was read and offered no picture, so each page is read at most once.
alter table public.news_items add column if not exists image_origin text check (image_origin in ('feed','article'));
alter table public.news_items add column if not exists image_checked_at timestamptz
