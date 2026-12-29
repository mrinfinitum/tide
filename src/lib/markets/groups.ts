// How the Markets page groups its ten cross-asset series, by what each one measures. Pure data.
export const MARKET_GROUPS:readonly {key:string;title:string;note:string;ids:readonly string[]}[]=[
  {key:"stocks",title:"Stocks",note:"Large-cap and technology-heavy U.S. indexes.",ids:["spx","ndx"]},
  {key:"risk",title:"Risk and credit",note:"Expected volatility and the extra yield on riskier company debt.",ids:["vix","hy"]},
  {key:"rates",title:"Rates",note:"Treasury yields, before and after inflation.",ids:["dgs2","dgs10","real-yield"]},
  {key:"dollar",title:"Dollar and commodities",note:"The broad dollar, oil and copper.",ids:["dxy","oil","copper"]},
];
