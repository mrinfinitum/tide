// Plain-English notes for each Economy card: what it measures, why it matters, how its colour is decided and who
// publishes it. The colour notes restate the rules in lib/data/dashboard (live-overlays.ts for the core cards,
// series-catalog.ts and series-metrics.ts for the rest, stablecoins/m2-share.ts); indicator-guide.test.ts holds
// them to those specs. Text only: nothing here is a value or a calculation.

export interface IndicatorGuide {
  measures:string;
  why:string;
  colour:string;
  publisher:string;
  cadence:string;
  /** The series the card reads, for a link to its official data page. */
  series?:{label:string;href:string};
}

const fred=(symbol:string)=>({label:`FRED ${symbol}`,href:`https://fred.stlouisfed.org/series/${symbol}`});

const INFLATION_COLOUR="Improving when the yearly rate is cooling, weakening when it is accelerating, steady when it is holding.";
const STEADY_COLOUR="Always steady: a bigger or smaller number here is neither good nor bad on its own.";
const up=(window:string)=>`Improving when it rose over ${window}, weakening when it fell.`;
const down=(window:string)=>`Improving when it fell over ${window}, weakening when it rose.`;

export const ECONOMY_GUIDE:Readonly<Record<string,IndicatorGuide>>={
  // Inflation
  "cpi":{measures:"How much the prices households pay rose over the past year, across a basket of goods and services.",why:"The best-known inflation number. It drives cost-of-living adjustments and how people feel about prices.",colour:INFLATION_COLOUR,publisher:"Bureau of Labor Statistics",cadence:"Monthly",series:fred("CPIAUCSL")},
  "core-cpi":{measures:"Consumer price inflation leaving out food and energy, whose prices swing the most.",why:"Shows the underlying trend in prices once the most volatile parts are set aside.",colour:INFLATION_COLOUR,publisher:"Bureau of Labor Statistics",cadence:"Monthly",series:fred("CPILFESL")},
  "pce":{measures:"Inflation in everything households buy or is bought for them, including health care paid by insurers.",why:"The measure the Federal Reserve's 2% inflation target is written in.",colour:INFLATION_COLOUR,publisher:"Bureau of Economic Analysis",cadence:"Monthly",series:fred("PCEPI")},
  "core-pce":{measures:"PCE inflation leaving out food and energy.",why:"The Federal Reserve watches it most closely when deciding interest rates.",colour:INFLATION_COLOUR,publisher:"Bureau of Economic Analysis",cadence:"Monthly",series:fred("PCEPILFE")},
  "breakeven":{measures:"The average inflation rate over the next five years that bond prices imply: the gap between ordinary and inflation-protected Treasury yields.",why:"Shows what investors expect inflation to be, before it shows up in prices.",colour:STEADY_COLOUR,publisher:"Federal Reserve Bank of St. Louis, from Treasury yields",cadence:"Daily",series:fred("T5YIE")},
  // Labor
  "unrate":{measures:"The share of people who want a job and are looking for one but don't have one.",why:"The headline sign of how hard it is to find work. AI that displaced workers faster than new jobs appeared would push it up.",colour:down("three months"),publisher:"Bureau of Labor Statistics",cadence:"Monthly",series:fred("UNRATE")},
  "payrolls":{measures:"How many jobs employers added or cut last month, outside farming.",why:"The most-watched monthly reading of whether the job market is growing.",colour:"Improving when jobs were added last month, weakening when jobs were lost.",publisher:"Bureau of Labor Statistics",cadence:"Monthly",series:fred("PAYEMS")},
  "claims":{measures:"How many people filed a new claim for unemployment benefits in the latest week.",why:"The quickest sign of layoffs: it comes out every week, long before the monthly jobs report.",colour:down("three months"),publisher:"US Department of Labor",cadence:"Weekly",series:fred("ICSA")},
  "jolts":{measures:"How many jobs employers were trying to fill on the last day of the month.",why:"Shows employers' demand for workers. Fewer openings often come before slower hiring.",colour:up("three months"),publisher:"Bureau of Labor Statistics",cadence:"Monthly, about two months behind",series:fred("JTSJOL")},
  // Growth
  "gdp":{measures:"The value of everything the US produced in the latest quarter, after inflation, as a yearly growth rate.",why:"The broadest measure of whether the economy is growing or shrinking.",colour:"Improving when the economy grew in the latest quarter, weakening when it shrank.",publisher:"Bureau of Economic Analysis",cadence:"Quarterly",series:fred("GDPC1")},
  "philly":{measures:"A monthly survey of factories in the Philadelphia region: the share reporting more activity minus the share reporting less.",why:"One of the first readings of each month on how manufacturing is doing.",colour:up("the past month"),publisher:"Federal Reserve Bank of Philadelphia",cadence:"Monthly",series:fred("GACDFSA066MSFRBPHI")},
  "industrial":{measures:"How much US factories, mines and utilities produced, compared with a year earlier.",why:"Tracks the physical side of the economy, which moves sooner than services.",colour:"Improving when output is higher than a year earlier, weakening when it is lower.",publisher:"Federal Reserve Board",cadence:"Monthly",series:fred("INDPRO")},
  // Rates
  "effr":{measures:"The interest rate banks charge each other to borrow overnight, which the Federal Reserve steers.",why:"The starting point for almost every other interest rate, from mortgages to credit cards.",colour:"Always steady: it reports where the Federal Reserve has set rates.",publisher:"Federal Reserve Bank of New York",cadence:"Daily",series:fred("EFFR")},
  "dgs2":{measures:"The yield on two-year US government debt.",why:"Shows where markets expect the Federal Reserve to take rates over the next two years.",colour:down("the past month"),publisher:"US Treasury, via the Federal Reserve",cadence:"Daily",series:fred("DGS2")},
  "dgs10":{measures:"The yield on ten-year US government debt.",why:"Sets the tone for long-term borrowing costs such as mortgages and company loans.",colour:down("the past month"),publisher:"US Treasury, via the Federal Reserve",cadence:"Daily",series:fred("DGS10")},
  "curve":{measures:"The ten-year yield minus the two-year yield, in basis points (hundredths of a percentage point).",why:"When short-term rates rise above long-term ones (an inverted curve), a recession has often followed.",colour:"Steady while the curve is positive, weakening when it is inverted.",publisher:"Computed here from the ten-year (FRED DGS10) and two-year (FRED DGS2) Treasury yields",cadence:"Daily"},
  // Consumer
  "spending":{measures:"How much households spent compared with a year earlier, after inflation.",why:"Consumer spending is about two-thirds of the US economy.",colour:"Improving when spending is higher than a year earlier, weakening when it is lower.",publisher:"Bureau of Economic Analysis",cadence:"Monthly",series:fred("PCEC96")},
  "sentiment":{measures:"A monthly survey of how people feel about their finances and the economy.",why:"How people feel shapes what they spend, and it can turn before spending does.",colour:up("the past month"),publisher:"University of Michigan",cadence:"Monthly",series:fred("UMCSENT")},
  "delinquency":{measures:"The share of credit card balances at least 30 days past due at US banks.",why:"An early sign that households are under financial strain.",colour:down("the past year"),publisher:"Federal Reserve Board",cadence:"Quarterly",series:fred("DRCCLACBS")},
  // AI in the economy
  "productivity":{measures:"How much the economy produces for each hour worked, outside farming, as a yearly growth rate.",why:"If AI is making workers more productive, this is where it should show, over several quarters, not one.",colour:"Improving when the growth rate rose from the prior quarter, weakening when it fell.",publisher:"Bureau of Labor Statistics",cadence:"Quarterly",series:fred("PRS85006092")},
  "info-jobs":{measures:"Jobs in publishing, software, telecoms and data services.",why:"Among the work AI tools reach first. Falling jobs while output held up would suggest replacement.",colour:up("the past year"),publisher:"Bureau of Labor Statistics",cadence:"Monthly",series:fred("USINFO")},
  "design-jobs":{measures:"Jobs at IT services and custom software firms.",why:"Coding is one of the tasks AI tools are best at, so this is one of the first places it could cut or change jobs.",colour:up("the past year"),publisher:"Bureau of Labor Statistics",cadence:"Monthly",series:fred("CES6054150001")},
  "hosting-jobs":{measures:"Jobs at data-centre, hosting and data-processing firms.",why:"The AI buildout runs on data centres; if it reached the wider economy, these jobs would grow.",colour:up("the past year"),publisher:"Bureau of Labor Statistics",cadence:"Monthly",series:fred("CES5051800001")},
  "power-cpi":{measures:"How much household electricity prices rose over the past year, from the consumer price index.",why:"Data centres use a lot of power. If their demand pushed up prices, households would see it here.",colour:"Weakening when prices are higher than a year earlier, improving when they are lower.",publisher:"Bureau of Labor Statistics",cadence:"Monthly",series:fred("CUSR0000SEHF01")},
  // Money and liquidity
  "m2":{measures:"Cash, checking and savings deposits and money-market funds held by the public, compared with a year earlier.",why:"A broad measure of how much money is in the economy. Fast growth can feed spending and prices.",colour:STEADY_COLOUR,publisher:"Federal Reserve Board",cadence:"Monthly",series:fred("M2SL")},
  "walcl":{measures:"Everything the Federal Reserve owns, mostly government bonds and mortgage securities.",why:"When the Fed buys bonds, it adds money to the financial system; when it lets them run off, it takes money out.",colour:STEADY_COLOUR,publisher:"Federal Reserve Board",cadence:"Weekly",series:fred("WALCL")},
  "rrp":{measures:"Cash that money-market funds and others leave at the Federal Reserve overnight.",why:"Money parked here isn't in markets. A falling balance releases it back into the financial system.",colour:STEADY_COLOUR,publisher:"Federal Reserve Bank of New York",cadence:"Daily",series:fred("RRPONTSYD")},
  "tga":{measures:"The US government's own bank account at the Federal Reserve.",why:"When the Treasury builds up cash here, it drains money from banks; when it spends it down, money flows back.",colour:STEADY_COLOUR,publisher:"Federal Reserve Board",cadence:"Weekly",series:fred("WTREGEN")},
  "stablecoin-m2":{measures:"The supply of the three largest dollar stablecoins, as a share of M2.",why:"Shows how large digital dollars have become next to ordinary money. Stablecoins are not counted in M2; this only compares sizes.",colour:STEADY_COLOUR,publisher:"Coin Metrics (stablecoin supply) and the Federal Reserve Board (M2)",cadence:"Monthly"},
  // Housing
  "mortgage30":{measures:"The average rate on a new 30-year fixed-rate mortgage.",why:"The main cost of buying a home with a loan, and a big part of whether people can afford to move.",colour:down("three months"),publisher:"Freddie Mac",cadence:"Weekly",series:fred("MORTGAGE30US")},
  "starts":{measures:"How many new homes builders began, at a yearly rate.",why:"Building homes takes a lot of jobs and materials, so it shows where the economy is heading.",colour:up("three months"),publisher:"US Census Bureau and HUD",cadence:"Monthly",series:fred("HOUST")},
  "permits":{measures:"How many permits were issued for new homes, at a yearly rate.",why:"Builders need a permit first, so this leads housing starts by a month or two.",colour:up("three months"),publisher:"US Census Bureau and HUD",cadence:"Monthly",series:fred("PERMIT")},
};
