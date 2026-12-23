with fred as (select id from public.data_sources where slug = 'fred')
insert into public.indicators (symbol, name, display_name, category, source_id, frequency, unit, description)
select v.symbol, v.name, v.name, v.category, fred.id, v.frequency, v.unit, 'Official public series configured for server-side ingestion.'
from fred cross join (values
  ('EFFR','Effective Federal Funds Rate','rates','daily','percent'),
  ('DGS2','2-Year Treasury','rates','daily','percent'),
  ('DGS10','10-Year Treasury','rates','daily','percent'),
  ('DFII10','10-Year TIPS Real Yield','rates','daily','percent'),
  ('M2SL','U.S. M2','liquidity','monthly','billions_usd'),
  ('WALCL','Federal Reserve Total Assets','liquidity','weekly','millions_usd'),
  ('WTREGEN','Treasury General Account','liquidity','weekly','millions_usd'),
  ('RRPONTSYD','Reverse Repo','liquidity','daily','billions_usd'),
  ('VIXCLS','VIX','markets','daily','index'),
  ('UNRATE','Unemployment Rate','labor','monthly','percent'),
  ('PAYEMS','Nonfarm Payrolls','labor','monthly','thousands'),
  ('ICSA','Initial Claims','labor','weekly','count'),
  ('CPIAUCSL','Headline CPI','inflation','monthly','index'),
  ('CPILFESL','Core CPI','inflation','monthly','index'),
  ('PCEPI','PCE Price Index','inflation','monthly','index'),
  ('PCEPILFE','Core PCE','inflation','monthly','index'),
  ('MORTGAGE30US','30-Year Mortgage Rate','housing','weekly','percent'),
  ('HOUST','Housing Starts','housing','monthly','thousands_annual_rate'),
  ('PERMIT','Building Permits','housing','monthly','thousands_annual_rate')
) as v(symbol, name, category, frequency, unit)
on conflict (symbol) do update set name = excluded.name, display_name = excluded.display_name, category = excluded.category, source_id = excluded.source_id, frequency = excluded.frequency, unit = excluded.unit, updated_at = now();
