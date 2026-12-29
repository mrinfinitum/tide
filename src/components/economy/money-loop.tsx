import {flowShares,usdShort,type FlowKind} from "@/lib/economy/circular-deals";

// The Circular deals header's instrument: all disclosed money in the binding deals as one loop. The blue arc is money
// put into AI labs; the orange arc is what the labs committed to spend back on chips and cloud. Both arcs share one
// scale (lib/economy/circular-deals.ts flowShares), and the arrowheads run clockwise so the loop reads as a circle.
const SIZE=320,C=SIZE/2,R=128,STROKE=20,GAP=4;
const COLOR:Record<FlowKind,string>={investment:"var(--hue-1)",spending:"var(--hue-2)"};
const point=(deg:number)=>{const rad=(deg-90)*Math.PI/180;return `${(C+R*Math.cos(rad)).toFixed(2)} ${(C+R*Math.sin(rad)).toFixed(2)}`;};
const arc=(from:number,to:number)=>`M ${point(from)} A ${R} ${R} 0 ${to-from>180?1:0} 1 ${point(to)}`;

export function MoneyLoop({totals,deals}:{totals:Record<FlowKind,number>;deals:number}){
  const shares=flowShares(totals);
  const split=shares.investment*360;
  const arcs:{kind:FlowKind;d:string}[]=[
    {kind:"investment",d:arc(GAP,split-GAP-6)},
    {kind:"spending",d:arc(split+GAP,360-GAP-6)},
  ];
  return <figure className="mx-auto w-full max-w-[16.5rem]">
    <div className="relative" role="img" aria-label={`In ${deals} binding deals, ${usdShort(totals.investment)} was put into AI labs and ${usdShort(totals.spending)} was committed back on chips and cloud.`}>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="w-full overflow-visible" aria-hidden>
        <defs>{arcs.map(({kind})=><marker key={kind} id={`loop-${kind}`} viewBox="0 0 10 10" refX="3" refY="5" markerWidth="1.8" markerHeight="1.8" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill={COLOR[kind]}/></marker>)}</defs>
        <circle cx={C} cy={C} r={R} fill="none" stroke="rgba(255,255,255,.06)" strokeWidth={STROKE}/>
        {arcs.map(({kind,d})=><path key={kind} d={d} fill="none" stroke={COLOR[kind]} strokeWidth={STROKE} markerEnd={`url(#loop-${kind})`}/>)}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <p className="flex items-center gap-2 text-[10.5px] font-medium uppercase tracking-[.14em] text-inverse-muted"><span aria-hidden className="h-2 w-2 rounded-full" style={{background:COLOR.investment}}/>Put in</p>
        <p className="number mt-1 text-[2.1rem] leading-none">{usdShort(totals.investment)}</p>
        <span aria-hidden className="my-2.5 h-px w-14 bg-white/15"/>
        <p className="flex items-center gap-2 text-[10.5px] font-medium uppercase tracking-[.14em] text-inverse-muted"><span aria-hidden className="h-2 w-2 rounded-full" style={{background:COLOR.spending}}/>Committed back</p>
        <p className="number mt-1 text-[2.1rem] leading-none">{usdShort(totals.spending)}</p>
      </div>
    </div>
    <figcaption className="mt-4 text-center text-[13px] leading-5 text-inverse-muted">Disclosed money in {deals} binding deals, on one scale. Blue: stakes, warrants and guarantees put into AI labs. Orange: what the labs committed to spend back on chips and cloud.</figcaption>
  </figure>;
}
