-- AI threat intelligence: append-only news observations, versioned Claude classifications,
-- and reproducible Threat Index snapshots. Rows are never updated in place or deleted.

create table if not exists public.news_items (
  id uuid primary key default gen_random_uuid(),
  url text not null unique,
  source_slug text not null,
  source_name text not null,
  source_kind text not null check (source_kind in ('press','breaking','official','incident','company')),
  title text not null,
  summary text,
  published_at timestamptz not null,
  available_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists news_items_published_idx on public.news_items (published_at desc);
create index if not exists news_items_available_idx on public.news_items (available_at desc);

create table if not exists public.news_classifications (
  id uuid primary key default gen_random_uuid(),
  news_item_id uuid not null references public.news_items(id),
  status text not null check (status in ('classified','refused')),
  model text not null,
  requested_model text not null,
  prompt_version integer not null,
  classified_at timestamptz not null,
  relevant boolean,
  stage text,
  harm_target text,
  economic_relevance text,
  domains jsonb not null default '[]'::jsonb,
  signals jsonb not null default '[]'::jsonb,
  entities jsonb not null default '[]'::jsonb,
  neutral_summary text,
  stop_reason text,
  usage jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (news_item_id, prompt_version)
);
create index if not exists news_classifications_item_idx on public.news_classifications (news_item_id, classified_at desc);

create table if not exists public.threat_index_snapshots (
  id uuid primary key default gen_random_uuid(),
  as_of timestamptz not null,
  computed_at timestamptz not null,
  definition_version integer not null,
  prompt_version integer not null,
  window_days integer not null,
  score numeric,
  level text not null,
  confidence numeric not null check (confidence between 0 and 1),
  components jsonb not null,
  contributions jsonb not null,
  inputs jsonb not null,
  explanation text not null,
  created_at timestamptz not null default now(),
  unique (as_of, definition_version, prompt_version)
);
create index if not exists threat_index_snapshots_as_of_idx on public.threat_index_snapshots (as_of desc)
