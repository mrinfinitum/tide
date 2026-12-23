with fred as (select id from public.data_sources where slug='fred')
insert into public.indicators (symbol,name,display_name,category,source_id,frequency,unit,description)
select v.symbol,v.name,v.name,'markets',fred.id,v.frequency,v.unit,'Verified official/public market series configured for server-side FRED ingestion.'
from fred cross join (values
  ('SP500','S&P 500','daily','index'),
  ('NASDAQCOM','NASDAQ Composite','daily','index'),
  ('DTWEXBGS','Nominal Broad U.S. Dollar Index','daily','index'),
  ('BAMLH0A0HYM2','ICE BofA U.S. High Yield Option-Adjusted Spread','daily','percent'),
  ('DCOILWTICO','WTI Crude Oil','daily','usd_per_barrel'),
  ('PCOPPUSDM','Global Copper Price','monthly','usd_per_metric_ton')
) as v(symbol,name,frequency,unit)
on conflict(symbol) do update set name=excluded.name,display_name=excluded.display_name,category=excluded.category,source_id=excluded.source_id,frequency=excluded.frequency,unit=excluded.unit,updated_at=now();
