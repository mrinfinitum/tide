import type {ExposureMetric} from "@/lib/threat/economic-exposure";
import {CATEGORY_DEFINITIONS} from "@/lib/threat/taxonomy";
import {formatDay} from "./format";

const number=new Intl.NumberFormat("en-US",{maximumFractionDigits:2});

function display(metric:ExposureMetric,value:number){
  if(metric.unit==="percent")return `${number.format(value)}%`;
  if(metric.unit==="thousands")return `${number.format(value/1000)}M`;
  return number.format(value);
}

function change(metric:ExposureMetric){
  if(metric.change===null)return "No prior observation";
  const sign=metric.change>0?"+":"";
  if(metric.unit==="percent")return `${sign}${number.format(metric.change)} pts vs prior`;
  if(metric.unit==="thousands")return `${sign}${number.format(metric.change)}K jobs vs prior`;
  return `${sign}${number.format(metric.change)} vs prior`;
}

export function ExposureGrid({metrics}:{metrics:readonly ExposureMetric[]}){
  return <div className="grid border-t hairline sm:grid-cols-2 xl:grid-cols-4">{metrics.map((metric)=><article key={metric.symbol} className="border-b hairline py-6 sm:px-5 sm:odd:border-r xl:border-r xl:last:border-r-0">
    <p className="eyebrow">{metric.label} · {CATEGORY_DEFINITIONS[metric.relatedCategory].short}</p>
    {metric.status==="live"&&metric.latest?<>
      <p className="number mt-4 text-4xl">{display(metric,metric.latest.value)}</p>
      <p className="mt-2 text-sm text-muted">{change(metric)}</p>
      <p className={`eyebrow mt-4 ${metric.stale?"text-rust":""}`}>FRED {metric.symbol} · {formatDay(metric.latest.observationDate)}{metric.stale?" · Stale":""}</p>
    </>:<><p className="number mt-4 text-4xl text-muted">—</p><p className="mt-2 text-sm text-muted">Unavailable. Run FRED ingestion to load official observations.</p></>}
    <p className="mt-4 text-sm leading-6 text-muted">{metric.note}</p>
  </article>)}</div>;
}
