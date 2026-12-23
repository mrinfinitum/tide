update public.signal_definitions
set
  version=2,
  calculation_config=jsonb_set(
    jsonb_set(calculation_config,'{engine}','"bounded-linear-v2"'::jsonb,true),
    '{contribution_rounding}',
    '"nearest_integer"'::jsonb,
    true
  ),
  updated_at=now()
where key in ('liquidity','inflation','labor','housing','risk','financial','btc-opportunity');
