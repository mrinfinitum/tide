import type {RecordSeal as Seal} from "@/lib/frontier/record-seal";

// The record page's instrument: a seal drawn from the record itself. The outer ring is this version's sha256 digest,
// one tick per hex digit (longer for higher digits), so every version has its own; the four arcs inside are the
// recorded harm on each axis, three bands each; the centre is the severity tier. Decorative but exact: the same
// figures are written out on the page.

const C=200;
const r2=(n:number)=>Math.round(n*100)/100;
const polar=(r:number,deg:number)=>{const a=deg*Math.PI/180;return [r2(C+r*Math.sin(a)),r2(C-r*Math.cos(a))] as const;};
const arc=(r:number,d0:number,d1:number)=>{const [x0,y0]=polar(r,d0),[x1,y1]=polar(r,d1);return `M${x0} ${y0}A${r} ${r} 0 ${d1-d0>180?1:0} 1 ${x1} ${y1}`;};
const LABEL:Record<string,string>={physical:"Physical",economic:"Economic",legal_regulatory:"Legal",provenance_integrity:"Provenance"};
const BANDS=[128,140,152];

export function RecordSeal({seal,tierName,tone}:{seal:Seal;tierName:string;tone:"verified"|"scenario"|"muted"}){
  const ink=tone==="verified"?"#3ddbc4":tone==="scenario"?"#f2b33d":"rgba(255,255,255,.72)";
  return <svg aria-hidden viewBox="0 0 400 400" className="block size-full overflow-visible">
    <defs>
      <radialGradient id="seal-core"><stop offset="0" stopColor={ink} stopOpacity=".16"/><stop offset="1" stopColor={ink} stopOpacity="0"/></radialGradient>
      <filter id="seal-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    </defs>
    <circle cx={C} cy={C} r="118" fill="url(#seal-core)"/>

    {/* The digest, clockwise from the top. */}
    {seal.digits.map((digit,i)=>{const deg=i*360/64,[x0,y0]=polar(174,deg),[x1,y1]=polar(178+digit*1.25,deg);
      return <line key={i} x1={x0} y1={y0} x2={x1} y2={y1} stroke={ink} strokeOpacity={r2(.3+digit/15*.6)} strokeWidth="2.2" strokeLinecap="round"/>;})}
    <circle cx={C} cy={C} r="166" fill="none" stroke="rgba(255,255,255,.12)"/>

    {/* Harm by axis: a quarter each, filled bands for the recorded level; dashed when not assessed. */}
    {seal.axes.map((axis,q)=>{const d0=q*90+7,d1=q*90+83,[lx,ly]=polar(91,q*90+45),severe=axis.level==="severe";
      return <g key={axis.key}>
        {axis.assessed?BANDS.map((r,b)=><path key={r} d={arc(r,d0,d1)} fill="none" strokeWidth="7" strokeLinecap="round"
          stroke={b<axis.steps?(severe?"#ff6b7d":ink):"rgba(255,255,255,.09)"} filter={b<axis.steps?"url(#seal-glow)":undefined}/>)
          :<path d={arc(140,d0,d1)} fill="none" stroke="rgba(255,255,255,.3)" strokeWidth="1.5" strokeDasharray="2 5" strokeLinecap="round"/>}
        <text x={lx} y={ly} textAnchor="middle" dominantBaseline="middle" className="mono" fontSize="11" letterSpacing=".06em" fill={axis.assessed?"rgba(255,255,255,.62)":"rgba(255,255,255,.35)"}>{LABEL[axis.key].toUpperCase()}</text>
      </g>;})}

    {/* Severity tier, with its place on the four-step scale. */}
    <text x={C} y={C-6} textAnchor="middle" className="number" fontSize="62" letterSpacing="-2" fill="#f4f4f4">{seal.tierCode}</text>
    <text x={C} y={C+24} textAnchor="middle" fontSize="13" fill="rgba(255,255,255,.65)">{tierName}</text>
    {[0,1,2,3].map((i)=><circle key={i} cx={C-21+i*14} cy={C+44} r="3.2" fill={i===seal.tierIndex?ink:"rgba(255,255,255,.18)"} filter={i===seal.tierIndex?"url(#seal-glow)":undefined}/>)}
  </svg>;
}
