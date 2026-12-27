import type {ChainLink} from "@/lib/energy/chain";

// "Energy is money": five links from AI spending to the electricity bill. Each shows the live card that measures it,
// as computed in lib/data/dashboard; a link with no stored reading says so. Text carries every value, so the arrows
// and colours are decoration only.
export function EnergyChain({links}:{links:readonly ChainLink[]}){
  return <section aria-labelledby="energy-money" className="card px-6 py-7 md:px-10 md:py-9">
    <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
      <h2 id="energy-money" className="h-section">Energy is money</h2>
      <p className="meta max-w-md">How AI spending turns into electricity demand, new building and prices. Each step shows its newest official reading; select one to see its section.</p>
    </div>
    <ol className="mt-6 grid gap-2 md:grid-cols-5">{links.map((link,index)=><li key={link.step} className="relative">
      <a href={`#${link.anchor}`} className="subcard group flex h-full flex-col p-5 transition-colors hover:bg-[var(--hairline)]">
        <p className="eyebrow flex items-center gap-2"><span className="mono text-muted">{index+1}</span>{link.step}</p>
        <p className="mt-2 text-[15px] font-medium leading-6 group-hover:underline">{link.title}</p>
        <p className="mt-2 text-[13px] leading-5 text-muted">{link.why}</p>
        {link.metric
          ?<div className="mt-auto pt-4">
            <p className="number text-[22px] leading-7">{link.metric.value}</p>
            <p className="mt-1 text-[12px] leading-5 text-muted">{link.metric.label} · {link.metric.change}</p>
            <p className={`meta mt-1 ${link.metric.freshness==="stale"?"text-rust":""}`}>{link.metric.source} · {link.metric.observedAt}{link.metric.freshness==="stale"?" · stale":""}</p>
          </div>
          :<p className="mt-auto pt-4 text-[13px] text-muted">No stored reading yet.</p>}
      </a>
      {index<links.length-1&&<span aria-hidden className="absolute top-1/2 -right-2 z-10 hidden -translate-y-1/2 text-muted md:block">→</span>}
    </li>)}</ol>
  </section>;
}
