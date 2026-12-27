-- The publisher's own description of a story, read from its article page (og:description, else twitter:description,
-- else the description meta tag) for stories whose feed gave no picture or no usable summary. It is the publisher's
-- text, kept beside the feed's summary and never written over it, and shown with the publisher named as its source.
-- It was read at image_checked_at, which marks when the article page was read (for its picture and description), so
-- each page is still read at most once. Null when the page was not read or offered no description of its own.
alter table public.news_items add column if not exists page_description text;
