insert into public.signal_definitions (key,name,score_type,version,calculation_config,enabled)
values (
  'btc-opportunity',
  'BTC Opportunity',
  'btc-opportunity',
  2,
  '{"engine":"bounded-linear-v2","contribution_rounding":"nearest_integer","base":50,"minimum_coverage":0.75,"inputs":[{"key":"m2_yoy","weight":7,"center":2,"scale":5,"direction":1},{"key":"real_yield_level","weight":7,"center":2.5,"scale":1.5,"direction":-1},{"key":"real_yield_3m","weight":7,"center":0,"scale":0.75,"direction":-1},{"key":"dollar_3m","weight":6,"center":0,"scale":5,"direction":-1},{"key":"stablecoin_3m","weight":8,"center":0,"scale":10,"direction":1},{"key":"btc_momentum_3m","weight":8,"center":0,"scale":40,"direction":1},{"key":"mvrv","weight":7,"center":2.5,"scale":2,"direction":-1}]}'::jsonb,
  true
)
on conflict (key) do update set
  name=excluded.name,
  score_type=excluded.score_type,
  version=excluded.version,
  calculation_config=excluded.calculation_config,
  enabled=excluded.enabled,
  updated_at=now();
