insert into public.indicators (symbol,name,display_name,category,subcategory,source_id,frequency,unit,description,higher_is_positive,enabled)
select v.symbol,v.name,v.display_name,'liquidity',v.subcategory,fred.id,v.frequency,v.unit,v.description,true,true
from public.data_sources fred
cross join (values
  ('EA19MABMM301GYSAM','Euro Area M3 YoY Growth','Euro Area M3 Growth','euro-area','monthly','percent_yoy','OECD broad-money growth for the Euro Area, retrieved through FRED.'),
  ('ECBASSETSW','ECB Total Assets','ECB Total Assets','euro-area','weekly','millions_eur','European Central Bank total assets in millions of euros, retrieved through FRED.'),
  ('JPNMABMM301GYSAM','Japan M3 YoY Growth','Japan M3 Growth','japan','monthly','percent_yoy','OECD broad-money growth for Japan, retrieved through FRED.'),
  ('JPNASSETS','Bank of Japan Total Assets','BOJ Total Assets','japan','monthly','hundred_millions_jpy','Bank of Japan total assets in hundred millions of yen, retrieved through FRED.')
) as v(symbol,name,display_name,subcategory,frequency,unit,description)
where fred.slug='fred'
on conflict(symbol) do update set
  name=excluded.name,
  display_name=excluded.display_name,
  category=excluded.category,
  subcategory=excluded.subcategory,
  source_id=excluded.source_id,
  frequency=excluded.frequency,
  unit=excluded.unit,
  description=excluded.description,
  enabled=true,
  updated_at=now();
