-- Stablecoin section and Economy pillar 06. Additive only: one data source, three FRED indicators and one table.
-- Stablecoin supply and price indicators (Coin Metrics) are registered by the stablecoin ingest job itself, from
-- the series its provider file declares.
insert into public.data_sources (slug,name,base_url,is_official)
values ('federal-register','Federal Register (Office of the Federal Register)','https://www.federalregister.gov/api/v1',true)
on conflict(slug) do update set name=excluded.name,base_url=excluded.base_url,is_official=excluded.is_official,updated_at=now();

with fred as (select id from public.data_sources where slug='fred')
insert into public.indicators (symbol,name,display_name,category,source_id,frequency,unit,description)
select v.symbol,v.name,v.name,'ai-economy',fred.id,v.frequency,v.unit,'Verified official/public series configured for server-side FRED ingestion.'
from fred cross join (values
  ('PRS85006092','Nonfarm Business Sector: Labor Productivity, Percent Change at Annual Rate','quarterly','percent'),
  ('USINFO','All Employees, Information','monthly','thousands'),
  ('CES6054150001','All Employees, Computer Systems Design and Related Services','monthly','thousands')
) as v(symbol,name,frequency,unit)
on conflict(symbol) do update set name=excluded.name,display_name=excluded.display_name,category=excluded.category,source_id=excluded.source_id,frequency=excluded.frequency,unit=excluded.unit,updated_at=now();

-- Rules and notices from official registers. Each version of a document is kept: a changed document is a new row
-- with its own retrieval time and SHA-256 of the stored fields.
create table if not exists public.regulatory_documents (
  id uuid primary key default gen_random_uuid(),
  source text not null,
  document_number text not null,
  title text not null,
  document_type text not null,
  action text,
  agencies jsonb not null default '[]'::jsonb,
  publication_date date not null,
  effective_on date,
  comments_close_on date,
  html_url text not null,
  abstract text,
  retrieved_at timestamptz not null,
  content_sha256 text not null check (content_sha256 ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now(),
  unique (source,document_number,content_sha256)
);

create index if not exists regulatory_documents_source_published on public.regulatory_documents (source,publication_date desc);

alter table public.regulatory_documents enable row level security
