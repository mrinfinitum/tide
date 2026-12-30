import Link from "next/link";
import {claimCounts,spotlightHref,spotlightTopic,type Spotlight} from "@/lib/news/spotlight";
import {CATEGORY_DEFINITIONS} from "@/lib/threat/taxonomy";

const shortDate=(iso:string)=>new Date(`${iso.slice(0,10)}T12:00:00Z`).toLocaleDateString("en-US",{month:"short",day:"numeric",timeZone:"UTC"});

const claimsLine=(spotlight:Spotlight)=>{
  const counts=claimCounts(spotlight);
  return `${counts.reported} sourced ${counts.reported===1?"claim":"claims"} · checked ${shortDate(spotlight.checkedAt)}`;
};

/** A one-card pointer to a spotlight's own page, for the top of the home page. Text only: no picture. */
export function SpotlightStrip({spotlight}:{spotlight:Spotlight}){
  return <Link href={spotlightHref(spotlight.slug)} className="no-ext group card flex flex-col gap-4 p-5 transition-colors hover:bg-raised md:flex-row md:items-center md:justify-between md:gap-10 md:p-6">
    <div className="min-w-0 max-w-3xl">
      <p className="eyebrow">{spotlight.eyebrow} · {spotlightTopic(spotlight,CATEGORY_DEFINITIONS)}</p>
      <h2 className="mt-2 text-[clamp(1.25rem,2.2vw,1.6rem)] font-medium leading-tight">{spotlight.title}</h2>
      <p className="mt-2 text-sm leading-6 text-muted">{spotlight.lede}</p>
    </div>
    <p className="meta shrink-0 whitespace-nowrap">{claimsLine(spotlight)} <span className="text-ink transition-transform group-hover:translate-x-0.5">→</span></p>
  </Link>;
}

/** A spotlight as a card the size of a story card, for the News desk grid; the full panel is on its own page. */
export function SpotlightCard({spotlight}:{spotlight:Spotlight}){
  return <li className="card group relative flex flex-col overflow-hidden">
    <div className="flex flex-1 flex-col p-5">
      <p className="eyebrow kicker truncate">{spotlight.eyebrow} · {spotlightTopic(spotlight,CATEGORY_DEFINITIONS)}</p>
      <h3 className="mt-3 line-clamp-4 text-[17px] leading-snug font-semibold tracking-[-.015em] text-balance"><Link href={spotlightHref(spotlight.slug)} className="no-ext after:absolute after:inset-0 group-hover:underline">{spotlight.title}</Link></h3>
      <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted">{spotlight.lede}</p>
      <p className="meta mt-auto pt-4">{claimsLine(spotlight)} <span aria-hidden className="text-ink">→</span></p>
    </div>
  </li>;
}
