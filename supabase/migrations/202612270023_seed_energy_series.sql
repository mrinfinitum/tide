-- Official series for the Energy page (FRED): electricity prices by customer, fuels, grid capacity and
-- construction, utility jobs, and the prices of the equipment and metals the grid is built from. Seeds only:
-- observations arrive through the daily FRED ingestion job.
with fred as (select id from public.data_sources where slug='fred')
insert into public.indicators (symbol,name,display_name,category,source_id,frequency,unit,description)
select v.symbol,v.name,v.name,v.category,fred.id,v.frequency,v.unit,'Verified official/public series configured for server-side FRED ingestion.'
from fred cross join (values
  ('WPU0542','PPI by Commodity: Commercial Electric Power','energy','monthly','index'),
  ('WPU0543','PPI by Commodity: Industrial Electric Power','energy','monthly','index'),
  ('PCU221122221122','PPI by Industry: Electric Power Distribution','energy','monthly','index'),
  ('PNGASEUUSDM','Global Price of Natural Gas, EU','energy','monthly','usd_per_mmbtu'),
  ('PCOALAUUSDM','Global Price of Coal, Australia','energy','monthly','usd_per_metric_ton'),
  ('PURANUSDM','Global Price of Uranium','energy','monthly','usd_per_pound'),
  ('CAPUTLG2211S','Capacity Utilization: Electric Power Generation, Transmission and Distribution','energy','monthly','percent'),
  ('TLPWRCONS','Total Construction Spending: Power','energy','monthly','millions_usd'),
  ('PRPWRCONS','Total Private Construction Spending: Power','energy','monthly','millions_usd'),
  ('CES4422000001','All Employees, Utilities','energy','monthly','thousands'),
  ('PCU335311335311','PPI by Industry: Electric Power and Specialty Transformer Manufacturing','energy','monthly','index'),
  ('PCU3353133531','PPI by Industry: Electrical Equipment Manufacturing','energy','monthly','index'),
  ('PALUMUSDM','Global Price of Aluminum','energy','monthly','usd_per_metric_ton'),
  ('WPU1017','PPI by Commodity: Steel Mill Products','energy','monthly','index')
) as v(symbol,name,category,frequency,unit)
on conflict(symbol) do update set name=excluded.name,display_name=excluded.display_name,category=excluded.category,source_id=excluded.source_id,frequency=excluded.frequency,unit=excluded.unit,updated_at=now()
