import {sparkGeometry} from "@/lib/data/dashboard/sparklines";

/** A small line of the card's own series, oldest at the left. The geometry is computed in lib, not here. */
export function Sparkline({spark,className="",width=160,height=36}:{spark:{points:{date:string;value:number}[];label:string};className?:string;width?:number;height?:number}){
  const geometry=sparkGeometry(spark.points.map((point)=>point.value),width,height);
  if(!geometry)return null;
  const first=spark.points[0],last=spark.points.at(-1)!;
  return <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className={`block h-9 w-full overflow-visible ${className}`} role="img" aria-label={`${spark.label}: from ${first.date} to ${last.date}`}>
    <path d={geometry.d} fill="none" stroke="var(--muted)" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
    <circle cx={geometry.end.x} cy={geometry.end.y} r={2.5} fill="var(--ink)"/>
  </svg>;
}
