import {toolCover} from "@/lib/arts/cover";
import type {ArtsKind,ArtsTool} from "@/lib/arts/tools";

const W=320,H=180;
const hsl=(hue:number,s:number,l:number,a=1)=>`hsl(${hue} ${s}% ${l}% / ${a})`;

/**
 * A tool card's cover: abstract art this site draws from the tool's key, in the style of its medium. Image tools get
 * overlapping light orbs, video tools a film strip with a playhead, music and voice a waveform. Nothing here is made
 * with the tool; the Arts page says so under the directory. Decorative to screen readers.
 */
export function ToolCover({tool}:{tool:ArtsTool}){
  return <div className="relative aspect-[16/6] overflow-hidden bg-[#0e0c16] sm:aspect-[16/9]">
    <CoverArt seed={tool.key} kind={tool.kind} closed={Boolean(tool.discontinued)}/>
    {tool.discontinued&&<span className="mono absolute right-3 top-3 rounded-full border border-white/30 px-2 py-0.5 text-[10px] tracking-[.08em] text-white/80 uppercase">Closed</span>}
  </div>;
}

/** The pattern itself, filling its parent (cropped to fill, centered). panels > 1 sets that many patterns side by side
 *  (each from its own seed), for a wide section banner, so nothing is stretched. */
export function CoverArt({seed,kind,closed=false,panels=1}:{seed:string;kind:ArtsKind;closed?:boolean;panels?:number}){
  if(panels<=1)return <Pattern seed={seed} kind={kind} className={`absolute inset-0 h-full w-full ${closed?"opacity-45 grayscale":""}`}/>;
  return <svg aria-hidden viewBox={`0 0 ${W*panels} ${H}`} preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
    {Array.from({length:panels},(_,i)=><Pattern key={i} seed={`${seed}-${i}`} kind={kind} x={i*W}/>)}
  </svg>;
}

function Pattern({seed,kind,className,x}:{seed:string;kind:ArtsKind;className?:string;x?:number}){
  const cover=toolCover(seed,kind);
  const id=`cover-${seed}`;
  return <>
    <svg aria-hidden x={x} width={x===undefined?undefined:W} height={x===undefined?undefined:H} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className={className}>
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={hsl(cover.hue,45,11)}/><stop offset="1" stopColor={hsl((cover.hue+30)%360,40,5)}/></linearGradient>
        {cover.orbs.map((orb,i)=><radialGradient key={i} id={`${id}-orb-${i}`}><stop offset="0" stopColor={hsl(orb.hue,95,70,orb.opacity)}/><stop offset=".55" stopColor={hsl(orb.hue,90,55,orb.opacity*.35)}/><stop offset="1" stopColor={hsl(orb.hue,90,50,0)}/></radialGradient>)}
        <linearGradient id={`${id}-bar`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={hsl(cover.hue,95,74)}/><stop offset="1" stopColor={hsl(Math.max(200,cover.hue-40),90,56)}/></linearGradient>
        <filter id={`${id}-grain`}><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .07 0"/></filter>
      </defs>
      <rect width={W} height={H} fill={`url(#${id}-bg)`}/>
      {kind==="image"&&<g style={{mixBlendMode:"screen"}}>
        {cover.orbs.map((orb,i)=><circle key={i} cx={orb.x} cy={orb.y} r={orb.r} fill={`url(#${id}-orb-${i})`}/>)}
        <line x1="0" y1={H*.68} x2={W} y2={H*.68} stroke="white" strokeOpacity=".18"/>
        <circle cx={cover.orbs[0].x} cy={cover.orbs[0].y} r="3" fill="white" fillOpacity=".85"/>
      </g>}
      {kind==="video"&&<g>
        <rect x="0" y="34" width={W} height="112" fill="black" fillOpacity=".55"/>
        {Array.from({length:22},(_,i)=><g key={i}><rect x={6+i*14.4} y="39" width="7" height="5" rx="1.2" fill="white" fillOpacity=".3"/><rect x={6+i*14.4} y="136" width="7" height="5" rx="1.2" fill="white" fillOpacity=".3"/></g>)}
        {cover.frames.map((frame,i)=>{const x=10+i*61;return <g key={i}>
          <rect x={x} y="50" width="56" height="80" rx="3" fill={hsl(frame.hue,55,22)}/>
          <circle cx={x+14+frame.shift*.6} cy={92-i*2} r={14+i} fill={hsl(frame.hue,95,68,.85)}/>
          <rect x={x} y="112" width="56" height="18" fill="black" fillOpacity=".25"/>
        </g>;})}
        <line x1="196" y1="28" x2="196" y2="152" stroke="white" strokeWidth="1.5"/>
        <path d="M191 26h10l-5 6z" fill="white"/>
        <text x="203" y="164" fontSize="10" fill="white" fillOpacity=".75" fontFamily="var(--font-mono)">{cover.timecode}</text>
      </g>}
      {kind==="music"&&<g>
        {cover.bars.map((bar,i)=>{const h=Math.max(2,bar*118);return <rect key={i} x={7+i*7} y={90-h/2} width="4" height={h} rx="2" fill={`url(#${id}-bar)`} fillOpacity={.55+bar*.45}/>;})}
        <line x1="0" y1="90" x2={W} y2="90" stroke="white" strokeOpacity=".12"/>
        <circle cx="16" cy="16" r="4" fill={hsl(cover.hue,95,70)}/>
      </g>}
      <rect width={W} height={H} filter={`url(#${id}-grain)`}/>
    </svg>
  </>;
}
