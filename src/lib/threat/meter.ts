// Geometry for the segmented Threat Index meter. Pure and deterministic, so the
// drawing always matches the stored score and the level thresholds in the engine config.

export interface MeterLevel { min:number; label:string }

export interface MeterSegment {
  index:number;
  /** Score range this segment covers, [from, to). */
  from:number;
  to:number;
  filled:boolean;
  level:string;
  path:string;
}

export interface MeterGeometry {
  segments:MeterSegment[];
  /** Level whose band the score falls in, or null when there is no score. */
  activeLevel:string|null;
  /** Label anchor points at the two ends of the arc. */
  ends:{start:{x:number;y:number};end:{x:number;y:number}};
}

export interface MeterOptions {
  segments?:number;
  /** Total sweep in degrees, centered on the bottom gap. */
  sweep?:number;
  size?:number;
  thickness?:number;
  /** Gap between segments in degrees. */
  gap?:number;
}

const round=(value:number)=>Number(value.toFixed(2));

function polar(cx:number,cy:number,radius:number,degrees:number){
  const radians=(degrees*Math.PI)/180;
  return {x:round(cx+radius*Math.cos(radians)),y:round(cy+radius*Math.sin(radians))};
}

/** Annular sector between two angles (SVG degrees: 0 = 3 o'clock, clockwise). */
export function sectorPath(cx:number,cy:number,inner:number,outer:number,startDeg:number,endDeg:number){
  const large=endDeg-startDeg>180?1:0;
  const a=polar(cx,cy,outer,startDeg),b=polar(cx,cy,outer,endDeg),c=polar(cx,cy,inner,endDeg),d=polar(cx,cy,inner,startDeg);
  return `M${a.x},${a.y} A${outer},${outer} 0 ${large} 1 ${b.x},${b.y} L${c.x},${c.y} A${inner},${inner} 0 ${large} 0 ${d.x},${d.y} Z`;
}

export function levelFor(value:number,levels:readonly MeterLevel[]){
  return [...levels].sort((a,b)=>b.min-a.min).find((level)=>value>=level.min)?.label??levels[levels.length-1]?.label??"";
}

export function buildMeter(score:number|null,levels:readonly MeterLevel[],options:MeterOptions={}):MeterGeometry{
  const count=options.segments??20,sweep=options.sweep??270,size=options.size??320,thickness=options.thickness??34,gap=options.gap??2.4;
  const cx=size/2,cy=size/2,outer=size/2-2,inner=outer-thickness;
  const start=90+(360-sweep)/2;
  const step=sweep/count,span=100/count;
  const value=score===null?null:Math.max(0,Math.min(100,score));
  const segments=Array.from({length:count},(_,index):MeterSegment=>{
    const from=round(index*span),to=round((index+1)*span);
    const a=start+index*step+gap/2,b=start+(index+1)*step-gap/2;
    return {index,from,to,filled:value!==null&&value>from,level:levelFor(from,levels),path:sectorPath(cx,cy,inner,outer,a,b)};
  });
  const labelRadius=inner+thickness/2;
  return {segments,activeLevel:value===null?null:levelFor(value,levels),ends:{start:polar(cx,cy+18,labelRadius,start),end:polar(cx,cy+18,labelRadius,start+sweep)}};
}
