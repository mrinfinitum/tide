import {PRIMARY_ENERGY_SOURCE,type PrimaryEnergyView} from "@/lib/energy/primary-energy";

// All the energy the US uses, beside the electricity mix: one stacked bar from lib/energy/primary-energy.ts in the same
// colours and order, every share written out under it, then where the oil goes. Colour is never the only label.
const points=(change:number|null)=>change===null?null:Math.abs(change)<0.05?"no change":`${change>0?"+":"−"}${Math.abs(change).toFixed(1)} pts`;
const swatch=(part:{hue:string|null;shade:number|null})=>({background:part.hue?"var(--hue)":"var(--ink)",opacity:part.hue?1:part.shade??.35});

export function AllEnergy({view}:{view:PrimaryEnergyView}){
  const oil=view.parts.find((part)=>part.key==="oil")!;
  return <section aria-labelledby="energy-all" className="card px-6 py-7 md:px-10 md:py-9">
    <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
      <h2 id="energy-all" className="h-section">All the energy, not just electricity</h2>
      <p className="meta max-w-md">Electricity is only part of it. Cars, trucks, planes, furnaces and factories burn fuel directly, so oil, a sliver of the power mix, is the largest US source once everything is counted.</p>
    </div>

    <div className="mt-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="text-lg">United States<span className="meta ml-2">{view.year}</span></h3>
        <p className="text-[13px] text-muted"><span className="number text-ink">{view.lowCarbon.toFixed(0)}%</span> low-carbon · <span className="number text-ink">{view.fossil.toFixed(0)}%</span> fossil</p>
      </div>
      <div aria-hidden className="mt-3 flex h-4 gap-[2px] overflow-hidden rounded-full">
        {view.parts.map((part)=><span key={part.key} title={`${part.label}: ${part.share.toFixed(1)}%`} className={`h-full ${part.hue??""}`} style={{flex:part.share,...swatch(part)}}/>)}
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-4 lg:grid-cols-8">{view.parts.map((part)=><li key={part.key} className={part.hue??""}>
        <p className="flex items-center gap-2 text-[13px]"><span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={swatch(part)}/>{part.label}</p>
        <p className="number mt-0.5 text-[20px] leading-7">{part.share.toFixed(1)}%</p>
        {points(part.change)&&<p className="mono text-[11px] text-muted">{points(part.change)}{part.change!==null&&Math.abs(part.change)<0.05?"":` on ${view.year-1}`}</p>}
      </li>)}</ul>
    </div>

    <div className="mt-8 grid gap-2 sm:grid-cols-2">
      <div className="rounded-[var(--radius-sm,12px)] bg-chip px-5 py-4">
        <p className="number text-3xl">{view.oilToTransport.toFixed(0)}%</p>
        <p className="mt-1 text-sm leading-6 text-muted">of US oil is burned by transport: gasoline, diesel and jet fuel. Little of the rest makes electricity.</p>
      </div>
      <div className="rounded-[var(--radius-sm,12px)] bg-chip px-5 py-4">
        <p className="number text-3xl">{view.transportFromOil.toFixed(0)}%</p>
        <p className="mt-1 text-sm leading-6 text-muted">of the energy US transport uses is oil. Most of the rest is biofuel blended into gasoline, and natural gas that drives pipelines.</p>
      </div>
    </div>

    <p className="meta mt-6">Oil is {oil.share.toFixed(0)}% of {view.totalQuads.toFixed(1)} quadrillion Btu of US primary energy in {view.year}. Fuels are counted by the heat they contain; wind, solar and hydro by the electricity they make, <a href={PRIMARY_ENERGY_SOURCE.methodUrl} target="_blank" rel="noreferrer" className="underline hover:text-ink">EIA&apos;s method</a>. Fuel-burning power plants lose much of that heat before it becomes electricity, so wind and solar look smaller here than in the power mix. Bio &amp; other is wood, biofuels, waste and geothermal. Source: <a href={PRIMARY_ENERGY_SOURCE.consumptionUrl} target="_blank" rel="noreferrer" className="underline hover:text-ink">EIA Monthly Energy Review</a>, tables 1.3 and <a href={PRIMARY_ENERGY_SOURCE.transportUrl} target="_blank" rel="noreferrer" className="underline hover:text-ink">2.5</a>, data through {PRIMARY_ENERGY_SOURCE.dataThrough}, retrieved {PRIMARY_ENERGY_SOURCE.retrievedAt}.</p>
  </section>;
}
