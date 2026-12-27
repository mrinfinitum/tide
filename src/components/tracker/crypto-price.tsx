import {PriceLine} from "@/components/tracker/price-line";
import {priceStale,type PriceHistory} from "@/lib/markets/price-history";

const usd=(v:number)=>new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",maximumFractionDigits:v<10?4:2,minimumFractionDigits:2}).format(v);
const day=(iso:string)=>new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});
const pct=(v:number|null)=>v===null?"—":`${v>0?"+":v<0?"−":""}${Math.abs(v).toFixed(1)}%`;

/** A crypto asset's price over the past year, from Coin Metrics' daily reference prices. */
export function CryptoPrice({history,name,now}:{history:PriceHistory;name:string;now:Date}){
  const stale=priceStale(history,now);
  // Month-end prices for the table view: the last point of each month.
  const monthly=history.points.filter((p,i,all)=>i===all.length-1||all[i+1].date.slice(0,7)!==p.date.slice(0,7));
  return <section aria-labelledby="crypto-price" className="card grid gap-8 p-6 md:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:gap-14">
    <div>
      <p className="eyebrow kicker">Price</p>
      <h2 id="crypto-price" className="h-section mt-3">{name} in US dollars</h2>
      <p className="mt-5 number text-[clamp(2.2rem,4vw,3rem)] leading-none">{usd(history.latest.price)}</p>
      <p className="meta mt-2">Daily price for {day(history.latest.date)}</p>
      {stale&&<p className="meta mt-2 text-ink"><span className="pill pill-sm">Stale</span> No newer daily price has been published.</p>}
      <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-t hairline pt-5 text-[15px]">
        <div><dt className="meta">30 days</dt><dd className="number mt-1 text-lg">{pct(history.change30d)}</dd></div>
        <div><dt className="meta">One year</dt><dd className="number mt-1 text-lg">{pct(history.change1y)}</dd></div>
        <div><dt className="meta">Year&rsquo;s high</dt><dd className="number mt-1">{usd(history.high.price)}<span className="meta block">{day(history.high.date)}</span></dd></div>
        <div><dt className="meta">Year&rsquo;s low</dt><dd className="number mt-1">{usd(history.low.price)}<span className="meta block">{day(history.low.date)}</span></dd></div>
      </dl>
      <p className="meta mt-6">Daily reference prices from <a className="text-link hover:text-ink" href="https://coinmetrics.io/" target="_blank" rel="noreferrer">Coin Metrics</a> community data. Not investment advice.</p>
    </div>
    <div className="self-center">
      <PriceLine points={history.points} label={`${name} price over the past year: ${usd(history.points[0].price)} on ${day(history.points[0].date)}, ${usd(history.latest.price)} on ${day(history.latest.date)}.`}/>
      <details className="mt-4">
        <summary className="meta cursor-pointer hover:text-ink">Month-end prices as a table</summary>
        <table className="mt-3 w-full text-[14px]"><tbody className="divide-y divide-[var(--line)]">{monthly.map((p)=><tr key={p.date}><td className="py-1.5 text-muted">{day(p.date)}</td><td className="number py-1.5 text-right">{usd(p.price)}</td></tr>)}</tbody></table>
      </details>
    </div>
  </section>;
}
