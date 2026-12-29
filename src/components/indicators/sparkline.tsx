import {sparkGeometry} from "@/lib/data/dashboard/sparklines";

/** A small line of the card's own series, oldest at the left. The geometry is computed in lib, not here. */
/** stroke: the line's color (muted by default); the end dot follows it. */
export function Sparkline({spark,className="",width=160,height=36,stroke="var(--muted)"}:{spark:{points:{date:string;value:number}[];label:string};className?:string;width?:number;height?:number;stroke?:string}){
  const geometry=sparkGeometry(spark.points.map((point)=>point.value),width,height);
  if(!geometry)return null;
  const first=spark.points[0],last=spark.points.at(-1)!;
  return <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className={`block h-9 w-full overflow-visible ${className}`} role="img" aria-label={`${spark.label}: from ${first.date} to ${last.date}`}>
    <path d={geometry.d} fill="none" stroke={stroke} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
    <circle cx={geometry.end.x} cy={geometry.end.y} r={2.5} fill={stroke==="var(--muted)"?"var(--ink)":stroke}/>
  </svg>;
}
