import type {KardashevPoint} from "@/lib/kardashev/scale";
import {formatRating} from "@/lib/kardashev/scale";

// Humanity's rating by year, as a line with a dot per stored year. Values come from lib/kardashev; the table under
// the chart lists every point, so the chart is never the only way to read them. Hovering a dot names its year.
// Two drawings of the same points: a wide one, and a narrow one for phones whose labels stay readable when the chart
// fills a small screen (a 720-wide drawing shrunk to a phone would print its labels at about 4px).
const WIDE={W:720,H:260,PAD:{l:44,r:16,t:16,b:30},step:0.05,years:[1800,1850,1900,1950,2000]};
const NARROW={W:340,H:220,PAD:{l:40,r:14,t:12,b:28},step:0.1,years:[1800,1900,1950]};

function Drawing({points,size,className}:{points:readonly KardashevPoint[];size:typeof WIDE;className:string}){
  const {W,H,PAD}=size;
  const years=points.map((p)=>p.year),ratings=points.map((p)=>p.rating);
  const [x0,x1]=[Math.min(...years),Math.max(...years)];
  const [y0,y1]=[Math.floor(Math.min(...ratings)*20)/20,Math.ceil(Math.max(...ratings)*20)/20];
  const x=(year:number)=>PAD.l+(year-x0)/(x1-x0)*(W-PAD.l-PAD.r);
  const y=(rating:number)=>H-PAD.b-(rating-y0)/(y1-y0)*(H-PAD.t-PAD.b);
  const first=Math.ceil(y0/size.step-1e-9)*size.step;
  const ticks=Array.from({length:Math.floor((y1-first)/size.step+1e-9)+1},(_,i)=>first+i*size.step);
  const yearTicks=[...size.years,x1].filter((year)=>year>=x0&&year<=x1);
  const path=points.map((p,i)=>`${i?"L":"M"}${x(p.year).toFixed(1)},${y(p.rating).toFixed(1)}`).join(" ");
  return <svg viewBox={`0 0 ${W} ${H}`} className={`w-full ${className}`} role="img" aria-label={`Humanity's Kardashev rating rose from Type ${formatRating(points[0].rating)} in ${points[0].year} to Type ${formatRating(points.at(-1)!.rating)} in ${points.at(-1)!.year}. Every year is listed in the table below.`}>
      {ticks.map((t)=><g key={t}><line x1={PAD.l} x2={W-PAD.r} y1={y(t)} y2={y(t)} stroke="var(--line)" strokeWidth="1"/><text x={PAD.l-8} y={y(t)+4} textAnchor="end" className="fill-[var(--muted)] text-[11px]">{t.toFixed(2)}</text></g>)}
      {yearTicks.map((year)=><text key={year} x={x(year)} y={H-8} textAnchor={year===x1?"end":"middle"} className="fill-[var(--muted)] text-[11px]">{year}</text>)}
      <path d={path} fill="none" stroke="var(--hue-6)" strokeWidth="2" strokeLinejoin="round"/>
      {points.map((p)=><g key={p.year}>
        <circle cx={x(p.year)} cy={y(p.rating)} r="9" fill="transparent"><title>{`${p.year}: Type ${formatRating(p.rating)}, ${Math.round(p.twh).toLocaleString("en-US")} TWh`}</title></circle>
        <circle cx={x(p.year)} cy={y(p.rating)} r="2.5" fill="var(--hue-6)" stroke="var(--surface)" strokeWidth="1" pointerEvents="none"/>
      </g>)}
    </svg>;
}

export function RatingHistory({points}:{points:readonly KardashevPoint[]}){
  if(points.length<2)return null;
  return <figure>
    <Drawing points={points} size={NARROW} className="sm:hidden"/>
    <Drawing points={points} size={WIDE} className="max-sm:hidden"/>
    <details className="mt-3">
      <summary className="meta cursor-pointer hover:text-ink">Every year as a table</summary>
      <div className="mt-3 max-h-72 overflow-y-auto">
        <table className="w-full text-left text-[13px]">
          <thead className="meta"><tr><th className="py-1 pr-4 font-normal">Year</th><th className="py-1 pr-4 font-normal">Energy used (TWh)</th><th className="py-1 font-normal">Rating</th></tr></thead>
          <tbody>{points.toReversed().map((p)=><tr key={p.year} className="border-t border-[var(--line)]"><td className="mono py-1 pr-4">{p.year}</td><td className="mono py-1 pr-4">{Math.round(p.twh).toLocaleString("en-US")}</td><td className="mono py-1">{formatRating(p.rating)}</td></tr>)}</tbody>
        </table>
      </div>
    </details>
  </figure>;
}
