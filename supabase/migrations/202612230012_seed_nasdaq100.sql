-- Nasdaq-100 index from FRED, used on the AI Capital page in place of the blocked Nasdaq quote API
with fred as (select id from public.data_sources where slug='fred')
insert into public.indicators (symbol,name,display_name,category,source_id,frequency,unit,description)
select v.symbol,v.name,v.name,'markets',fred.id,v.frequency,v.unit,'Verified official/public market series configured for server-side FRED ingestion.'
from fred cross join (values
  ('NASDAQ100','NASDAQ-100','daily','index')
) as v(symbol,name,frequency,unit)
on conflict(symbol) do update set name=excluded.name,display_name=excluded.display_name,category=excluded.category,source_id=excluded.source_id,frequency=excluded.frequency,unit=excluded.unit,updated_at=now()
