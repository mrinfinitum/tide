import type {Citation} from "@/lib/sources/citations";
import type {Deal,DealCompany} from "./circular-deals";

// The deals, checked on 2026-12-27 against the companies' own announcements and SEC filings (read in full on EDGAR),
// with news reports only where a company did not publish. Amounts are as announced or filed. Left out because they
// could not be confirmed: Nvidia's stake in xAI, the reported $300B value of OpenAI's Oracle contract (kept only as a
// note), the dollar value of OpenAI's Broadcom chips, Anthropic's Google TPU spending, and OpenAI's earlier 2025
// CoreWeave orders (only the September 2025 order is in CoreWeave's latest filing).
export const DEALS_CHECKED_AT="2026-12-27";

const SEC="https://www.sec.gov/Archives/edgar/data";
const S={
  nvidiaLoi:{name:"Nvidia",url:"https://nvidianews.nvidia.com/news/openai-and-nvidia-announce-strategic-partnership-to-deploy-10gw-of-nvidia-systems",publishedAt:"2025-09-22",primary:true},
  fortuneHuang:{name:"Fortune",url:"https://fortune.com/2026/02/02/jensen-huang-nvidia-ceo-on-openai-investment-never-a-commitment/",publishedAt:"2026-02-02"},
  openaiRound:{name:"OpenAI",url:"https://openai.com/index/scaling-ai-for-everyone/",publishedAt:"2026-02-27",primary:true},
  openaiClosed:{name:"OpenAI",url:"https://openai.com/index/accelerating-the-next-phase-ai/",publishedAt:"2026-03-31",primary:true},
  nvidiaQ2:{name:"Nvidia 10-Q",url:`${SEC}/1045810/000104581026000075/nvda-20260726.htm`,publishedAt:"2026-08-26",primary:true},
  nvidiaQ3:{name:"Nvidia 10-Q",url:`${SEC}/1045810/000104581026000101/nvda-20261025.htm`,publishedAt:"2026-12-09",primary:true},
  nvidiaQ1:{name:"Nvidia 10-Q",url:`${SEC}/1045810/000104581026000052/nvda-20260426.htm`,publishedAt:"2026-05-20",primary:true},
  amazonOpenai:{name:"Amazon",url:"https://press.aboutamazon.com/2026/2/openai-and-amazon-announce-strategic-partnership",publishedAt:"2026-02-27",primary:true},
  openaiOracle:{name:"OpenAI",url:"https://openai.com/index/stargate-advances-with-partnership-with-oracle/",publishedAt:"2025-07-22",primary:true},
  oracleQ2:{name:"Oracle 10-Q",url:`${SEC}/1341439/000119312526497485/orcl-20261130.htm`,publishedAt:"2026-12-15",primary:true},
  amdQ3:{name:"AMD 10-Q",url:`${SEC}/2488/000000248826000191/amd-20260926.htm`,publishedAt:"2026-11-04",primary:true},
  nvidiaCoreweave:{name:"Nvidia",url:"https://nvidianews.nvidia.com/news/nvidia-and-coreweave-strengthen-collaboration-to-accelerate-buildout-of-ai-factories",publishedAt:"2026-01-26",primary:true},
  coreweaveQ3:{name:"CoreWeave 10-Q",url:`${SEC}/1769628/000176962826000465/crwv-20260930.htm`,publishedAt:"2026-11-12",primary:true},
  coreweave8k:{name:"CoreWeave 8-K",url:`${SEC}/1769628/000176962825000047/crwv-20250909.htm`,publishedAt:"2025-09-15",primary:true},
  msOpenai2025:{name:"Microsoft",url:"https://blogs.microsoft.com/blog/2025/10/28/the-next-chapter-of-the-microsoft-openai-partnership/",publishedAt:"2025-10-28",primary:true},
  msOpenai2026:{name:"Microsoft",url:"https://blogs.microsoft.com/blog/2026/04/27/the-next-phase-of-the-microsoft-openai-partnership/",publishedAt:"2026-04-27",primary:true},
  msAnthropic:{name:"Microsoft",url:"https://blogs.microsoft.com/blog/2025/11/18/microsoft-nvidia-and-anthropic-announce-strategic-partnerships/",publishedAt:"2025-11-18",primary:true},
  anthropicMs:{name:"Anthropic",url:"https://www.anthropic.com/news/microsoft-nvidia-anthropic-announce-strategic-partnerships",publishedAt:"2025-11-18",primary:true},
  anthropic424b4:{name:"Anthropic prospectus",url:`${SEC}/2130357/000162828026074944/anthropicpbc-424b4.htm`,publishedAt:"2026-11-19",primary:true},
  anthropic8k:{name:"Anthropic 8-K",url:`${SEC}/2130357/000162828026075973/ant-20261119.htm`,publishedAt:"2026-11-25",primary:true},
  anthropicAmazon:{name:"Anthropic",url:"https://www.anthropic.com/news/anthropic-amazon-compute",publishedAt:"2026-04-20",primary:true},
} satisfies Record<string,Citation>;

export const DEAL_COMPANIES:readonly DealCompany[]=[
  {key:"nvidia",name:"Nvidia",role:"Chips"},
  {key:"openai",name:"OpenAI",role:"AI lab"},
  {key:"microsoft",name:"Microsoft",role:"Cloud"},
  {key:"oracle",name:"Oracle",role:"Cloud"},
  {key:"coreweave",name:"CoreWeave",role:"Neocloud"},
  {key:"meta",name:"Meta",role:"AI lab"},
  {key:"amd",name:"AMD",role:"Chips"},
  {key:"anthropic",name:"Anthropic",role:"AI lab"},
  {key:"google",name:"Google",role:"Cloud"},
  {key:"amazon",name:"Amazon",role:"Cloud"},
  {key:"broadcom",name:"Broadcom",role:"Chips"},
  {key:"micron",name:"Micron",role:"Chips"},
  {key:"tsmc",name:"TSMC",role:"Chips"},
];

/** The suppliers and clouds on the outer ring, clockwise from the top, and the AI labs in the middle near the companies
 *  they deal with most: OpenAI by Microsoft, Oracle and CoreWeave; Anthropic by Google and Amazon; Meta by AMD. */
export const RING_COMPANIES=["nvidia","microsoft","oracle","coreweave","amd","google","amazon"] as const;
export const HUB_COMPANIES=[{key:"openai",angle:-20},{key:"anthropic",angle:200},{key:"meta",angle:90}] as const;

const deal=(d:Omit<Deal,"binding"|"confirmation">&Partial<Pick<Deal,"binding"|"confirmation">>):Deal=>({binding:true,confirmation:"reported",...d});

export const DEALS:readonly Deal[]=[
  // Nvidia and OpenAI
  deal({id:"nvidia-openai-loi",from:"nvidia",to:"openai",kind:"investment",what:"Equity, as each gigawatt of Nvidia systems is deployed",amountUsd:100e9,upTo:true,announced:"2025-09-22",binding:false,
    status:"Letter of intent only; never signed",note:"Nvidia's CEO later said it was never a commitment. Nvidia invested $30B in OpenAI's 2026 round instead (below).",sources:[S.nvidiaLoi,S.fortuneHuang]}),
  deal({id:"nvidia-openai-equity",from:"nvidia",to:"openai",kind:"investment",what:"Equity in OpenAI's 2026 round",amountUsd:30e9,upTo:false,announced:"2026-02-27",
    status:"Committed; the $122B round closed Mar 31, 2026",sources:[S.openaiRound,S.openaiClosed]}),
  deal({id:"openai-nvidia-systems",from:"openai",to:"nvidia",kind:"spending",what:"3 GW of inference and 2 GW of training on Nvidia Vera Rubin",amountUsd:null,upTo:false,announced:"2026-02-27",
    status:"Committed alongside the round; value not disclosed",sources:[S.openaiRound]}),
  deal({id:"nvidia-openai-guarantee",from:"nvidia",to:"openai",kind:"investment",what:"Guarantee of OpenAI's Ohio data-center leases, through SB Energy",amountUsd:105e9,upTo:true,horizon:"20-year leases, built in phases",announced:"2026-08-17",
    status:"No payments made; each guarantee starts with its lease",note:"Covers about 4.25 GW. In return the site hosts only Nvidia AI infrastructure. Nvidia's guarantees total $118B.",sources:[S.nvidiaQ2,S.nvidiaQ3]}),
  // Amazon and OpenAI
  deal({id:"amazon-openai-equity",from:"amazon",to:"openai",kind:"investment",what:"Equity: $15B first, $35B more when conditions are met",amountUsd:50e9,upTo:true,announced:"2026-02-27",
    status:"$15B committed; $35B conditional",sources:[S.amazonOpenai,S.openaiRound]}),
  deal({id:"openai-aws",from:"openai",to:"amazon",kind:"spending",what:"AWS cloud: the $38B agreement of Nov 2025, expanded by $100B",amountUsd:138e9,upTo:false,horizon:"8 years for the $100B",announced:"2026-02-27",
    status:"Agreed",sources:[S.amazonOpenai]}),
  // Oracle
  deal({id:"openai-oracle",from:"openai",to:"oracle",kind:"spending",what:"4.5 GW of Stargate data-center capacity",amountUsd:null,upTo:false,announced:"2025-07-22",
    status:"Agreed; value not confirmed by either company",note:"A $300B value was reported but never confirmed. Oracle's contracted backlog reached $638B by Nov 30, 2026, up from $523B a year earlier; Oracle does not name customers.",sources:[S.openaiOracle,S.oracleQ2]}),
  // AMD's warrants
  deal({id:"amd-openai-warrants",from:"amd",to:"openai",kind:"investment",what:"Warrants for up to 160M AMD shares at $0.01, vesting as OpenAI buys AMD GPUs",amountUsd:null,upTo:true,horizon:"5 years",announced:"2025-10",
    status:"No shares vested as of Sep 26, 2026",sources:[S.amdQ3]}),
  deal({id:"openai-amd",from:"openai",to:"amd",kind:"spending",what:"AMD GPUs, in purchase milestones that vest the warrants",amountUsd:null,upTo:false,announced:"2025-10",
    status:"Milestones not yet met as of Sep 26, 2026",sources:[S.amdQ3]}),
  deal({id:"amd-meta-warrants",from:"amd",to:"meta",kind:"investment",what:"Warrants for up to 160M AMD shares at $0.01, on the same terms",amountUsd:null,upTo:true,announced:"2026-02",
    status:"No shares vested as of Sep 26, 2026",sources:[S.amdQ3]}),
  deal({id:"meta-amd",from:"meta",to:"amd",kind:"spending",what:"AMD GPUs, in purchase milestones that vest the warrants",amountUsd:null,upTo:false,announced:"2026-02",
    status:"Milestones not yet met as of Sep 26, 2026",sources:[S.amdQ3]}),
  // CoreWeave
  deal({id:"nvidia-coreweave-equity",from:"nvidia",to:"coreweave",kind:"investment",what:"Equity: about 23M shares at $87.20",amountUsd:2e9,upTo:false,announced:"2026-01-26",
    status:"Closed",sources:[S.nvidiaCoreweave,S.coreweaveQ3]}),
  deal({id:"nvidia-coreweave-backstop",from:"nvidia",to:"coreweave",kind:"investment",what:"Backstop: Nvidia buys any cloud capacity CoreWeave can't sell",amountUsd:6.3e9,upTo:false,horizon:"to Apr 13, 2032",announced:"2025-09-09",
    status:"Active; $6.3B is the initial value",sources:[S.coreweave8k]}),
  deal({id:"coreweave-nvidia",from:"coreweave",to:"nvidia",kind:"spending",what:"Nvidia GPUs: all the GPUs in CoreWeave's data centers",amountUsd:null,upTo:false,announced:"2026-11-12",
    status:"Stated in CoreWeave's Nov 2026 filing; amount not disclosed",sources:[S.coreweaveQ3]}),
  deal({id:"openai-coreweave",from:"openai",to:"coreweave",kind:"spending",what:"CoreWeave cloud, September 2025 order",amountUsd:6.5e9,upTo:true,horizon:"to May 31, 2031",announced:"2025-09",
    status:"Active",sources:[S.coreweaveQ3]}),
  deal({id:"meta-coreweave",from:"meta",to:"coreweave",kind:"spending",what:"CoreWeave cloud capacity",amountUsd:21e9,upTo:true,horizon:"to Dec 20, 2032",announced:"2026-03",
    status:"Active",sources:[S.coreweaveQ3]}),
  // Microsoft and OpenAI
  deal({id:"microsoft-openai-stake",from:"microsoft",to:"openai",kind:"investment",what:"About 27% stake, valued at about $135B in Oct 2025",amountUsd:null,upTo:false,announced:"2025-10-28",
    status:"Held",note:"The figure is the stake's value, not money paid in, so it is not counted in the totals.",sources:[S.msOpenai2025]}),
  deal({id:"openai-azure",from:"openai",to:"microsoft",kind:"spending",what:"Azure cloud, an incremental $250B",amountUsd:250e9,upTo:false,announced:"2025-10-28",
    status:"Contracted; the Apr 2026 amendment caps OpenAI's revenue-share payments and does not restate it",sources:[S.msOpenai2025,S.msOpenai2026]}),
  // Anthropic
  deal({id:"anthropic-azure",from:"anthropic",to:"microsoft",kind:"spending",what:"Azure compute",amountUsd:30e9,upTo:false,announced:"2025-11-18",status:"Committed",sources:[S.msAnthropic,S.anthropicMs]}),
  deal({id:"anthropic-nvidia",from:"anthropic",to:"nvidia",kind:"spending",what:"Up to 1 GW of Nvidia Grace Blackwell and Vera Rubin systems",amountUsd:null,upTo:true,announced:"2025-11-18",status:"Committed; value not disclosed",sources:[S.msAnthropic,S.anthropicMs]}),
  deal({id:"nvidia-anthropic-2025",from:"nvidia",to:"anthropic",kind:"investment",what:"Equity",amountUsd:10e9,upTo:true,announced:"2025-11-18",status:"Committed",sources:[S.msAnthropic,S.anthropicMs]}),
  deal({id:"microsoft-anthropic-2025",from:"microsoft",to:"anthropic",kind:"investment",what:"Equity",amountUsd:5e9,upTo:true,announced:"2025-11-18",status:"Committed",sources:[S.msAnthropic,S.anthropicMs]}),
  deal({id:"amazon-anthropic",from:"amazon",to:"anthropic",kind:"investment",what:"Equity: $5B now, up to $20B more",amountUsd:25e9,upTo:true,announced:"2026-04-20",status:"$5B invested; the rest tied to milestones",sources:[S.anthropicAmazon]}),
  deal({id:"anthropic-aws",from:"anthropic",to:"amazon",kind:"spending",what:"AWS technologies, more than $100B",amountUsd:100e9,upTo:false,horizon:"10 years",announced:"2026-04-20",status:"Committed",sources:[S.anthropicAmazon]}),
  // Anthropic's IPO: chip makers and clouds bought shares at the offering price.
  ...([["google",10e9],["nvidia",10e9],["amd",2.5e9],["broadcom",1e9],["micron",1e9],["microsoft",1e9],["tsmc",0.5e9]] as const).map(([from,amountUsd])=>deal({
    id:`${from}-anthropic-ipo`,from,to:"anthropic",kind:"investment",what:"Shares bought at Anthropic's IPO price, $83",amountUsd,upTo:false,announced:"2026-11-18",status:"Closed Nov 20, 2026",sources:[S.anthropic424b4,S.anthropic8k]})),
];

// Framing figures for the charts, from primary filings.
export const NVIDIA_TOP_CUSTOMERS={
  note:"Share of Nvidia's revenue from each direct customer at 10% or more, as its filings disclose them unnamed. Smaller customers are not itemised.",
  quarters:[
    {label:"Jul–Oct 2025",shares:[22,15,13,11],source:S.nvidiaQ3},
    {label:"Feb–Apr 2026",shares:[21,17,16],source:S.nvidiaQ1},
    {label:"May–Jul 2026",shares:[16],source:S.nvidiaQ2},
    {label:"Aug–Oct 2026",shares:[14,11,11],source:S.nvidiaQ3},
  ],
} as const;

export const NVIDIA_AS_INVESTOR={
  equityPurchases:{nineMonths2026:58.1e9,nineMonths2025:4.952e9,source:S.nvidiaQ3},
  guarantees:{total:118e9,sbEnergy:105e9,source:S.nvidiaQ3},
} as const;

export const ANTHROPIC_COMMITMENTS={commitments:313.8e9,asOf:"2026-09-30",revenue9m:33.2e9,revenue2025:4.6e9,source:S.anthropic424b4} as const;

export interface Warning{who:string;what:string;quote?:string;quoteBy?:string;source:Citation}
export const CIRCULARITY_WARNINGS:readonly Warning[]=[
  {who:"International Monetary Fund",what:"Reviewed 14 such deals since 2023: about $300B of equity and $650B of debt, exchanged for $1.4T of future revenue commitments.",
    source:{name:"IMF blog",url:"https://www.imf.org/en/Blogs/Articles/2026/10/12/global-financial-markets-face-rising-risks-from-ai-bond-yields-and-cyberattacks",publishedAt:"2026-10-13",primary:true}},
  {who:"Bank of England",what:"Expects hyperscaler bond issuance to pass $305B in 2026.",quote:"increasingly complex, circular and opaque",
    source:{name:"Financial Stability Report",url:"https://www.bankofengland.co.uk/financial-stability-report/2026/november-2026",publishedAt:"2026-11-26",primary:true}},
  {who:"CNBC count",what:"Nvidia invested at least $70B across 148 funding rounds in 2026.",quote:"Most of Nvidia's investments return to the company as orders.",quoteBy:"Nick Patience, Futurum analyst",
    source:{name:"CNBC",url:"https://www.cnbc.com/2026/12/23/nvidia-investment-spree-2026.html",publishedAt:"2026-12-23"}},
];
