// Which stored series stands for stablecoin supply across the site; it comes from the provider file.
import {STABLECOIN_COINS,STABLECOIN_SOURCE,TOTAL_SUPPLY_SYMBOL} from "@/lib/data/providers/stablecoins";

export const STABLECOIN_SUPPLY={symbol:TOTAL_SUPPLY_SYMBOL,label:`${STABLECOIN_COINS.map((coin)=>coin.key).join(" + ")} supply`,source:STABLECOIN_SOURCE.name} as const;
