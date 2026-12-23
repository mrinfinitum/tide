create extension if not exists pgcrypto;

create table public.data_sources (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  base_url text,
  is_official boolean not null default false,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.indicators (
  id uuid primary key default gen_random_uuid(),
  symbol text not null unique,
  name text not null,
  display_name text not null,
  category text not null,
  subcategory text,
  source_id uuid references public.data_sources(id),
  frequency text not null check (frequency in ('daily','weekly','monthly','quarterly','annual','irregular')),
  unit text not null,
  description text,
  higher_is_positive boolean,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.indicator_observations (
  id uuid primary key default gen_random_uuid(),
  indicator_id uuid not null references public.indicators(id),
  observation_date date not null,
  release_date date,
  available_at timestamptz not null,
  value numeric not null,
  revision_number integer not null default 0 check (revision_number >= 0),
  source_timestamp timestamptz,
  created_at timestamptz not null default now(),
  unique (indicator_id, observation_date, revision_number)
);
create index indicator_observations_point_in_time_idx on public.indicator_observations (indicator_id, available_at, observation_date desc);

create table public.assets (
  id uuid primary key default gen_random_uuid(),
  symbol text not null unique,
  name text not null,
  asset_class text not null,
  quote_currency text,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.asset_prices (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references public.assets(id),
  price_date timestamptz not null,
  available_at timestamptz not null,
  open numeric, high numeric, low numeric, close numeric not null, volume numeric,
  source_id uuid references public.data_sources(id),
  created_at timestamptz not null default now(),
  unique (asset_id, price_date, source_id)
);

create table public.flow_observations (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid references public.assets(id),
  category text not null,
  observation_date date not null,
  available_at timestamptz not null,
  direction smallint check (direction between -1 and 1),
  strength numeric check (strength between 0 and 1),
  momentum numeric,
  confidence numeric check (confidence between 0 and 1),
  value numeric,
  unit text,
  source_id uuid references public.data_sources(id),
  supporting_indicators jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table public.signal_definitions (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  name text not null,
  score_type text not null,
  version integer not null default 1,
  calculation_config jsonb not null,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.signal_contributions (
  id uuid primary key default gen_random_uuid(),
  signal_definition_id uuid not null references public.signal_definitions(id),
  indicator_id uuid references public.indicators(id),
  calculated_at timestamptz not null,
  raw_value numeric,
  normalized_value numeric not null,
  weight numeric not null,
  direction smallint not null check (direction between -1 and 1),
  contribution numeric not null,
  explanation text not null,
  inputs jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.composite_scores (
  id uuid primary key default gen_random_uuid(),
  score_type text not null,
  score_date date not null,
  available_at timestamptz not null,
  score numeric not null check (score between 0 and 100),
  state text not null,
  confidence numeric check (confidence between 0 and 1),
  definition_version integer not null,
  explanation text not null,
  created_at timestamptz not null default now(),
  unique (score_type, score_date, definition_version)
);

create table public.regime_history (
  id uuid primary key default gen_random_uuid(),
  regime_date date not null,
  available_at timestamptz not null,
  regime text not null,
  confidence numeric not null check (confidence between 0 and 1),
  inputs jsonb not null,
  definition_version integer not null,
  explanation text not null,
  created_at timestamptz not null default now(),
  unique (regime_date, definition_version)
);

create table public.daily_snapshots (
  id uuid primary key default gen_random_uuid(),
  snapshot_date date not null unique,
  available_at timestamptz not null,
  payload jsonb not null,
  source_freshness jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.model_predictions (
  id uuid primary key default gen_random_uuid(),
  model_key text not null,
  model_version text not null,
  predicted_at timestamptz not null,
  target_date date not null,
  available_at timestamptz not null,
  prediction jsonb not null,
  inputs jsonb not null,
  created_at timestamptz not null default now()
);

create table public.model_results (
  id uuid primary key default gen_random_uuid(),
  prediction_id uuid not null references public.model_predictions(id),
  evaluated_at timestamptz not null,
  actual jsonb not null,
  metrics jsonb not null,
  created_at timestamptz not null default now(),
  unique (prediction_id)
);

create table public.ingestion_runs (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  started_at timestamptz not null,
  completed_at timestamptz,
  status text not null check (status in ('running','success','partial','failed')),
  requested_series integer not null default 0,
  successful_series integer not null default 0,
  failed_series integer not null default 0,
  observations_written integer not null default 0,
  errors jsonb not null default '[]'::jsonb,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.data_sources enable row level security;
alter table public.indicators enable row level security;
alter table public.indicator_observations enable row level security;
alter table public.assets enable row level security;
alter table public.asset_prices enable row level security;
alter table public.flow_observations enable row level security;
alter table public.signal_definitions enable row level security;
alter table public.signal_contributions enable row level security;
alter table public.composite_scores enable row level security;
alter table public.regime_history enable row level security;
alter table public.daily_snapshots enable row level security;
alter table public.model_predictions enable row level security;
alter table public.model_results enable row level security;
alter table public.ingestion_runs enable row level security;

insert into public.data_sources (slug, name, base_url, is_official)
values ('fred', 'Federal Reserve Economic Data', 'https://fred.stlouisfed.org', true)
on conflict (slug) do nothing;
