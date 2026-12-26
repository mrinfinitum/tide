-- Official series for the Economy, AI and Energy pages (FRED), and quarterly capital spending of the largest AI
-- builders from their SEC filings. Seeds only: observations arrive through the daily ingestion jobs.
insert into public.data_sources (slug,name,base_url,is_official)
values ('sec-edgar','SEC EDGAR company filings','https://www.sec.gov/edgar',true)
on conflict(slug) do update set name=excluded.name,base_url=excluded.base_url,is_official=excluded.is_official,updated_at=now();

with fred as (select id from public.data_sources where slug='fred')
insert into public.indicators (symbol,name,display_name,category,source_id,frequency,unit,description)
select v.symbol,v.name,v.name,v.category,fred.id,v.frequency,v.unit,'Verified official/public series configured for server-side FRED ingestion.'
from fred cross join (values
  ('T5YIE','5-Year Breakeven Inflation Rate','inflation','daily','percent'),
  ('JTSJOL','Job Openings: Total Nonfarm','labor','monthly','thousands'),
  ('GDPC1','Real Gross Domestic Product','growth','quarterly','billions_chained_2017_usd'),
  ('GACDFSA066MSFRBPHI','Philadelphia Fed Manufacturing: Current General Activity','growth','monthly','diffusion_index'),
  ('INDPRO','Industrial Production: Total Index','growth','monthly','index'),
  ('PCEC96','Real Personal Consumption Expenditures','consumer','monthly','billions_chained_2017_usd'),
  ('UMCSENT','University of Michigan: Consumer Sentiment','consumer','monthly','index'),
  ('DRCCLACBS','Delinquency Rate on Credit Card Loans, All Commercial Banks','consumer','quarterly','percent'),
  ('IPG3344S','Industrial Production: Semiconductor and Other Electronic Components','ai','monthly','index'),
  ('PCU33443344','PPI: Semiconductor and Other Electronic Component Manufacturing','ai','monthly','index'),
  ('A34SNO','Manufacturers'' New Orders: Computers and Electronic Products','ai','monthly','millions_usd'),
  ('PCU518210518210','PPI: Data Processing, Hosting and Related Services','ai','monthly','index'),
  ('CES5051800001','All Employees: Computing Infrastructure, Data Processing and Web Hosting','ai','monthly','thousands'),
  ('B985RC1Q027SBEA','Private Fixed Investment: Software','ai','quarterly','billions_usd'),
  ('APU000072610','Average Price: Electricity per Kilowatt-Hour, U.S. City Average','energy','monthly','usd'),
  ('CUSR0000SEHF01','CPI: Electricity in U.S. City Average','energy','monthly','index'),
  ('DHHNGSP','Henry Hub Natural Gas Spot Price','energy','daily','usd_per_mmbtu'),
  ('IPG2211S','Industrial Production: Electric Power Generation, Transmission and Distribution','energy','monthly','index')
) as v(symbol,name,category,frequency,unit)
on conflict(symbol) do update set name=excluded.name,display_name=excluded.display_name,category=excluded.category,source_id=excluded.source_id,frequency=excluded.frequency,unit=excluded.unit,updated_at=now();

with sec as (select id from public.data_sources where slug='sec-edgar')
insert into public.indicators (symbol,name,display_name,category,source_id,frequency,unit,description)
select v.symbol,v.name,v.name,'ai-capex',sec.id,'quarterly','usd','Cash paid for property and equipment in one quarter, as first filed with the SEC (10-Q or 10-K).'
from sec cross join (values
  ('SEC_CAPEX_MSFT','Microsoft capital spending (quarterly)'),
  ('SEC_CAPEX_GOOGL','Alphabet capital spending (quarterly)'),
  ('SEC_CAPEX_AMZN','Amazon capital spending (quarterly)'),
  ('SEC_CAPEX_META','Meta capital spending (quarterly)'),
  ('SEC_CAPEX_ORCL','Oracle capital spending (quarterly)')
) as v(symbol,name)
on conflict(symbol) do update set name=excluded.name,display_name=excluded.display_name,category=excluded.category,source_id=excluded.source_id,frequency=excluded.frequency,unit=excluded.unit,description=excluded.description,updated_at=now()
