import Link from "next/link";
import {claimCounts,spotlightTopic,type Spotlight} from "@/lib/news/spotlight";
import {CATEGORY_DEFINITIONS} from "@/lib/threat/taxonomy";

const shortDate=(iso:string)=>new Date(`${iso.slice(0,10)}T12:00:00Z`).toLocaleDateString("en-US",{month:"short",day:"numeric",timeZone:"UTC"});

/** A one-card pointer to a spotlight on the News desk, for the top of the home page. Text only: no picture. */
export function SpotlightStrip({spotlight}:{spotlight:Spotlight}){
  const counts=claimCounts(spotlight);
  return <Link href={`/news#spotlight-${spotlight.slug}`} className="no-ext group card flex flex-col gap-4 p-5 transition-colors hover:bg-raised md:flex-row md:items-center md:justify-between md:gap-10 md:p-6">
    <div className="min-w-0 max-w-3xl">
      <p className="eyebrow">{spotlight.eyebrow} · {spotlightTopic(spotlight,CATEGORY_DEFINITIONS)}</p>
      <h2 className="mt-2 text-[clamp(1.25rem,2.2vw,1.6rem)] font-medium leading-tight">{spotlight.title}</h2>
      <p className="mt-2 text-sm leading-6 text-muted">{spotlight.lede}</p>
    </div>
    <p className="meta shrink-0 whitespace-nowrap">{counts.reported} sourced {counts.reported===1?"claim":"claims"} · checked {shortDate(spotlight.checkedAt)} <span className="text-ink transition-transform group-hover:translate-x-0.5">→</span></p>
  </Link>;
}
