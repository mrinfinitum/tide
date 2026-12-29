import {Sparkline} from "@/components/indicators/sparkline";
import type {MetricDatum} from "@/lib/types/domain";
import type {IndicatorGuide} from "@/lib/economy/indicator-guide";
import {GuideNotes} from "@/components/indicators/metric-grid";
import {CompanyMark,companySlug} from "@/components/brand/company-mark";

// A pillar led by one figure: the lead series across the full width on a faint wash of the page's blue, the others in
// a row beneath it (Energy's AI demand, Economics' AI in the economy). Every figure, change and line is computed in lib;
// this only lays them out. One accent marks the lead and the trend lines; each card says in words whether it is
// rising or falling.
const LEAD_WASH={backgroundImage:"radial-gradient(90% 80% at 0% 0%, color-mix(in srgb, var(--hue-1) 12%, transparent), transparent 70%), var(--grain)"};

/** The row beneath the lead, as even as its count allows: four sit two by two, then in one row on wide screens; five
 *  sit two over three, then in one row. */
const ROW=["","","md:grid-cols-2","md:grid-cols-3","md:grid-cols-2 xl:grid-cols-4","md:grid-cols-6 xl:grid-cols-5"];
const SPAN5=(index:number)=>index<2?"md:col-span-3 xl:col-span-1":"md:col-span-2 xl:col-span-1";

function Source({metric}:{metric:MetricDatum}){
  return metric.source
    ?<p className="t-source">{metric.source} · {metric.observedAt}</p>
    :<p className="t-source !text-rust" title="No stored observation with a source and date backs this value">No live source · not verified</p>;
}

function Status({metric}:{metric:MetricDatum}){
  return <p className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
    <span className={`t-status ${metric.tone}`}>{metric.trend}</span>
    {metric.change&&<span className="font-mono text-[12.5px] text-muted">{metric.change}</span>}
    {metric.freshness&&metric.freshness!=="fresh"&&<span className={`t-status ${metric.freshness==="stale"?"text-rust":"text-muted"}`}>{metric.freshness}</span>}
  </p>;
}

/** The source line, or with a guide the closed "About this indicator" notes that hold it. */
function Foot({metric,guides}:{metric:MetricDatum;guides?:Readonly<Record<string,IndicatorGuide>>}){
  const guide=guides?.[metric.id];
  return guide?<GuideNotes guide={guide} source={<Source metric={metric}/>}/>:<div className="border-t border-[var(--hairline)] pt-3"><Source metric={metric}/></div>;
}

/** logos: put the company's logo before each smaller card's title (for cards named after companies, such as SEC filers). */
export function LeadMetricPanel({metrics,kicker,empty,guides,logos=false}:{metrics:readonly MetricDatum[];kicker:string;empty:string;guides?:Readonly<Record<string,IndicatorGuide>>;logos?:boolean}){
  if(metrics.length===0)return <p className="card p-6 text-muted">{empty}</p>;
  const [lead,...rest]=metrics;
  // The lead figure across the full width (figure on the left, what it is and its source on the right), then the
  // smaller series in one row beneath it.
  return <div className="grid gap-2">
    <article className="card grid gap-8 p-6 md:p-9 lg:grid-cols-2 lg:items-end" style={LEAD_WASH}>
      <div>
        <p className="eyebrow">{kicker}</p>
        <h3 className="mt-3 text-[clamp(1.35rem,2.1vw,1.8rem)] leading-tight tracking-[-.02em]">{lead.label}</h3>
        <p className="number mt-6 text-[clamp(3.2rem,7vw,5.5rem)] leading-none tracking-[-.04em]">{lead.value}</p>
        {lead.spark&&<Sparkline spark={lead.spark} stroke="var(--hue-1)" height={64} className="mt-6 !h-16"/>}
        <div className="mt-5"><Status metric={lead}/></div>
      </div>
      <div>
        {lead.context&&<p className="max-w-xl text-[15px] leading-7 text-muted">{lead.context}</p>}
        <div className="mt-4"><Foot metric={lead} guides={guides}/></div>
      </div>
    </article>
    <div className={`grid gap-2 ${ROW[Math.min(rest.length,5)]}`}>{rest.map((metric,index)=>{const logo=logos&&companySlug(metric.label);return <article key={metric.id} className={`card flex min-w-0 flex-col p-5 md:p-6 ${rest.length===5?SPAN5(index):""}`}>
      <h3 className="t-title flex items-center gap-3">{logo&&<CompanyMark name={metric.label} slug={logo} size="md"/>}{metric.label}</h3>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-x-5 gap-y-3">
        <p className="number text-[2.3rem] leading-none tracking-[-.03em]">{metric.value}</p>
        {metric.spark&&<Sparkline spark={metric.spark} stroke="var(--hue-1)" width={120} className="!w-28 shrink-0"/>}
      </div>
      <div className="mt-3"><Status metric={metric}/></div>
      {metric.context&&<p className="mt-2 line-clamp-3 text-sm leading-6 text-muted">{metric.context}</p>}
      <div className="mt-auto pt-4"><Foot metric={metric} guides={guides}/></div>
    </article>;})}</div>
  </div>;
}
