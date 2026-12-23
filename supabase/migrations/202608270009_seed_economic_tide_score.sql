insert into public.signal_definitions (key,name,score_type,version,calculation_config,enabled)
values (
  'economic-tide',
  'Economic Tide Score',
  'economic-tide',
  1,
  '{"engine":"bounded-linear-v2","base":50,"minimum_coverage":0.8,"contribution_rounding":"nearest_integer","regime_definition_version":1,"inputs":[{"key":"liquidity","weight":10},{"key":"inflation","weight":7},{"key":"labor","weight":8},{"key":"housing","weight":5},{"key":"risk","weight":12},{"key":"financial","weight":8}]}'::jsonb,
  true
)
on conflict (key) do update set
  name=excluded.name,
  score_type=excluded.score_type,
  version=excluded.version,
  calculation_config=excluded.calculation_config,
  enabled=excluded.enabled,
  updated_at=now();
