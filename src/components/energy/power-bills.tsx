import {PriceChart} from "@/components/energy/price-chart";
import {sourceDate} from "@/lib/energy/data-center-bills";
import {INFLATION_SOURCE,PRICE_FORECAST,PRICE_FORECAST_SOURCE,RETAIL_PRICE_SOURCE,isPastNextRelease,priceSummary,
  priceVsInflation,stateChanges,type StateChange} from "@/lib/energy/power-bills";

// What households pay: the national price against inflation, this year so far, EIA's forecast and every state. All
// figures come from lib/energy/power-bills.ts; this component only lays them out.
const signed=(n:number,digits=1)=>`${n>=0?"+":"−"}${Math.abs(n).toFixed(digits)}%`;
const cents=(n:number)=>`${n.toFixed(2)}¢`;

function StateRow({row}:{row:StateChange}){
  return <tr className="border-t border-[var(--line)]">
    <th scope="row" className="py-2 pr-3 text-left font-normal">{row.state}{row.pjm&&<span className="ml-2 rounded-full bg-chip px-2 py-0.5 text-[11px] text-muted">PJM</span>}</th>
    <td className="number py-2 pr-3 text-right text-muted">{cents(row.before)}</td>
    <td className="number py-2 pr-3 text-right">{cents(row.now)}</td>
    <td className="number py-2 text-right">{signed(row.change)}</td>
  </tr>;
}

function StateTable({rows,caption}:{rows:readonly StateChange[];caption:string}){
  return <div className="overflow-x-auto"><table className="w-full text-[14px]">
    <caption className="sr-only">{caption}</caption>
    <thead><tr className="eyebrow text-left">
      <th scope="col" className="pb-2 pr-3 font-normal">State</th>
      <th scope="col" className="pb-2 pr-3 text-right font-normal">2025</th>
      <th scope="col" className="pb-2 pr-3 text-right font-normal">2026</th>
      <th scope="col" className="pb-2 text-right font-normal">Change</th>
    </tr></thead>
    <tbody>{rows.map((row)=><StateRow key={row.state} row={row}/>)}</tbody>
  </table></div>;
}

export function PowerBills({now}:{now:Date}){
  const points=priceVsInflation();
  const summary=priceSummary(points);
  const states=stateChanges();
  const rising=states.slice(0,8);
  const lowest=states.slice(-5).reverse();
  const stale=isPastNextRelease(now,RETAIL_PRICE_SOURCE.nextReleaseAt);
  const tiles=[
    {value:cents(summary.yearToDate.now),label:`per kWh, January to ${summary.month.name} 2026`,note:`${signed(summary.yearToDate.change)} on the same months of 2025. Preliminary.`},
    {value:signed(summary.electricityChange,0),label:`since ${summary.firstYear}`,note:`against ${signed(summary.inflationChange,0)} for prices overall: ${signed(summary.realChange)} after inflation.`},
    {value:`${PRICE_FORECAST[2027].toFixed(1)}¢`,label:"forecast for 2027",note:`EIA expects about ${PRICE_FORECAST[2026].toFixed(1)}¢ for all of 2026.`},
  ];
  return <section id="power-bills" aria-labelledby="power-bills-title" className="card scroll-mt-24 px-6 py-7 md:px-10 md:py-9">
    <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
      <h2 id="power-bills-title" className="h-section">What households pay for power</h2>
      <p className="meta max-w-md">The US average price of home electricity: what utilities collect from households divided by the electricity they sell. A bill also depends on how much a home uses.</p>
    </div>
    {stale&&<p role="status" className="mt-4 rounded-[var(--radius-sm,12px)] bg-chip px-4 py-3 text-sm"><span className="font-medium">Stale:</span> EIA&apos;s next table was due {sourceDate(RETAIL_PRICE_SOURCE.nextReleaseAt)}. These figures are from its {sourceDate(RETAIL_PRICE_SOURCE.releasedAt)} release.</p>}

    <ul className="mt-6 grid gap-2 sm:grid-cols-3">{tiles.map((tile)=><li key={tile.label} className="rounded-[var(--radius-sm,12px)] bg-chip px-5 py-4">
      <p><span className="number text-3xl">{tile.value}</span> <span className="text-sm text-muted">{tile.label}</span></p>
      <p className="mt-1 text-sm leading-6 text-muted">{tile.note}</p>
    </li>)}</ul>

    <div className="mt-8 grid gap-8 lg:grid-cols-[1.6fr_1fr] [&>*]:min-w-0">
      <div>
        <h3 className="text-lg">Home electricity against prices overall<span className="meta ml-2">change since {summary.firstYear}</span></h3>
        <div className="mt-3"><PriceChart points={points}/></div>
      </div>
      <div>
        <h3 className="text-lg">Year by year</h3>
        <div className="mt-3 overflow-x-auto"><table className="w-full text-[14px]">
          <caption className="sr-only">US average residential electricity price and the change in it and in consumer prices overall, by year</caption>
          <thead><tr className="eyebrow text-left">
            <th scope="col" className="pb-2 pr-3 font-normal">Year</th>
            <th scope="col" className="pb-2 pr-3 text-right font-normal">Price</th>
            <th scope="col" className="pb-2 pr-3 text-right font-normal">Electricity</th>
            <th scope="col" className="pb-2 text-right font-normal">All prices</th>
          </tr></thead>
          <tbody>{points.map((p)=><tr key={p.year} className="border-t border-[var(--line)]">
            <th scope="row" className="py-1.5 pr-3 text-left font-normal">{p.year}</th>
            <td className="number py-1.5 pr-3 text-right">{cents(p.cents)}</td>
            <td className="number py-1.5 pr-3 text-right">{p.electricityYoY===null?"—":signed(p.electricityYoY)}</td>
            <td className="number py-1.5 text-right text-muted">{p.inflationYoY===null?"—":signed(p.inflationYoY)}</td>
          </tr>)}</tbody>
        </table></div>
        <p className="meta mt-3">Changes are on the year before. In 2024 the two rose at about the same rate.</p>
      </div>
    </div>

    <blockquote className="mt-8 border-l-2 border-[var(--line)] pl-4">
      <p className="text-[15px] leading-7">&ldquo;{PRICE_FORECAST.why}.&rdquo;</p>
      <footer className="meta mt-1">US Energy Information Administration, <a href={PRICE_FORECAST_SOURCE.url} target="_blank" rel="noreferrer" className="underline hover:text-ink">{PRICE_FORECAST_SOURCE.title}</a>, {sourceDate(PRICE_FORECAST_SOURCE.releasedAt)}</footer>
    </blockquote>

    <div className="mt-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h3 className="text-lg">By state<span className="meta ml-2">January to {summary.month.name}, 2026 against 2025</span></h3>
        <p className="meta max-w-md">PJM marks the 13 states and DC served, wholly or partly, by the PJM grid, where data centers are named as the main reason for record capacity auction prices.</p>
      </div>
      <div className="mt-4 grid gap-8 md:grid-cols-2 [&>*]:min-w-0">
        <div><p className="eyebrow mb-2">Largest rises</p><StateTable rows={rising} caption="States with the largest rise in residential electricity price"/></div>
        <div><p className="eyebrow mb-2">Falls and smallest rises</p><StateTable rows={lowest} caption="States where the residential electricity price fell or rose least"/></div>
      </div>
      <details className="mt-5">
        <summary className="pill pill-sm inline-flex cursor-pointer text-muted hover:text-ink">All 50 states and DC</summary>
        <div className="mt-4 max-w-2xl"><StateTable rows={states} caption="Every state's residential electricity price, largest rise first"/></div>
      </details>
    </div>

    <p className="meta mt-6">Prices in cents per kilowatthour. Source: <a href={RETAIL_PRICE_SOURCE.annualUrl} target="_blank" rel="noreferrer" className="underline hover:text-ink">EIA {RETAIL_PRICE_SOURCE.title}, table 5.3</a> and <a href={RETAIL_PRICE_SOURCE.stateUrl} target="_blank" rel="noreferrer" className="underline hover:text-ink">table 5.6.B</a>, released {sourceDate(RETAIL_PRICE_SOURCE.releasedAt)} with data through October 2026; next release {sourceDate(RETAIL_PRICE_SOURCE.nextReleaseAt)}. EIA calls 2025 and earlier final and 2026 preliminary. Prices overall: <a href={INFLATION_SOURCE.url} target="_blank" rel="noreferrer" className="underline hover:text-ink">BLS consumer price index</a>, all items, annual average. Forecast: <a href={PRICE_FORECAST_SOURCE.url} target="_blank" rel="noreferrer" className="underline hover:text-ink">EIA {PRICE_FORECAST_SOURCE.title}</a>, {sourceDate(PRICE_FORECAST_SOURCE.releasedAt)}. Retrieved {sourceDate(RETAIL_PRICE_SOURCE.retrievedAt)}. The headline figure at the top of this page is a different measure, the BLS average price in US cities.</p>
  </section>;
}
