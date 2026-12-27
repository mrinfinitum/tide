import {formatRating} from "@/lib/kardashev/scale";

// The hero's gauge: Sagan's rating as an arc from Type 0 to Type I. The rating is computed in lib/kardashev; this
// only draws it. The number in the middle carries the value, so the arc is never the only cue.
export function KardashevDial({rating,year}:{rating:number;year:number}){
  const r=88,c=2*Math.PI*r,sweep=0.75; // a three-quarter ring, open at the bottom
  const fill=Math.max(0,Math.min(1,rating));
  return <figure className="mx-auto w-full max-w-[22rem]">
    <svg viewBox="0 0 220 220" className="w-full" role="img" aria-label={`Humanity is Type ${formatRating(rating)} on the Kardashev scale, ${Math.round(fill*100)} percent of the way from Type 0 to Type I on Sagan's logarithmic scale, as of ${year}.`}>
      <g transform="rotate(135 110 110)">
        <circle cx="110" cy="110" r={r} fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="14" strokeLinecap="round" strokeDasharray={`${c*sweep} ${c}`}/>
        <circle cx="110" cy="110" r={r} fill="none" stroke="var(--hue-6)" strokeWidth="14" strokeLinecap="round" strokeDasharray={`${c*sweep*fill} ${c}`}/>
      </g>
      <text x="110" y="100" textAnchor="middle" className="fill-[var(--inverse-muted,#b9bcc1)] text-[11px] uppercase tracking-[.14em]">Type</text>
      <text x="110" y="136" textAnchor="middle" className="number fill-current text-[44px]">{formatRating(rating)}</text>
      <text x="44" y="200" textAnchor="middle" className="fill-[var(--inverse-muted,#b9bcc1)] text-[11px]">0</text>
      <text x="176" y="200" textAnchor="middle" className="fill-[var(--inverse-muted,#b9bcc1)] text-[11px]">I</text>
    </svg>
    <figcaption className="meta mt-1 text-center !text-inverse-muted">Humanity in {year}, on Sagan&apos;s logarithmic scale from Type 0 to Type I.</figcaption>
  </figure>;
}
