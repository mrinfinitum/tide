import {ARTS_KINDS, toolsOfKind} from "@/lib/arts/tools";

const C = 260;
const R = 132;
const r2 = (n: number) => Math.round(n * 100) / 100;
const polar = (radius: number, deg: number) => {const a = (deg - 90) * Math.PI / 180; return {x: r2(C + radius * Math.cos(a)), y: r2(C + radius * Math.sin(a))};};
const arc = (radius: number, from: number, to: number) => {const a = polar(radius, from), b = polar(radius, to); return `M${a.x} ${a.y}A${radius} ${radius} 0 ${to - from > 180 ? 1 : 0} 1 ${b.x} ${b.y}`;};
const TICKS = Array.from({length: 72}, (_, i) => {const deg = i * 5; const long = i % 6 === 0; return {a: polar(long ? 188 : 192, deg), b: polar(198, deg), long};});

const SHORT: Record<string, string> = {music: "Music & voice"};

/**
 * The Arts header's ring: every tool the page lists, one node each, in three arcs by medium (image, video, music and
 * voice). It reads straight from the tool list, so a tool added there appears here. A tool its maker shut down is a
 * hollow dashed node. Each node jumps to its medium's section below. No ranking: the order is the list's own.
 */
export function ArtsRing() {
  const media = ARTS_KINDS.map((kind, index) => {
    const from = index * 120 + 8, to = (index + 1) * 120 - 8;
    const tools = toolsOfKind(kind.key);
    return {kind, from, to, tools: tools.map((tool, i) => ({tool, deg: from + (i + .5) * (to - from) / tools.length}))};
  });
  const live = media.reduce((sum, medium) => sum + medium.tools.filter(({tool}) => !tool.discontinued).length, 0);
  const closed = media.reduce((sum, medium) => sum + medium.tools.filter(({tool}) => tool.discontinued).length, 0);
  return <figure className="min-w-0">
    <svg viewBox="0 0 520 520" role="img" aria-labelledby="arts-ring-title" className="mx-auto block w-full max-w-[30rem] overflow-visible lg:mr-0">
      <title id="arts-ring-title">{`${live} tools in use across ${ARTS_KINDS.length} media${closed ? `, ${closed} shut down` : ""}: ${media.map((m) => `${m.kind.title}: ${m.tools.map(({tool}) => tool.name + (tool.discontinued ? " (shut down)" : "")).join(", ")}`).join("; ")}.`}</title>
      <circle cx={C} cy={C} r="150" fill="url(#arts-core)"/>
      <defs><radialGradient id="arts-core"><stop offset="0" stopColor="var(--glow-a)" stopOpacity=".28"/><stop offset="1" stopColor="var(--glow-a)" stopOpacity="0"/></radialGradient></defs>
      {TICKS.map((tick, i) => <line key={i} x1={tick.a.x} y1={tick.a.y} x2={tick.b.x} y2={tick.b.y} stroke="white" strokeOpacity={tick.long ? .4 : .16} strokeWidth="1"/>)}
      <circle cx={C} cy={C} r="96" fill="none" stroke="white" strokeOpacity=".14" strokeDasharray="2 5"/>
      {media.map(({kind, from, to, tools}) => {
        // The medium's name runs along the inside of its arc; on the lower half the path runs the other way so the text
        // reads left to right.
        const mid = (from + to) / 2, low = mid > 90 && mid < 270;
        const a = polar(110, low ? to : from), b = polar(110, low ? from : to);
        return <g key={kind.key}>
          <a href={`#arts-${kind.key}`}>
            <path d={arc(R, from, to)} fill="none" stroke="var(--glow-a)" strokeOpacity=".7" strokeWidth="3" strokeLinecap="round"/>
            <path id={`arts-arc-${kind.key}`} d={`M${a.x} ${a.y}A110 110 0 0 ${low ? 0 : 1} ${b.x} ${b.y}`} fill="none"/>
            <text fontSize="11" letterSpacing="1.4" fill="white" fillOpacity=".62" className="mono uppercase max-sm:text-[14px]" dominantBaseline={low ? "hanging" : "auto"}><textPath href={`#arts-arc-${kind.key}`} startOffset="50%" textAnchor="middle">{SHORT[kind.key] ?? kind.title}</textPath></text>
          </a>
          {tools.map(({tool, deg}) => {
            const node = polar(R, deg), label = polar(R + 24, deg);
            const side = Math.sin((deg) * Math.PI / 180);
            const anchor = side > .25 ? "start" : side < -.25 ? "end" : "middle";
            const dy = Math.abs(side) <= .25 ? (Math.cos(deg * Math.PI / 180) > 0 ? -4 : 12) : 4;
            return <a key={tool.key} href={`#arts-${kind.key}`}>
              <circle cx={node.x} cy={node.y} r="9" fill="#12101a"/>
              <circle cx={node.x} cy={node.y} r="6" fill={tool.discontinued ? "none" : "white"} stroke={tool.discontinued ? "white" : "var(--glow-a)"} strokeOpacity={tool.discontinued ? .55 : 1} strokeWidth={tool.discontinued ? 1.2 : 3} strokeDasharray={tool.discontinued ? "2 2" : undefined}/>
              <text x={label.x} y={r2(label.y + dy)} textAnchor={anchor} fontSize="13" className="max-sm:text-[17px]" fill="white" fillOpacity={tool.discontinued ? .5 : .92}>{tool.name}{tool.discontinued && <tspan fontSize="10.5" fillOpacity=".7" dx="5" className="max-sm:text-[14px]">shut down</tspan>}</text>
            </a>;
          })}
        </g>;
      })}
      <text x={C} y={C - 6} textAnchor="middle" fontSize="64" fontWeight="300" fill="white" className="number">{live}</text>
      <text x={C} y={C + 24} textAnchor="middle" fontSize="12" fill="white" fillOpacity=".7">tools in use</text>
      <text x={C} y={C + 42} textAnchor="middle" fontSize="11" fill="white" fillOpacity=".5" className="mono uppercase" letterSpacing="1">{ARTS_KINDS.length} media</text>
    </svg>
    <figcaption className="mx-auto mt-3 max-w-[30rem] text-[12px] leading-5 text-inverse-muted lg:mr-0">Every tool listed below, by medium, in the list&apos;s own order: no ranking by use. A dashed node is a tool its maker has shut down.</figcaption>
  </figure>;
}
