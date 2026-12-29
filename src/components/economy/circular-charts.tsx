"use client";

import {useState,type ReactNode} from "react";

/** Logo tiles rendered on the server (CompanyMark), keyed by company; companies without one show their name alone. */
export type CompanyMarks=Readonly<Record<string,ReactNode>>;
/** Logo files for the SVG network, keyed by company: drawn inside the node instead of the name. */
export type NodeLogos=Readonly<Record<string,{src:string;width:number;height:number}>>;
import {companyDeals,dealDate,hubNodes,ringEdges,ringNodes,usdShort,type Deal,type DealCompany,type DealLoop,type FlowKind} from "@/lib/economy/circular-deals";

/** Investment in blue, spending back in orange: the site's first two identity hues, validated as a pair. */
export const KIND_COLOR:Record<FlowKind,string>={investment:"var(--hue-1)",spending:"var(--hue-2)"};
export const KIND_LABEL:Record<FlowKind,string>={investment:"Invests in",spending:"Spends on"};

const amount=(deal:Deal)=>deal.amountUsd===null?"Undisclosed":`${deal.upTo?"Up to ":""}${usdShort(deal.amountUsd)}`;

export function KindLegend(){
  return <p aria-hidden className="flex flex-wrap gap-x-5 gap-y-1 text-[13px]">{(Object.keys(KIND_COLOR) as FlowKind[]).map((kind)=><span key={kind} className="inline-flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{background:KIND_COLOR[kind]}}/>{kind==="investment"?"Investment: stakes, warrants, backstops":"Spending back: chips and cloud"}</span>)}</p>;
}

/** The AI labs as large circles in the middle, the chip makers and clouds as logos on an outer ring, one arrow per deal
 *  from payer to payee; line width grows with the amount. Point at, focus or tap an arrow and its deal fills the card
 *  beside the chart; a tap pins it. The deal table below carries the same facts. */
const SIDE=86,SIZE=640,RING=250,NODE=30,HUB=62,HUB_RING=92;

const sourceDate=(iso:string)=>dealDate(iso.slice(0,10));

export function DealRing({companies,ring,hubs,deals,logos={},marks={}}:{companies:readonly DealCompany[];ring:readonly string[];hubs:readonly {key:string;angle:number}[];deals:readonly Deal[];logos?:NodeLogos;marks?:CompanyMarks}){
  const cx=SIZE/2,cy=SIZE/2;
  const nodes=[...ringNodes(ring,cx,cy,RING,NODE),...hubNodes(hubs,cx,cy,HUB_RING,HUB)];
  const edges=ringEdges(nodes,deals,{gap:7,maxWidth:7,minWidth:1.6}).toSorted((a,b)=>b.width-a.width);
  const company=new Map(companies.map((item)=>[item.key,item]));
  const [hover,setHover]=useState<string|null>(null);
  const [pinned,setPinned]=useState<string|null>(null);
  const [hoverCompany,setHoverCompany]=useState<string|null>(null);
  const [pinnedCompany,setPinnedCompany]=useState<string|null>(null);
  const active=hover??pinned;
  const shown=deals.find((deal)=>deal.id===active);
  const focusCompany=hoverCompany??pinnedCompany;
  const summary=focusCompany?companyDeals(focusCompany,deals):undefined;
  const lit=(deal:Deal)=>active?deal.id===active:focusCompany?deal.from===focusCompany||deal.to===focusCompany:true;
  const pickCompany=(key:string)=>{setPinned(null);setPinnedCompany((now)=>now===key?null:key);};
  const clearAll=()=>{setPinned(null);setPinnedCompany(null);};
  // With a deal or company in focus, the companies outside it fade back.
  const inFocus=new Set(shown?[shown.from,shown.to]:summary?[summary.key,...summary.deals.flatMap((deal)=>[deal.from,deal.to])]:[]);
  const faded=(key:string)=>inFocus.size>0&&!inFocus.has(key);
  const logoIn=(key:string,x:number,y:number,maxW:number,maxH:number)=>{const logo=logos[key];if(!logo)return null;const fit=Math.min(maxW/logo.width,maxH/logo.height);const w=logo.width*fit,h=logo.height*fit;return <image href={logo.src} x={x-w/2} y={y-h/2} width={w} height={h} preserveAspectRatio="xMidYMid meet"/>;};
  const pill=(x:number,y:number,text:string,anchor:"start"|"end"|"middle")=>{const w=text.length*8.4+16;const left=anchor==="start"?x:anchor==="end"?x-w:x-w/2;return <g><rect x={left} y={y-12} width={w} height={23} rx={6} className="fill-[var(--chip)]"/><text x={left+w/2} y={y+4.5} textAnchor="middle" className="fill-[var(--muted)] text-[12.5px] font-medium uppercase tracking-wider">{text}</text></g>;};
  return <figure className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,19.5rem)] lg:items-start">
    <svg viewBox={`${-SIDE} 0 ${SIZE+2*SIDE} ${SIZE}`} className="mx-auto block h-auto w-full max-w-[42rem] lg:self-center" role="img" aria-label={`${deals.length} deals among ${companies.length} companies, drawn as arrows from payer to payee. The table below lists each one.`}
      onClick={(event)=>{if(event.target===event.currentTarget)clearAll();}}>
      <defs>
        <filter id="node-lift" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="6" stdDeviation="7" floodColor="#000" floodOpacity="0.35"/></filter>
        <radialGradient id="hub-fill" cx="50%" cy="30%" r="75%"><stop offset="0%" stopColor="var(--ink)" stopOpacity="0.1"/><stop offset="100%" stopColor="var(--ink)" stopOpacity="0.015"/></radialGradient>
        {(Object.keys(KIND_COLOR) as FlowKind[]).map((kind)=><marker key={kind} id={`arrow-${kind}`} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill={KIND_COLOR[kind]}/></marker>)}
      </defs>
      {/* The outer track the suppliers sit on. */}
      <circle cx={cx} cy={cy} r={RING} fill="none" stroke="var(--line)" strokeWidth={14} opacity={0.45}/>
      <circle cx={cx} cy={cy} r={RING} fill="none" stroke="var(--ink)" strokeWidth={1} strokeDasharray="2 7" opacity={0.18}/>
      {edges.map((edge)=>{const on=lit(edge.deal),here=edge.deal.id===active;return <g key={edge.deal.id}>
        <path d={edge.d} fill="none" stroke={KIND_COLOR[edge.deal.kind]} strokeWidth={here?edge.width+1.5:edge.width} strokeLinecap="round" strokeDasharray={edge.deal.amountUsd===null?"5 4":undefined} markerEnd={`url(#arrow-${edge.deal.kind})`} opacity={on?(here||focusCompany?1:0.72):0.08} className="transition-[opacity,stroke-width] duration-200 ease-out"/>
        {/* A wider invisible stroke is the target, so thin deals are easy to point at or tap. */}
        <path d={edge.d} fill="none" stroke="transparent" strokeWidth={Math.max(16,edge.width+12)} tabIndex={0} role="button" aria-pressed={pinned===edge.deal.id}
          aria-label={`${company.get(edge.deal.from)?.name} ${KIND_LABEL[edge.deal.kind].toLowerCase()} ${company.get(edge.deal.to)?.name}: ${edge.deal.what}, ${amount(edge.deal)}`}
          onMouseEnter={()=>setHover(edge.deal.id)} onMouseLeave={()=>setHover(null)} onFocus={()=>setHover(edge.deal.id)} onBlur={()=>setHover(null)}
          onClick={()=>setPinned((now)=>now===edge.deal.id?null:edge.deal.id)} onKeyDown={(event)=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();setPinned((now)=>now===edge.deal.id?null:edge.deal.id);}if(event.key==="Escape")setPinned(null);}}
          className="cursor-pointer outline-none focus-visible:stroke-[var(--ink)] focus-visible:[stroke-opacity:.22]"/>
      </g>;})}
      {nodes.map((node)=>{const item=company.get(node.key)!;const logo=logos[node.key];
        // A company is a button: point at it to pick out its deals, click or press Enter to keep its card open.
        const hoverProps={role:"button",tabIndex:0,"aria-pressed":pinnedCompany===node.key,"aria-label":`${item.name}: show its deals`,className:"group/node cursor-pointer outline-none transition-opacity duration-200",
          onMouseEnter:()=>setHoverCompany(node.key),onMouseLeave:()=>setHoverCompany(null),onFocus:()=>setHoverCompany(node.key),onBlur:()=>setHoverCompany(null),
          onClick:()=>pickCompany(node.key),onKeyDown:(event:React.KeyboardEvent)=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();pickCompany(node.key);}if(event.key==="Escape")clearAll();}};
        const ring=(r:number)=><>
          <circle cx={node.x} cy={node.y} r={r+7} fill="none" stroke="var(--ink)" strokeWidth={1.5} opacity={pinnedCompany===node.key?0.55:0} className="transition-opacity duration-200"/>
          <circle cx={node.x} cy={node.y} r={r+7} fill="none" stroke="var(--ink)" strokeWidth={2} strokeDasharray="3 4" className="opacity-0 group-focus-visible/node:opacity-80"/>
        </>;
        if(node.hub)return <g key={node.key} {...hoverProps} opacity={faded(node.key)?0.35:1}>
          {ring(HUB)}
          <circle cx={node.x} cy={node.y} r={HUB} className="fill-[var(--raised)]" filter="url(#node-lift)"/>
          <circle cx={node.x} cy={node.y} r={HUB} fill="url(#hub-fill)" stroke="var(--ink)" strokeOpacity={focusCompany===node.key?0.8:0.28} strokeWidth={1.5} className="transition-[stroke-opacity] duration-200"/>
          {logo
            ?<><rect x={node.x-40} y={node.y-34} width={80} height={40} rx={10} fill="#ffffff"/>{logoIn(node.key,node.x,node.y-14,64,26)}</>
            :<text x={node.x} y={node.y-8} textAnchor="middle" className="fill-[var(--ink)] text-[17px] font-medium">{item.name}</text>}
          {pill(node.x,node.y+26,item.role,"middle")}
        </g>;
        const right=Math.cos(node.angle)>-0.2,top=Math.sin(node.angle)<-0.9;
        const lx=node.x+(right?NODE+12:-(NODE+12));
        return <g key={node.key} {...hoverProps} opacity={faded(node.key)?0.35:1}>
          {ring(NODE)}
          <circle cx={node.x} cy={node.y} r={NODE} fill={logo?"#ffffff":"var(--raised)"} stroke={focusCompany===node.key?"var(--ink)":"var(--canvas)"} strokeWidth={2} filter="url(#node-lift)"/>
          {logo?logoIn(node.key,node.x,node.y,44,26):<text x={node.x} y={node.y+4} textAnchor="middle" className="fill-[var(--ink)] text-[9.5px] font-semibold">{item.name}</text>}
          {top
            ?<><text x={lx} y={node.y-5} textAnchor="start" className="fill-[var(--ink)] text-[19px] font-medium">{item.name}</text>{pill(lx,node.y+18,item.role,"start")}</>
            :<><text x={lx} y={node.y-5} textAnchor={right?"start":"end"} className="fill-[var(--ink)] text-[19px] font-medium">{item.name}</text>{pill(lx,node.y+18,item.role,right?"start":"end")}</>}
        </g>;})}
    </svg>
    <figcaption aria-live="polite" className="rounded-[18px] bg-[var(--raised)] p-6 shadow-[inset_0_0_0_1px_var(--line)] lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:min-h-[26rem] lg:overflow-y-auto md:p-7">
      <div key={shown?.id??summary?.key??"intro"} className={shown||summary?"motion-safe:animate-[menu-in_.22s_ease-out]":undefined}>
      {shown?<DealCard deal={shown} pinned={Boolean(pinned)&&!hover} company={company} marks={marks} onClose={()=>setPinned(null)} backTo={pinnedCompany?company.get(pinnedCompany)?.name:undefined}/>
        :summary?<CompanyCard summary={summary} company={company} marks={marks} pinned={pinnedCompany===summary.key} onClose={()=>setPinnedCompany(null)} onPick={(id)=>setPinned(id)} onHover={setHover}/>
        :<>
          <p className="eyebrow">The deal card</p>
          <p className="mt-3 text-[22px] font-medium leading-snug tracking-[-.01em]">Pick a company or an arrow.</p>
          <p className="mt-3 text-[15px] leading-7 text-muted">A company shows what it pays out, what it takes in and each of its deals. An arrow runs from the company paying to the one receiving.</p>
          <ul className="mt-5 space-y-2 text-[13px]">
            {(Object.keys(KIND_COLOR) as FlowKind[]).map((kind)=><li key={kind} className="flex items-center gap-3"><svg aria-hidden width="34" height="8"><line x1="1" y1="4" x2="33" y2="4" stroke={KIND_COLOR[kind]} strokeWidth="3" strokeLinecap="round"/></svg>{kind==="investment"?"Money in: stakes, warrants, guarantees":"Money committed back: chips and cloud"}</li>)}
            <li className="flex items-center gap-3"><svg aria-hidden width="34" height="8"><line x1="1" y1="4" x2="33" y2="4" stroke="var(--muted)" strokeWidth="2" strokeDasharray="5 4"/></svg>No figure disclosed</li>
          </ul>
          <p className="eyebrow mt-6">Start with a company</p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">{[...hubs.map((hub)=>hub.key),...ring].map((key)=><button key={key} type="button" onClick={()=>pickCompany(key)}
            className="pill pill-sm text-muted hover:text-ink">{company.get(key)?.name}</button>)}</div>
        </>}
      </div>
    </figcaption>
  </figure>;
}

/** The deal in focus, large: who pays whom, how much, what for, where it stands and the sources. */
function DealCard({deal,pinned,company,marks,onClose,backTo}:{deal:Deal;pinned:boolean;company:ReadonlyMap<string,DealCompany>;marks:CompanyMarks;onClose:()=>void;backTo?:string}){
  return <>
      {backTo&&<button type="button" onClick={onClose} className="mb-4 text-[13px] text-muted hover:text-ink">← Back to {backTo}</button>}
      <div className="flex items-center justify-between gap-3">
        <p className="inline-flex items-center gap-2 text-[13px] font-medium"><span className="h-2.5 w-2.5 rounded-full" style={{background:KIND_COLOR[deal.kind]}}/>{deal.kind==="investment"?"Investment":"Spending back"}</p>
        {pinned&&!backTo&&<button type="button" onClick={onClose} className="text-[12px] text-muted underline underline-offset-2 hover:text-ink">Unpin</button>}
      </div>
      <p className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-2 text-[22px] font-medium leading-tight tracking-[-.01em]">
        <span className="inline-flex items-center gap-2.5">{marks[deal.from]}{company.get(deal.from)?.name}</span>
        <span aria-label="to" className="text-muted">→</span>
        <span className="inline-flex items-center gap-2.5">{marks[deal.to]}{company.get(deal.to)?.name}</span>
      </p>
      <p className="number mt-5 text-[clamp(2.2rem,4vw,3rem)] leading-none tracking-[-.02em]" style={{color:KIND_COLOR[deal.kind]}}>
        {deal.amountUsd===null?<span className="text-[1.4rem] text-muted">No figure disclosed</span>:<>{deal.upTo&&<span className="mr-2 align-middle text-[1.1rem] text-muted">Up to</span>}{usdShort(deal.amountUsd)}</>}
      </p>
      <p className="mt-4 text-[16px] leading-7">{deal.what}{deal.horizon?(deal.horizon.startsWith("to ")?`, running ${deal.horizon}`:`, over ${deal.horizon}`):""}.</p>
      {deal.note&&<p className="mt-2 text-[14px] leading-6 text-muted">{deal.note}</p>}
      <p className="mt-4 text-[13px] text-muted">Announced {dealDate(deal.announced)}</p>
      <p className="mt-2 rounded-[10px] bg-[var(--chip)] px-3 py-2 text-[13.5px] leading-5"><span className="text-muted">Status: </span>{deal.status}</p>
      <ul className="mt-4 space-y-1 border-t border-[var(--line)] pt-4 text-[13px]">{deal.sources.map((source)=><li key={source.url}><a href={source.url} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink">{source.name}</a>{source.publishedAt&&<span className="text-muted"> · {sourceDate(source.publishedAt)}</span>}</li>)}</ul>
    </>;
}

const total=(value:number,upTo:boolean,undisclosed:number)=><>
  {value>0&&upTo&&<span className="block text-[12px] text-muted">up to</span>}
  <span className="number block whitespace-nowrap text-[1.9rem] leading-none tracking-[-.02em]">{value>0?usdShort(value):<span className="text-[1.1rem] text-muted">{undisclosed?"No figure":"None"}</span>}</span>
  {undisclosed>0&&<span className="mt-1 block text-[12px] text-muted">+ {undisclosed} undisclosed</span>}
</>;

/** One company, large: what it pays out and takes in across the chart's deals, and each deal, which opens its own card. */
function CompanyCard({summary,company,marks,pinned,onClose,onPick,onHover}:{summary:ReturnType<typeof companyDeals>;company:ReadonlyMap<string,DealCompany>;marks:CompanyMarks;pinned:boolean;onClose:()=>void;onPick:(id:string)=>void;onHover:(id:string|null)=>void}){
  const self=company.get(summary.key);
  return <>
    <div className="flex items-center justify-between gap-3">
      <p className="rounded-[6px] bg-[var(--chip)] px-2 py-0.5 text-[12px] font-medium uppercase tracking-wider text-muted">{self?.role}</p>
      {pinned&&<button type="button" onClick={onClose} className="text-[12px] text-muted underline underline-offset-2 hover:text-ink">Close</button>}
    </div>
    <p className="mt-4 flex items-center gap-3 text-[26px] font-medium leading-tight tracking-[-.01em]">{marks[summary.key]}{self?.name}</p>
    <div className="mt-5 grid grid-cols-2 gap-2">
      <p className="rounded-[12px] bg-[var(--chip)] p-3.5"><span className="mb-2 block text-[12px] text-muted">Pays out</span>{total(summary.paysOut,summary.paysUpTo,summary.paysUndisclosed)}</p>
      <p className="rounded-[12px] bg-[var(--chip)] p-3.5"><span className="mb-2 block text-[12px] text-muted">Takes in</span>{total(summary.receives,summary.receivesUpTo,summary.receivesUndisclosed)}</p>
    </div>
    <p className="eyebrow mt-6">{summary.deals.length} {summary.deals.length===1?"deal":"deals"} · select one for its card</p>
    <ul className="mt-2 divide-y divide-[var(--line)]">{summary.deals.map((deal)=>{const pays=deal.from===summary.key;const other=company.get(pays?deal.to:deal.from);const source=deal.sources[0];
      return <li key={deal.id} className="py-2.5">
        <button type="button" onClick={()=>onPick(deal.id)} onMouseEnter={()=>onHover(deal.id)} onMouseLeave={()=>onHover(null)} onFocus={()=>onHover(deal.id)} onBlur={()=>onHover(null)}
          className="group flex w-full items-start gap-2.5 text-left">
          <span aria-hidden className="mt-[.45rem] h-2 w-2 shrink-0 rounded-full" style={{background:KIND_COLOR[deal.kind]}}/>
          <span className="min-w-0 grow"><span className="block text-[14px] font-medium leading-snug group-hover:underline">{pays?"To":"From"} {other?.name}</span><span className="block text-[12.5px] leading-snug text-muted">{deal.what}</span></span>
          <span className="number shrink-0 text-[14px]">{amount(deal)}</span>
        </button>
        {source&&<a href={source.url} target="_blank" rel="noreferrer" className="ml-[1.1rem] mt-1 inline-block text-[12px] text-muted underline underline-offset-2 hover:text-ink">{source.name}</a>}
      </li>;})}</ul>
  </>;
}

/** Each loop as a pair of bars: what the investor put in, and what the recipient committed to spend back with it. */
export function LoopBars({loops,companies,marks={}}:{loops:readonly DealLoop[];companies:readonly DealCompany[];marks?:CompanyMarks}){
  const name=new Map(companies.map((company)=>[company.key,company.name]));
  const largest=Math.max(1,...loops.flatMap((loop)=>[loop.invested,loop.spentBack]));
  const bar=(value:number,kind:FlowKind,label:string,upTo:boolean)=><div className="grid grid-cols-[minmax(0,9rem)_1fr] items-center gap-3 sm:grid-cols-[12rem_1fr]">
    <span className="truncate text-[13px] text-muted">{label}</span>
    <span className="flex items-center gap-2">{value>0&&<span className="h-3 rounded-r-[4px]" style={{width:`${Math.max(1.5,(value/largest)*100)}%`,background:KIND_COLOR[kind]}}/>}<span className="number shrink-0 text-[13px]">{value>0?`${upTo?"up to ":""}${usdShort(value)}`:<span className="text-muted">No dollar figure</span>}</span></span>
  </div>;
  return <ul className="space-y-6">{loops.map((loop)=><li key={`${loop.investor}-${loop.recipient}`} className="space-y-2">
    <p className="t-title flex flex-wrap items-center gap-x-3 gap-y-2"><span className="flex items-center gap-2.5">{marks[loop.investor]}{name.get(loop.investor)}</span><span aria-label="and" className="text-muted">⇄</span><span className="flex items-center gap-2.5">{marks[loop.recipient]}{name.get(loop.recipient)}</span></p>
    {bar(loop.invested,"investment",`${name.get(loop.investor)} puts in`,loop.investedUpTo)}
    {bar(loop.spentBack,"spending",`${name.get(loop.recipient)} spends back`,loop.spentBackUpTo)}
  </li>)}</ul>;
}

/** Every deal with a disclosed figure, largest first, colored by kind. */
export function DealSizeBars({deals,companies}:{deals:readonly Deal[];companies:readonly DealCompany[]}){
  const name=new Map(companies.map((company)=>[company.key,company.name]));
  const largest=Math.max(1,...deals.map((deal)=>deal.amountUsd??0));
  return <ol className="space-y-2.5">{deals.map((deal)=><li key={deal.id} className="grid grid-cols-1 gap-1 sm:grid-cols-[17rem_1fr] sm:items-center sm:gap-4">
    <span className="truncate text-[13px]"><span className="font-medium">{name.get(deal.from)} → {name.get(deal.to)}</span> <span className="text-muted">· {deal.what}</span></span>
    <span className="flex items-center gap-2"><span className="h-3 rounded-r-[4px]" style={{width:`${Math.max(1,(deal.amountUsd!/largest)*100)}%`,background:KIND_COLOR[deal.kind]}}/><span className="number shrink-0 text-[13px]">{amount(deal)}</span></span>
  </li>)}</ol>;
}

/** Each quarter as one bar of 100% revenue: one segment per disclosed customer (10% or more), the rest in gray. */
export function TopCustomerBars({quarters}:{quarters:readonly {label:string;shares:readonly number[]}[]}){
  return <ul className="space-y-4">{quarters.map((quarter)=>{const named=quarter.shares.reduce((s,v)=>s+v,0);return <li key={quarter.label} className="grid gap-2 sm:grid-cols-[8rem_1fr] sm:items-center sm:gap-4">
    <span className="text-[13px] text-muted">{quarter.label}</span>
    <div>
      <div role="img" aria-label={`${quarter.label}: ${quarter.shares.length} customers at ${quarter.shares.join("%, ")}% of revenue, ${named}% together`} className="flex h-4 w-full gap-[2px] overflow-hidden rounded-[4px]">
        {quarter.shares.map((share,i)=><span key={i} className="h-full" style={{width:`${share}%`,background:"var(--hue-1)"}}/>)}
        <span className="h-full grow bg-chip"/>
      </div>
      <p className="number mt-1.5 text-[13px]">{named}% from {quarter.shares.length} {quarter.shares.length===1?"customer":"customers"} <span className="text-muted">· {quarter.shares.map((s)=>`${s}%`).join(", ")}</span></p>
    </div>
  </li>;})}</ul>;
}
