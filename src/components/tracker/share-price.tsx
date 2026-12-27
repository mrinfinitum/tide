import type {EntityListing} from "@/lib/frontier/entity-markets";
import {quoteStale,type ShareQuote} from "@/lib/markets/share-quote";

const usd=(value:number)=>new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",minimumFractionDigits:2,maximumFractionDigits:2}).format(value);
const signed=(value:number,text:string)=>`${value>0?"+":value<0?"−":""}${text.replace("-","")}`;
const date=(iso:string)=>new Date(iso.length===10?`${iso}T00:00:00Z`:iso).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});
const time=(iso:string)=>new Date(iso).toLocaleString("en-GB",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit",timeZone:"UTC"})+" UTC";

/** The latest share price, the day's move and where the price sits in its 52-week range. */
export function SharePrice({quote,link,entityName,now}:{quote:ShareQuote;link:EntityListing;entityName:string;now:Date}){
  const stale=quoteStale(quote,now);
  const company=link.listing.company;
  return <section aria-labelledby="share-price" className="card grid gap-8 p-6 md:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:gap-14">
    <div>
      <p className="eyebrow kicker">Share price</p>
      <h2 id="share-price" className="h-section mt-3">{company} <span className="text-muted">· {link.listing.ticker}</span></h2>
      {link.relation==="leads"&&<p className="mt-3 max-w-md leading-7 text-muted">{entityName} is {company}&rsquo;s {link.role}.</p>}
      {link.relation==="parent"&&<p className="mt-3 max-w-md leading-7 text-muted">{entityName} is made by {company}; this is {company}&rsquo;s share price.</p>}
      <p className="mt-5 flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <span className="number text-[clamp(2.2rem,4vw,3rem)] leading-none">{usd(quote.price)}</span>
        {quote.change!==null&&quote.changePercent!==null&&<span className="number text-lg">{signed(quote.change,usd(quote.change))} ({signed(quote.changePercent,`${Math.abs(quote.changePercent).toFixed(2)}%`)})</span>}
      </p>
      <p className="meta mt-2">{quote.change!==null?"Change on the previous close · ":""}{quote.asOf?`price at ${time(quote.asOf)}`:`fetched ${time(quote.fetchedAt)}`}</p>
      {stale&&<p className="meta mt-2 text-ink"><span className="pill pill-sm">Stale</span> This price is more than four days old.</p>}
    </div>
    <div className="self-end">
      {quote.week52&&quote.rangePosition!==null&&<figure>
        <figcaption className="eyebrow">52-week range</figcaption>
        <div className="relative mt-4 h-2 rounded-full bg-[var(--line)]" role="img" aria-label={`Price ${usd(quote.price)}, between a 52-week low of ${usd(quote.week52.low)} and a high of ${usd(quote.week52.high)}`}>
          <span className="hue-dot absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-[var(--surface)]" style={{left:`${quote.rangePosition*100}%`}}/>
        </div>
        <div className="mt-3 flex justify-between gap-4 text-[15px]">
          <span><span className="number">{usd(quote.week52.low)}</span>{quote.week52.lowDate&&<span className="meta block">low, {date(quote.week52.lowDate)}</span>}</span>
          <span className="text-right"><span className="number">{usd(quote.week52.high)}</span>{quote.week52.highDate&&<span className="meta block">high, {date(quote.week52.highDate)}</span>}</span>
        </div>
      </figure>}
      <p className="meta mt-6">From <a className="text-link hover:text-ink" href="https://finnhub.io/" target="_blank" rel="noreferrer">Finnhub</a>; prices may be delayed. Not investment advice.</p>
    </div>
  </section>;
}
