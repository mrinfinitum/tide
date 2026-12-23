insert into public.data_sources (slug,name,base_url,is_official,enabled) values
('coinmetrics-community','Coin Metrics Community','https://community-api.coinmetrics.io/v4',true,true),
('coinbase-exchange','Coinbase Exchange','https://api.exchange.coinbase.com',true,true)
on conflict(slug) do update set name=excluded.name,base_url=excluded.base_url,is_official=excluded.is_official,enabled=excluded.enabled,updated_at=now();

insert into public.assets (symbol,name,asset_class,quote_currency,enabled)
values ('BTC','Bitcoin','crypto','USD',true)
on conflict(symbol) do update set name=excluded.name,asset_class=excluded.asset_class,quote_currency=excluded.quote_currency,enabled=excluded.enabled,updated_at=now();

with cm as (select id from public.data_sources where slug='coinmetrics-community')
insert into public.indicators (symbol,name,display_name,category,subcategory,source_id,frequency,unit,description,higher_is_positive,enabled)
select v.symbol,v.name,v.name,'bitcoin',v.subcategory,cm.id,'daily',v.unit,v.description,v.higher_is_positive,true from cm cross join (values
('BTC_PRICE_USD_CM','Bitcoin Price USD','market','usd','Coin Metrics daily Bitcoin price.',true),
('BTC_MVRV','Bitcoin MVRV','valuation','ratio','Market-value-to-realized-value ratio.',false),
('BTC_HASH_RATE','Bitcoin Hash Rate','network','terahashes_per_second','Estimated Bitcoin network hash rate.',true),
('BTC_SUPPLY','Bitcoin Current Supply','network','btc','Current native Bitcoin supply.',true),
('BTC_EXCHANGE_SUPPLY','Bitcoin Exchange-Held Supply','flows','btc','Bitcoin held by tracked exchanges.',false),
('CORE_STABLECOIN_MCAP','Core Stablecoin Market Cap','liquidity','usd','Combined USDT, USDC, and DAI market capitalization.',true)
) as v(symbol,name,subcategory,unit,description,higher_is_positive)
on conflict(symbol) do update set name=excluded.name,display_name=excluded.display_name,category=excluded.category,subcategory=excluded.subcategory,source_id=excluded.source_id,frequency=excluded.frequency,unit=excluded.unit,description=excluded.description,higher_is_positive=excluded.higher_is_positive,enabled=true,updated_at=now();
