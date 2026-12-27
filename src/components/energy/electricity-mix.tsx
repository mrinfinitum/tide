import {ELECTRICITY_MIX_SOURCE,type MixView} from "@/lib/energy/electricity-mix";

// Where the power comes from: one stacked bar per region, built from lib/energy/electricity-mix.ts. Every share is
// written out in the list under its bar, so colour is never the only way to tell the parts apart.
const points=(change:number|null)=>change===null?null:Math.abs(change)<0.05?"no change":`${change>0?"+":"−"}${Math.abs(change).toFixed(1)} pts`;

function MixBar({view}:{view:MixView}){
  return <div>
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <h3 className="text-lg">{view.name}<span className="meta ml-2">{view.year}</span></h3>
      <p className="text-[13px] text-muted"><span className="number text-ink">{view.lowCarbon.toFixed(0)}%</span> low-carbon · <span className="number text-ink">{view.fossil.toFixed(0)}%</span> fossil</p>
    </div>
    <div aria-hidden className="mt-3 flex h-4 gap-[2px] overflow-hidden rounded-full">
      {view.parts.map((part)=><span key={part.key} title={`${part.label}: ${part.share.toFixed(1)}%`} className={`h-full ${part.hue??""}`} style={{flex:part.share,background:part.hue?"var(--hue)":"var(--ink)",opacity:part.hue?1:part.shade??.35}}/>)}
    </div>
    <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-4 lg:grid-cols-8">{view.parts.map((part)=><li key={part.key} className={part.hue??""}>
      <p className="flex items-center gap-2 text-[13px]"><span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{background:part.hue?"var(--hue)":"var(--ink)",opacity:part.hue?1:part.shade??.35}}/>{part.label}</p>
      <p className="number mt-0.5 text-[20px] leading-7">{part.share.toFixed(1)}%</p>
      {points(part.change)&&<p className="mono text-[11px] text-muted">{points(part.change)}{part.change!==null&&Math.abs(part.change)<0.05?"":` on ${view.year-1}`}</p>}
    </li>)}</ul>
  </div>;
}

export function ElectricityMix({views}:{views:readonly MixView[]}){
  const world=views.find((view)=>view.region==="world");
  return <section aria-labelledby="energy-mix" className="card px-6 py-7 md:px-10 md:py-9">
    <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
      <h2 id="energy-mix" className="h-section">Where the power comes from</h2>
      <p className="meta max-w-md">Each source&apos;s share of electricity generated in a year. Oil means petroleum fuels such as diesel and fuel oil; natural gas is mostly methane, a separate fossil fuel. Other is bioenergy, geothermal and tidal.{world?.fastest?` ${world.fastest.label} grew fastest worldwide in ${world.year}, ${points(world.fastest.change)}.`:""}</p>
    </div>
    <div className="mt-6 space-y-8">{views.map((view)=><MixBar key={view.region} view={view}/>)}</div>
    <p className="meta mt-6"><a href={ELECTRICITY_MIX_SOURCE.url} target="_blank" rel="noreferrer" className="underline hover:text-ink">{ELECTRICITY_MIX_SOURCE.citation}</a>, {ELECTRICITY_MIX_SOURCE.license}. Edition published {ELECTRICITY_MIX_SOURCE.publishedAt}, retrieved {ELECTRICITY_MIX_SOURCE.retrievedAt}; next expected {ELECTRICITY_MIX_SOURCE.nextUpdate}. Annual figures: a live hourly mix would need EIA&apos;s grid data.</p>
  </section>;
}
