// The two-faced clock on Drift's desk: NOW shows the real current year, HOME always shows 2045.
// A prop from the show's set, drawn as two small dials; nothing here is a forecast.

const TICKS=Array.from({length:12},(_,i)=>i*30);

function Dial({label,year,angle,tone}:{label:string;year:number;angle:number;tone:string}){
  return <figure className="flex flex-col items-center gap-3">
    <svg viewBox="0 0 120 120" className="w-full max-w-[9.5rem]" role="img" aria-label={`${label}: ${year}`}>
      <circle cx="60" cy="60" r="54" fill="var(--raised)" stroke="var(--line)" strokeWidth="1.5"/>
      <circle cx="60" cy="60" r="46" fill="none" stroke={tone} strokeOpacity=".35" strokeWidth="1" strokeDasharray="2 4"/>
      {TICKS.map((deg)=><line key={deg} x1="60" y1="10" x2="60" y2={deg%90===0?"18":"15"} stroke="var(--muted)" strokeWidth={deg%90===0?2:1.2} strokeLinecap="round" transform={`rotate(${deg} 60 60)`}/>)}
      <line x1="60" y1="60" x2="60" y2="24" stroke={tone} strokeWidth="2.5" strokeLinecap="round" transform={`rotate(${angle} 60 60)`}/>
      <circle cx="60" cy="60" r="3.5" fill={tone}/>
      <text x="60" y="86" textAnchor="middle" fontSize="15" fontWeight="300" letterSpacing="-.5" fill="var(--ink)" style={{fontVariantNumeric:"tabular-nums"}}>{year}</text>
    </svg>
    <figcaption className="eyebrow" style={{color:tone}}>{label}</figcaption>
  </figure>;
}

export function DeskClock({year}:{year:number}){
  return <div className="grid grid-cols-2 gap-4">
    <Dial label="Now" year={year} angle={300} tone="var(--sea)"/>
    <Dial label="Home" year={2045} angle={45} tone="var(--amber)"/>
  </div>;
}
