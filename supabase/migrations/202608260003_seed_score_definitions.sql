insert into public.signal_definitions (key,name,score_type,version,calculation_config,enabled)
values
('liquidity','Liquidity Score','liquidity',1,'{"engine":"bounded-linear-v1","base":50,"maximum_factor_weight":50,"minimum_coverage":0.7}'::jsonb,true),
('inflation','Inflation Score','inflation',1,'{"engine":"bounded-linear-v1","base":50,"maximum_factor_weight":50,"minimum_coverage":0.75}'::jsonb,true),
('labor','Labor Score','labor',1,'{"engine":"bounded-linear-v1","base":50,"maximum_factor_weight":50,"minimum_coverage":0.75}'::jsonb,true),
('housing','Housing Tide','housing',1,'{"engine":"bounded-linear-v1","base":50,"maximum_factor_weight":50,"minimum_coverage":0.75}'::jsonb,true)
on conflict (key) do update set name=excluded.name,score_type=excluded.score_type,version=excluded.version,calculation_config=excluded.calculation_config,enabled=excluded.enabled,updated_at=now();
