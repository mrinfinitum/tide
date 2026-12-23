import type { CompositeScoreDefinition } from "./engine";

const commonBands = {
  liquidity: [{minimum:65,state:"Expanding",tone:"positive"},{minimum:40,state:"Stable",tone:"neutral"},{minimum:0,state:"Contracting",tone:"negative"}],
  inflation: [{minimum:65,state:"Cooling",tone:"positive"},{minimum:40,state:"Stable",tone:"neutral"},{minimum:0,state:"Accelerating",tone:"negative"}],
  labor: [{minimum:65,state:"Strengthening",tone:"positive"},{minimum:40,state:"Stable",tone:"neutral"},{minimum:0,state:"Softening",tone:"negative"}],
  housing: [{minimum:65,state:"Improving",tone:"positive"},{minimum:40,state:"Balanced",tone:"neutral"},{minimum:0,state:"Cooling",tone:"negative"}],
  risk: [{minimum:65,state:"Risk-On",tone:"positive"},{minimum:40,state:"Neutral",tone:"neutral"},{minimum:0,state:"Risk-Off",tone:"negative"}],
  financial: [{minimum:65,state:"Easing",tone:"positive"},{minimum:40,state:"Neutral",tone:"neutral"},{minimum:0,state:"Tightening",tone:"negative"}],
  btcOpportunity: [{minimum:90,state:"Strong Accumulation",tone:"positive"},{minimum:75,state:"Accumulate",tone:"positive"},{minimum:60,state:"Favorable",tone:"positive"},{minimum:40,state:"Neutral",tone:"neutral"},{minimum:25,state:"Defensive",tone:"negative"},{minimum:0,state:"High Risk",tone:"negative"}],
  economicTide: [{minimum:65,state:"Constructive",tone:"positive"},{minimum:40,state:"Balanced",tone:"neutral"},{minimum:0,state:"Restrictive",tone:"negative"}],
} as const;

export const SCORE_DEFINITIONS = {
  liquidity: { key:"liquidity", label:"Liquidity Score", version:2, minimumCoverage:.7, description:"U.S. monetary liquidity based on money growth and major Federal Reserve and Treasury liquidity channels.", bands:commonBands.liquidity, factors:[
    {key:"m2_yoy",indicator:"M2 YoY growth",weight:15,center:2,scale:5,positiveDirection:1,explanation:"Faster M2 growth supports system liquidity."},
    {key:"m2_3m",indicator:"M2 three-month change",weight:10,center:0,scale:2,positiveDirection:1,explanation:"Positive short-term M2 momentum supports liquidity."},
    {key:"fed_assets_3m",indicator:"Fed balance sheet three-month change",weight:9,center:0,scale:2,positiveDirection:1,explanation:"Balance-sheet expansion adds monetary liquidity."},
    {key:"tga_1m_billions",indicator:"Treasury General Account one-month change",weight:8,center:0,scale:100,positiveDirection:-1,explanation:"A falling TGA generally releases cash into the banking system."},
    {key:"rrp_1m_billions",indicator:"Reverse repo one-month change",weight:8,center:0,scale:50,positiveDirection:-1,explanation:"A falling reverse-repo balance generally releases liquidity."},
  ]},
  inflation: { key:"inflation", label:"Inflation Score", version:2, minimumCoverage:.75, description:"Disinflation progress measured across headline, core, and near-term inflation momentum.", bands:commonBands.inflation, factors:[
    {key:"cpi_yoy",indicator:"Headline CPI YoY",weight:12,center:4,scale:2,positiveDirection:-1,explanation:"Headline inflation closer to 2% improves the inflation score."},
    {key:"core_cpi_yoy",indicator:"Core CPI YoY",weight:13,center:4,scale:2,positiveDirection:-1,explanation:"Lower core CPI signals broader disinflation."},
    {key:"core_pce_yoy",indicator:"Core PCE YoY",weight:13,center:4,scale:2,positiveDirection:-1,explanation:"Lower core PCE moves inflation toward the Federal Reserve target."},
    {key:"cpi_3m_annualized",indicator:"CPI three-month annualized",weight:7,center:3,scale:2,positiveDirection:-1,explanation:"Lower recent annualized momentum indicates cooling inflation."},
    {key:"core_cpi_3m_annualized",indicator:"Core CPI three-month annualized",weight:5,center:3,scale:2,positiveDirection:-1,explanation:"Lower recent core momentum strengthens disinflation confidence."},
  ]},
  labor: { key:"labor", label:"Labor Score", version:2, minimumCoverage:.75, description:"Labor resilience based on unemployment level and change, payroll creation, and jobless claims.", bands:commonBands.labor, factors:[
    {key:"unemployment",indicator:"Unemployment rate",weight:13,center:5.5,scale:2,positiveDirection:-1,explanation:"Lower unemployment indicates a stronger labor market."},
    {key:"unemployment_3m",indicator:"Unemployment three-month change",weight:14,center:0,scale:.5,positiveDirection:-1,explanation:"A rising unemployment rate weakens labor conditions."},
    {key:"payroll_growth",indicator:"Monthly payroll growth",weight:14,center:100,scale:200,positiveDirection:1,explanation:"Payroll growth above 100,000 supports labor resilience."},
    {key:"claims_3m_pct",indicator:"Initial claims three-month change",weight:9,center:0,scale:10,positiveDirection:-1,explanation:"Rising initial claims indicate increasing labor stress."},
  ]},
  housing: { key:"housing", label:"Housing Tide", version:2, minimumCoverage:.75, description:"Housing conditions based on financing costs and official construction activity.", bands:commonBands.housing, factors:[
    {key:"mortgage_rate",indicator:"30-year mortgage rate",weight:14,center:7.5,scale:2,positiveDirection:-1,explanation:"Lower mortgage rates improve financing conditions."},
    {key:"mortgage_3m",indicator:"Mortgage-rate three-month change",weight:11,center:0,scale:.75,positiveDirection:-1,explanation:"Falling mortgage rates improve near-term housing conditions."},
    {key:"starts_3m_pct",indicator:"Housing starts three-month change",weight:10,center:0,scale:10,positiveDirection:1,explanation:"Rising housing starts signal improving construction demand."},
    {key:"permits_3m_pct",indicator:"Building permits three-month change",weight:8,center:0,scale:10,positiveDirection:1,explanation:"Rising permits support future construction activity."},
    {key:"starts_yoy_pct",indicator:"Housing starts YoY",weight:7,center:0,scale:15,positiveDirection:1,explanation:"Positive annual starts growth improves housing momentum."},
  ]},
  risk: { key:"risk", label:"Risk Appetite Score", version:2, minimumCoverage:.75, description:"Cross-asset risk appetite based on equities, volatility, credit spreads, the broad dollar, and copper.", bands:commonBands.risk, factors:[
    {key:"sp500_3m",indicator:"S&P 500 three-month return",weight:10,center:0,scale:15,positiveDirection:1,explanation:"Rising large-cap equities support risk appetite."},
    {key:"nasdaq_3m",indicator:"Nasdaq three-month return",weight:8,center:0,scale:18,positiveDirection:1,explanation:"Positive technology-market momentum supports risk appetite."},
    {key:"vix_level",indicator:"VIX level",weight:10,center:25,scale:12,positiveDirection:-1,explanation:"Lower implied equity volatility supports risk appetite."},
    {key:"vix_3m",indicator:"VIX three-month change",weight:5,center:0,scale:10,positiveDirection:-1,explanation:"Falling volatility improves the risk backdrop."},
    {key:"hy_spread",indicator:"High-yield credit spread",weight:9,center:4,scale:2,positiveDirection:-1,explanation:"Tighter high-yield spreads indicate lower credit stress."},
    {key:"dollar_3m",indicator:"Broad dollar three-month change",weight:4,center:0,scale:5,positiveDirection:-1,explanation:"A softer broad dollar supports global financial liquidity."},
    {key:"copper_3m",indicator:"Copper three-month change",weight:4,center:0,scale:15,positiveDirection:1,explanation:"Rising copper can indicate improving cyclical demand."},
  ]},
  financial: { key:"financial", label:"Financial Conditions Score", version:2, minimumCoverage:.75, description:"The cost and availability of capital based on rates, real yields, volatility, credit, and the broad dollar.", bands:commonBands.financial, factors:[
    {key:"two_year_3m",indicator:"2-year Treasury three-month change",weight:8,center:0,scale:1,positiveDirection:-1,explanation:"Falling short-term yields ease the cost of money."},
    {key:"ten_year_3m",indicator:"10-year Treasury three-month change",weight:5,center:0,scale:1,positiveDirection:-1,explanation:"Falling long-term yields ease financing conditions."},
    {key:"real_yield_level",indicator:"10-year real yield",weight:10,center:2.5,scale:1.5,positiveDirection:-1,explanation:"Lower real yields reduce the hurdle rate for risk assets."},
    {key:"real_yield_3m",indicator:"Real-yield three-month change",weight:8,center:0,scale:.75,positiveDirection:-1,explanation:"Falling real yields signal easing financial conditions."},
    {key:"dollar_3m",indicator:"Broad dollar three-month change",weight:7,center:0,scale:5,positiveDirection:-1,explanation:"A softer dollar eases global dollar funding conditions."},
    {key:"vix_level",indicator:"VIX level",weight:7,center:25,scale:12,positiveDirection:-1,explanation:"Lower equity volatility supports easier market conditions."},
    {key:"hy_spread",indicator:"High-yield credit spread",weight:5,center:4,scale:2,positiveDirection:-1,explanation:"Tighter credit spreads indicate easier corporate financing."},
  ]},
  "btc-opportunity": { key:"btc-opportunity", label:"BTC Opportunity", version:2, minimumCoverage:.75, description:"Bitcoin conditions based on observable macro liquidity, financial conditions, crypto liquidity, momentum, and valuation.", bands:commonBands.btcOpportunity, factors:[
    {key:"m2_yoy",indicator:"M2 growth",weight:7,center:2,scale:5,positiveDirection:1,explanation:"Faster annual M2 growth supports broad monetary liquidity."},
    {key:"real_yield_level",indicator:"Real yield",weight:7,center:2.5,scale:1.5,positiveDirection:-1,explanation:"Lower real yields reduce the opportunity cost of holding Bitcoin."},
    {key:"real_yield_3m",indicator:"Real-yield trend",weight:7,center:0,scale:.75,positiveDirection:-1,explanation:"Falling real yields improve financial conditions for scarce assets."},
    {key:"dollar_3m",indicator:"U.S. dollar",weight:6,center:0,scale:5,positiveDirection:-1,explanation:"A softer broad dollar supports global dollar liquidity."},
    {key:"stablecoin_3m",indicator:"Stablecoin liquidity",weight:8,center:0,scale:10,positiveDirection:1,explanation:"Growth in core stablecoin market value expands crypto-native liquidity."},
    {key:"btc_momentum_3m",indicator:"BTC momentum",weight:8,center:0,scale:40,positiveDirection:1,explanation:"Positive 90-day price momentum supports the opportunity backdrop."},
    {key:"mvrv",indicator:"MVRV valuation",weight:7,center:2.5,scale:2,positiveDirection:-1,explanation:"Lower MVRV indicates a less demanding market valuation."},
  ]},
  "economic-tide": {key:"economic-tide",label:"Economic Tide Score",version:1,minimumCoverage:.8,description:"The broad environment synthesized from six explainable component scores.",bands:commonBands.economicTide,factors:[
    {key:"liquidity",indicator:"Liquidity",weight:10,center:50,scale:50,positiveDirection:1,explanation:"Expanding liquidity supports the broad economic and market environment."},
    {key:"inflation",indicator:"Inflation",weight:7,center:50,scale:50,positiveDirection:1,explanation:"Cooling inflation improves policy flexibility and purchasing-power conditions."},
    {key:"labor",indicator:"Labor",weight:8,center:50,scale:50,positiveDirection:1,explanation:"Labor resilience supports household income and demand."},
    {key:"housing",indicator:"Housing",weight:5,center:50,scale:50,positiveDirection:1,explanation:"Improving housing conditions support rate-sensitive activity."},
    {key:"risk",indicator:"Risk appetite",weight:12,center:50,scale:50,positiveDirection:1,explanation:"Constructive risk appetite indicates easier capital-market conditions."},
    {key:"financial",indicator:"Financial conditions",weight:8,center:50,scale:50,positiveDirection:1,explanation:"Easier financial conditions reduce the cost and improve the availability of capital."},
  ]},
} as const satisfies Record<string, CompositeScoreDefinition>;
