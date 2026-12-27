// Are data centers raising household power bills? The evidence on both sides, each item with its publisher, date and
// link, as read on the date below. Figures and quoted words are as the source prints them; anything else is our plain
// summary of that source. A claim we could not confirm in a primary document is left out rather than softened:
// the IEA's worldwide totals are absent because its pages could not be read, not because they were checked.

export const EVIDENCE_CHECKED_AT="2026-12-27";

export interface Citation{publisher:string;title:string;date:string;url:string}
export interface Finding{id:string;figure?:string;text:string;quote?:string;source:Citation}

const LBNL_RETAIL:Citation={publisher:"Lawrence Berkeley National Laboratory and The Brattle Group",title:"Retail Electricity Price Trends and Drivers: Data Update, 2026 edition",date:"2026-07",url:"https://eta-publications.lbl.gov/sites/default/files/2026-07/retail_price_trends_2026_edition_julyupdate.pdf"};
const IMM_SEPT:Citation={publisher:"Monitoring Analytics, PJM's independent market monitor",title:"Market Monitor Report to the PJM Members Committee",date:"2026-09-28",url:"https://www.pjm.com/-/media/DotCom/committees-groups/committees/mc/2026/20260928-web/item-02---market-monitoring-report---presentation.pdf"};
const PJM_DEC:Citation={publisher:"PJM Interconnection",title:"2029/2030 capacity auction news release",date:"2026-12-22",url:"https://www.pjm.com/-/media/DotCom/about-pjm/newsroom/2026-releases/20261222-pjm-capacity-auction-underscores-urgent-need-for-new-electricity-supply.pdf"};

/** How much power data centers use. */
export const DEMAND:readonly Finding[]=[
  {id:"us-2023",figure:"4.4%",text:"of US electricity went to data centers in 2023, 176 terawatthours. In 2018 it was about 1.9%.",
    source:{publisher:"Lawrence Berkeley National Laboratory, for the US Department of Energy",title:"2024 United States Data Center Energy Usage Report",date:"2024-12",url:"https://eta-publications.lbl.gov/sites/default/files/2024-12/us_data_center_energy_usage_report_lbnl-2001637.pdf"}},
  {id:"us-2024",figure:"4.7%",text:"in 2024, 192 terawatthours. The laboratory's central case puts 2030 at 649 terawatthours, 11.8% of US electricity, within a range of 9.5% to 15.3%.",
    source:{publisher:"Lawrence Berkeley National Laboratory",title:"United States Data Center Energy Usage Report: 2025 Update",date:"2026-06-18",url:"https://escholarship.org/uc/item/33m6w3x0"}},
  {id:"ireland",figure:"23%",text:"of Ireland's metered electricity went to data centers in 2025, up from 5% in 2015. All homes together used 28%.",
    source:{publisher:"Central Statistics Office, Ireland",title:"Data Centres Metered Electricity Consumption 2025",date:EVIDENCE_CHECKED_AT,url:"https://www.cso.ie/en/releasesandpublications/ep/p-dcmec/datacentresmeteredelectricityconsumption2025/keyfindings/"}},
  {id:"netherlands",figure:"5.0%",text:"of the Netherlands' electricity in 2025 (provisional), up from 4.6% in 2024. Only Ireland's share is higher in the EU.",
    source:{publisher:"Statistics Netherlands (CBS)",title:"Data centres consume 5 percent of the Netherlands' electricity",date:"2026-11-18",url:"https://www.cbs.nl/en-gb/news/2026/47/data-centres-consume-5-percent-of-the-netherlands-electricity"}},
];

export type Verdict="confirmed"|"not-supported"|"not-measured";
export const VERDICT_LABEL:Record<Verdict,string>={"confirmed":"Confirmed","not-supported":"Not supported","not-measured":"Not measured"};

/** The answer by place, each with the evidence it rests on. */
export const VERDICTS:readonly {place:string;verdict:Verdict;summary:string}[]=[
  {place:"PJM region: 13 Mid-Atlantic and Midwest states and DC",verdict:"confirmed",
    summary:"Data center demand is the main reason PJM's capacity auctions, which pay power plants to be available at peak, hit record prices, and those prices reached household bills from June 2025. Fuel and other costs rose too, so data centers are the biggest single driver named, not the only one."},
  {place:"The US as a whole, 2019 to 2025",verdict:"not-supported",
    summary:"Across states, faster demand growth went with lower prices after inflation, data center states included. For 2025's rises, researchers name fuel and wholesale power costs first, then local grid spending, new power plants, transmission, storm repairs and capacity prices."},
  {place:"Ireland, where data centers use the largest share",verdict:"not-measured",
    summary:"Data centers use almost a quarter of the power. The regulator says more large users spread grid costs over more demand; no official body has measured their effect on household bills."},
];

/** Evidence that data centers are raising bills. */
export const LINK_EVIDENCE:readonly Finding[]=[
  {id:"imm-2829",figure:"$6.3 billion",text:"added to the cost of PJM's 2028/29 capacity auction by counting existing and forecast data center load: 61.8% more than the auction would have cost without it.",
    quote:"data center load growth is the primary reason for recent and expected capacity market conditions",
    source:{publisher:"Monitoring Analytics, PJM's independent market monitor",title:"Analysis of the 2028/2029 RPM Base Residual Auction, Part A",date:"2026-10-30",url:"https://www.monitoringanalytics.com/reports/Reports/2026/IMM_Analysis_of_the_20282029_RPM_Base_Residual_Auction_Part_A_20261030.pdf"}},
  {id:"imm-wholesale",figure:"+9.0%",text:"on the total wholesale cost of power in PJM, January to August 2026: $10.10 per megawatthour, from including data center load in the capacity market.",source:IMM_SEPT},
  {id:"nj-2025",figure:"+17% to +20%",text:"on typical New Jersey household bills from June 2025, at all four of the state's utilities.",
    quote:"PJM's recent capacity auction results are the main driver of these increases",
    source:{publisher:"New Jersey Board of Public Utilities",title:"NJBPU Announces Conclusion of New Jersey's Annual Electricity Supply Auction",date:"2025-02-12",url:"https://www.nj.gov/bpu/newsroom/2024/approved/20250212.html"}},
  {id:"nj-2026",text:"New Jersey's regulator, investigating PJM's market, named data centers directly.",
    quote:"The main driver behind high market prices is the rapid pace of load growth associated with a narrow class of customers, data centers",
    source:{publisher:"New Jersey Board of Public Utilities",title:"An Investigation of PJM's Capacity Market",date:"2026-08-12",url:"https://nj.gov/bpu/pdf/reports/AN_INVESTIGATION_OF_PJMs_CAPACITY_MARKET_FINAL_8.12.26.pdf"}},
  {id:"dc-opc",figure:"+$10 a month",text:"on the average Washington, DC household bill from June 2025, about 9%, from the 2025/26 auction alone, holding everything else equal.",
    source:{publisher:"Synapse Energy Economics, for the DC Office of the People's Counsel",title:"Drivers of PJM's Capacity Market Price Surge and its Impacts on Electricity Consumers in the District of Columbia",date:"2025-04-25",url:"https://opc-dc.gov/wp-content/uploads/2025/05/PJM-Capacity-Market-Report-FINAL-OPC-Synapse.pdf"}},
  {id:"pjm-2930",text:"PJM's latest auction, for 2029/30, cleared at the price cap and still came up 16,313 megawatts short of its reliability target.",
    quote:"driven primarily but not entirely by data center development",source:PJM_DEC},
  {id:"jlarc",figure:"+$14 to +$37 a month",text:"by 2040, in today's dollars, on a typical Dominion Energy household's generation and transmission costs in Virginia if data center growth continues. A projection, not a current cost.",
    source:{publisher:"Virginia Joint Legislative Audit and Review Commission",title:"Data Centers in Virginia, Report 598",date:"2024-12-09",url:"https://jlarc.virginia.gov/pdfs/reports/Rpt598.pdf"}},
];

/** Evidence that the link is overstated, or that other costs matter more. */
export const OTHER_CAUSES:readonly Finding[]=[
  {id:"lbnl-states",text:"From 2019 to 2025, the states whose electricity demand grew fastest generally saw average prices fall after inflation, by more than 1 cent per kilowatthour across all customers in the fastest-growing states. Having many data centers did not change that.",
    quote:"Presence of significant data center load does not appear to alter conclusions",source:LBNL_RETAIL},
  {id:"imm-energy",figure:"17%",text:"of PJM's wholesale power cost in January to August 2026 was capacity payments, the part the market monitor's data center estimates measure. The energy itself was 64% of the cost and rose 45% on a year earlier.",
    quote:"Not all of the increase in capacity market costs was a result of data center load",source:IMM_SEPT},
  {id:"pa-2025",text:"Pennsylvania's regulator, announcing June 2025 default-price rises of 5% to 16% at major utilities, named natural gas prices and capacity costs. It did not mention data centers.",
    source:{publisher:"Pennsylvania Public Utility Commission",title:"As electric prices are rising, PUC offers tips to help you take control of your summer bill",date:"2025-06-02",url:"https://www.puc.pa.gov/press-release/2025/as-electric-prices-are-rising-puc-offers-tips-to-help-you-take-control-of-your-summer-bill-06022025"}},
  {id:"cru",text:"Ireland's regulator says more large connections widen the base that grid charges are spread over.",
    quote:"has the potential to lower costs on a per unit basis",
    source:{publisher:"Commission for Regulation of Utilities, Ireland",title:"Large Energy Users Connection Policy, Decision Paper CRU/2025236",date:"2025-12-12",url:"https://cruie-live-96ca64acab2247eca8a850a7e54b-5b34f62.divio-media.com/documents/CRU2025236_Large_Energy_User_connection_policy_decision_paper.pdf"}},
  {id:"iea",text:"The International Energy Agency's view, worldwide.",
    quote:"Load growth does not necessarily raise per unit prices, but data centres present specific challenges",
    source:{publisher:"International Energy Agency (presentation hosted by the Asian Development Bank)",title:"Key questions on energy and AI",date:"2026-06-11",url:"https://asiacleanenergyforum.adb.org/wp-content/uploads/2026/06/Key-questions-on-energy-and-AI.pdf"}},
];

/** Rules now in place so data centers carry their own costs. */
export const PROTECTIONS:readonly Finding[]=[
  {id:"ohio",text:"Ohio: AEP Ohio's data center tariff, adopted by the state commission on July 9, 2025. Data centers pay a minimum monthly demand charge whether or not they use the power.",
    source:{publisher:"AEP Ohio",title:"Data Center Tariff",date:"2025-07-09",url:"https://www.aepohio.com/company/about/rates/data-center-tariff"}},
  {id:"georgia",text:"Georgia: users over 100 megawatts can be charged the generation, transmission and distribution costs built for them, and their contracts go to the commission for review.",
    quote:"This protects Georgia Power's residential and other commercial/industrial customers",
    source:{publisher:"Georgia Public Service Commission",title:"PSC Approves Rule to Allow New Power Usage Terms for Data Centers",date:"2025-01-23",url:"https://psc.ga.gov/site/assets/files/8617/media_advisory_data_centers_rule_1-23-2025.pdf"}},
  {id:"oregon",figure:"−1.3%",text:"for Portland General Electric households once data centers got their own rate class under Oregon's POWER Act. Data center rates rose 29% on average.",
    source:{publisher:"Public Utility Commission of Oregon",title:"POWER Act Biennial Report, 2026 Report to the Oregon Legislature",date:"2026",url:"https://www.oregon.gov/puc/forms/Forms%20and%20Reports/2026%20POWER%20Act%20Legislative%20Report.pdf"}},
  {id:"new-jersey",text:"New Jersey: under a law approved July 7, 2026, each utility must file a separate rate class and tariff for large data centers.",
    source:{publisher:"New Jersey Legislature",title:"P.L.2026, c.32",date:"2026-07-07",url:"https://pub.njleg.gov/Bills/2026/PL26/32_.HTM"}},
  {id:"pennsylvania",text:"Pennsylvania: a model tariff for large-load customers, including data centers, issued as guidance to utilities.",
    source:{publisher:"Pennsylvania Public Utility Commission",title:"Final order establishing a model large-load tariff framework",date:"2026-05",url:"https://www.puc.pa.gov/press-release/2026/puc-releases-final-order-establishing-first-of-its-kind-large-load-model-tariff-framework-05132026"}},
  {id:"pjm-cap",text:"PJM region: a price cap and floor on four capacity auctions in a row, set in coordination with the governors of all 13 PJM states, the White House and federal regulators. The latest cleared at the cap, $337.83 per megawatt-day.",source:PJM_DEC},
];

export const ALL_FINDINGS=[...DEMAND,...LINK_EVIDENCE,...OTHER_CAUSES,...PROTECTIONS];

const MONTHS=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
/** "2026-12-22" to "Dec 22, 2026"; "2026-07" to "Jul 2026"; a bare year stays as it is. */
export function sourceDate(date:string):string{
  const [year,month,day]=date.split("-");
  if(!month)return year;
  const name=MONTHS[Number(month)-1];
  return day?`${name} ${Number(day)}, ${year}`:`${name} ${year}`;
}
