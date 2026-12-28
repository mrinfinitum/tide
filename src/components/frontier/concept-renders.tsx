import Link from "next/link";
import type {ReactNode} from "react";
import {CONCEPT_RENDERS} from "@/lib/frontier/concept-renders";

// Concept renders: what an ordinary web page might look like in 2045 if the forecasts hold.
// Everything inside them is fictional (names use the reserved .example domain) and each says which forecast it illustrates.
// Titles, captions and forecast links are in lib/frontier/concept-renders.ts; this file draws them.

function Render({title, forecast, caption, glow, label, children}: {title: string; forecast: string; caption: string; glow: string; label: string; children: ReactNode}) {
  return <figure className="card flex flex-col overflow-hidden">
    <div role="img" aria-label={label} className="relative flex min-h-[23rem] flex-1 items-center justify-center overflow-hidden p-5 md:p-8" style={{background: glow}}>
      <div aria-hidden className="w-full max-w-[26rem]">{children}</div>
    </div>
    <figcaption className="border-t hairline p-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="tag !text-scenario"><span aria-hidden className="inline-block h-1.5 w-1.5 rounded-full bg-scenario"/>Concept render · fictional</span>
        <Link href={`/horizon-2045#${forecast}`} className="mono text-[11px] text-link">{forecast} · read the forecast</Link>
      </div>
      <p className="mt-3 text-lg leading-snug tracking-[-.01em]">{title}</p>
      <p className="mt-1.5 text-sm leading-6 text-muted">{caption}</p>
    </figcaption>
  </figure>;
}

/** A dark glass window, the frame every render shares. */
function Pane({children, className = ""}: {children: ReactNode; className?: string}) {
  return <div className={`rounded-2xl bg-[#0c0d0e]/90 text-[#ededed] shadow-[0_30px_80px_-20px_rgba(0,0,0,.8),inset_0_0_0_1px_rgba(255,255,255,.09)] backdrop-blur ${className}`}>{children}</div>;
}

const TEAL = "#3ddbc4", AMBER = "#f2b33d";
const Dot = ({color = TEAL}: {color?: string}) => <span className="inline-block h-1.5 w-1.5 shrink-0 rounded-full" style={{background: color, boxShadow: `0 0 8px ${color}`}}/>;

function AgentReceipt() {
  const steps = [
    ["Compared 14 insurers", "via signed capability manifests"],
    ["Proved: license held 5+ years", "no document shared"],
    ["Paid for 3 quotes", "metered, settled per request"],
    ["Signed the policy", "contract hash stored in your pod"],
  ];
  return <Pane className="p-5">
    <div className="flex items-center justify-between text-[10px] tracking-[.12em] text-[#9a9ea4] uppercase"><span>Agent receipt</span><span className="font-mono normal-case tracking-normal">14 Mar 2045 · 09:12</span></div>
    <p className="mt-4 text-[22px] leading-tight tracking-[-.02em]">Your agent renewed your car insurance</p>
    <p className="mt-1 text-[13px] text-[#9a9ea4]">Within your mandate: cap €900, expires 30 Jun 2045</p>
    <ol className="mt-5 space-y-3 border-l border-white/10 pl-4">
      {steps.map(([what, how]) => <li key={what} className="relative text-[13px] leading-tight">
        <span className="absolute top-1 -left-[20px]"><Dot/></span>
        {what}<span className="block text-[11px] text-[#9a9ea4]">{how}</span>
      </li>)}
    </ol>
    <div className="mt-5 flex flex-wrap gap-2 text-[12px] whitespace-nowrap">
      <span className="rounded-full bg-[#ededed] px-3 py-1.5 text-[#0a0a0a]">Replay steps</span>
      <span className="rounded-full px-3 py-1.5 shadow-[inset_0_0_0_1px_rgba(255,255,255,.18)]">Dispute</span>
      <span className="rounded-full px-3 py-1.5 shadow-[inset_0_0_0_1px_rgba(255,255,255,.18)]">Revoke mandate</span>
    </div>
  </Pane>;
}

function MachineFace() {
  const rows: [string, string][] = [
    ["capability", "quote.bike_service"],
    ["inputs", "model, postcode, date"],
    ["may", "read calendar · this week"],
    ["price", "€0.002 per quote"],
    ["settles", "HTTP 402 · stablecoin"],
    ["signed", "did:web:halden.example"],
  ];
  return <div className="grid grid-cols-2 gap-2">
    <Pane className="flex flex-col p-4">
      <span className="text-[10px] tracking-[.12em] text-[#9a9ea4] uppercase">For people</span>
      <div className="mt-3 h-24 rounded-xl" style={{background: `radial-gradient(80% 90% at 30% 30%, ${AMBER}55, transparent 70%), radial-gradient(70% 80% at 80% 80%, #ff3d7f44, transparent 70%), #17181a`}}/>
      <p className="mt-3 text-[15px] leading-tight tracking-[-.01em]">Halden Cycles</p>
      <p className="mt-1 text-[11px] leading-snug text-[#9a9ea4]">Hand-built frames, serviced for life.</p>
      <span className="mt-auto self-start rounded-full bg-[#ededed] px-2.5 py-1 text-[11px] text-[#0a0a0a]">Visit the workshop</span>
    </Pane>
    <Pane className="p-4 font-mono">
      <span className="font-sans text-[10px] tracking-[.12em] text-[#9a9ea4] uppercase">For agents</span>
      <dl className="mt-3 space-y-2 text-[10.5px] leading-tight">
        {rows.map(([key, value]) => <div key={key}><dt className="text-[#9a9ea4]">{key}</dt><dd className="mt-0.5 break-words">{value}</dd></div>)}
      </dl>
      <p className="mt-3 flex items-center gap-1.5 text-[10.5px]" style={{color: TEAL}}><Dot/>signature valid</p>
    </Pane>
  </div>;
}

function ProofView() {
  const checks: [string, string][] = [
    ["Captured", "device key verified"],
    ["Edits", "crop, exposure"],
    ["Published", "news.example · 2041"],
    ["Origin site", "offline since 2043"],
  ];
  return <Pane className="overflow-hidden">
    <div className="relative h-36" style={{background: `radial-gradient(60% 80% at 25% 70%, ${TEAL}66, transparent 70%), radial-gradient(50% 70% at 75% 30%, ${AMBER}55, transparent 70%), linear-gradient(160deg, #1b1d20, #0b0c0d)`}}>
      <span className="absolute top-3 left-3 rounded-full bg-black/60 px-2.5 py-1 text-[11px] backdrop-blur">Flood barrier, Rotterdam</span>
      <span className="absolute right-3 bottom-3 flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 text-[11px] backdrop-blur" style={{color: TEAL}}><Dot/>Proof verifies</span>
    </div>
    <div className="p-4">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-[12px] leading-tight">
        {checks.map(([key, value]) => <div key={key}><dt className="text-[10px] tracking-[.1em] text-[#9a9ea4] uppercase">{key}</dt><dd className="mt-0.5">{value}</dd></div>)}
      </dl>
      <p className="mt-4 border-t border-white/10 pt-3 font-mono text-[10.5px] leading-relaxed text-[#9a9ea4]">ni:///sha-256;q4Vf…T2s · resolves on 3 of 3 mirrors</p>
    </div>
  </Pane>;
}

function ConsentSheet() {
  return <div className="mx-auto w-[15.5rem] rounded-[2.2rem] bg-[#050505] p-2.5 shadow-[0_30px_80px_-20px_rgba(0,0,0,.8),inset_0_0_0_1px_rgba(255,255,255,.12)]">
    <div className="relative overflow-hidden rounded-[1.75rem] bg-[#121314] px-4 pt-8 pb-5 text-[#ededed]">
      <span className="absolute top-2.5 left-1/2 h-1.5 w-14 -translate-x-1/2 rounded-full bg-white/15"/>
      <p className="text-[10px] tracking-[.12em] text-[#9a9ea4] uppercase">Wallet</p>
      <p className="mt-2 text-[17px] leading-tight tracking-[-.01em]">velo.example asks you to prove one thing</p>
      <div className="mt-4 rounded-xl bg-white/[.05] p-3 shadow-[inset_0_0_0_1px_rgba(255,255,255,.08)]">
        <p className="flex items-center gap-2 text-[13px]"><Dot/>Over 18</p>
        <p className="mt-1 text-[11px] text-[#9a9ea4]">Signed by your national ID issuer</p>
      </div>
      <p className="mt-3 text-[10px] tracking-[.1em] text-[#9a9ea4] uppercase">Not shared</p>
      <p className="mt-1 text-[12px] leading-snug text-[#c4c7cb]">Name · date of birth · address · ID number</p>
      <span className="mt-5 block rounded-full bg-[#ededed] py-2 text-center text-[13px] text-[#0a0a0a]">Share proof</span>
      <span className="mt-2 block py-1 text-center text-[12px] text-[#9a9ea4]">Decline</span>
    </div>
  </div>;
}

const MUTED = "text-[#9a9ea4]", RED = "#ff6b6b";
const Eyebrow = ({children}: {children: ReactNode}) => <span className={`text-[10px] tracking-[.12em] uppercase ${MUTED}`}>{children}</span>;
const Button = ({children, primary = false}: {children: ReactNode; primary?: boolean}) => primary
  ? <span className="rounded-full bg-[#ededed] px-3 py-1.5 text-[#0a0a0a]">{children}</span>
  : <span className="rounded-full px-3 py-1.5 shadow-[inset_0_0_0_1px_rgba(255,255,255,.18)]">{children}</span>;

function DataStore() {
  return <Pane className="p-5">
    <div className="flex items-center justify-between"><Eyebrow>Your data store</Eyebrow><span className={`font-mono text-[10.5px] ${MUTED}`}>pod.you.example</span></div>
    <p className="mt-4 text-[13px] text-[#c4c7cb]">lettings.example asks one question</p>
    <p className="mt-1 text-[20px] leading-tight tracking-[-.02em]">Is monthly income above €3,000?</p>
    <div className="mt-4 flex items-center justify-between rounded-xl bg-white/[.05] p-3 shadow-[inset_0_0_0_1px_rgba(255,255,255,.08)]">
      <span><span className="flex items-center gap-2 text-[15px]"><Dot/>Yes</span><span className={`mt-1 block text-[11px] ${MUTED}`}>From 6 months of payslips in your pod</span></span>
      <span className="font-mono text-[10.5px]" style={{color: TEAL}}>signed · 30 days</span>
    </div>
    <p className={`mt-4 text-[10px] tracking-[.1em] uppercase ${MUTED}`}>Stays in your pod</p>
    <p className="mt-1 text-[12px] leading-snug text-[#c4c7cb]">Employer · exact salary · bank statements · payslips</p>
    <div className="mt-5 flex gap-2 text-[12px] whitespace-nowrap"><Button primary>Send answer</Button><Button>Decline</Button></div>
  </Pane>;
}

function CrawlerBill() {
  const rows: [string, string, string, number][] = [
    ["Research agents", "1.2M reads", "€3,140", 0.27],
    ["Shopping agents", "340k reads", "€612", 0.05],
    ["Model training", "2 licenses", "€8,000", 0.68],
  ];
  return <Pane className="p-5">
    <div className="flex items-center justify-between"><Eyebrow>Agent traffic · March 2045</Eyebrow><span className={`font-mono text-[10.5px] ${MUTED}`}>harbourgazette.example</span></div>
    <p className="mt-4 text-[30px] leading-none tracking-[-.03em]">€11,752</p>
    <p className={`mt-1 text-[12px] ${MUTED}`}>earned from machine readers this month</p>
    <ul className="mt-5 space-y-3">{rows.map(([who, volume, paid, share]) => <li key={who}>
      <div className="flex items-baseline justify-between text-[13px]"><span>{who} <span className={`text-[11px] ${MUTED}`}>· {volume}</span></span><span className="font-mono text-[12px]">{paid}</span></div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[.06]"><div className="h-full rounded-full" style={{width: `${share * 100}%`, background: TEAL}}/></div>
    </li>)}</ul>
    <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-3 text-[12px]">
      <span className="flex items-center gap-1.5"><Dot color={AMBER}/>4.1M unpaid requests</span>
      <span className="font-mono text-[10.5px]" style={{color: AMBER}}>402 · price sent</span>
    </div>
    <p className={`mt-2 text-[11px] ${MUTED}`}>Visits this month: 28% people, 72% agents</p>
  </Pane>;
}

function AgentStatement() {
  const rows: [string, string][] = [
    ["412 article reads", "$8.24"],
    ["38 price quotes", "$1.90"],
    ["Map and weather lookups", "$0.64"],
    ["Train ticket · you approved", "$16.40"],
  ];
  return <div className="mx-auto w-[15.5rem] rounded-[2.2rem] bg-[#050505] p-2.5 shadow-[0_30px_80px_-20px_rgba(0,0,0,.8),inset_0_0_0_1px_rgba(255,255,255,.12)]">
    <div className="relative overflow-hidden rounded-[1.75rem] bg-[#121314] px-4 pt-8 pb-5 text-[#ededed]">
      <span className="absolute top-2.5 left-1/2 h-1.5 w-14 -translate-x-1/2 rounded-full bg-white/15"/>
      <Eyebrow>Agent spending · March</Eyebrow>
      <p className="mt-2 text-[26px] leading-none tracking-[-.03em]">$27.18<span className={`ml-1 text-[13px] tracking-normal ${MUTED}`}>of $40</span></p>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[.08]"><div className="h-full w-[68%] rounded-full" style={{background: TEAL}}/></div>
      <ul className="mt-4 space-y-2 text-[12px]">{rows.map(([what, cost]) => <li key={what} className="flex justify-between gap-3"><span className="text-[#c4c7cb]">{what}</span><span className="font-mono">{cost}</span></li>)}</ul>
      <p className={`mt-4 border-t border-white/10 pt-3 text-[10.5px] leading-snug ${MUTED}`}>Settled in a regulated dollar stablecoin. Anything over $10 asks you first.</p>
      <span className="mt-4 block rounded-full bg-[#ededed] py-2 text-center text-[12px] text-[#0a0a0a]">See every payment</span>
      <span className={`mt-2 block py-1 text-center text-[12px] ${MUTED}`}>Change limits</span>
    </div>
  </div>;
}

function ScopeAlert() {
  const chain: [string, string, boolean][] = [
    ["You", "gave: read calendar, book travel under €600", true],
    ["Travel agent", "passed on: book a hotel, Lisbon, 3 nights", true],
    ["Booking agent", "asked expense.example for: read your email", false],
  ];
  return <Pane className="p-5">
    <div className="flex items-center justify-between"><Eyebrow>Security · 2 Oct 2045 · 18:40</Eyebrow><span className="flex items-center gap-1.5 text-[11px]" style={{color: RED}}><Dot color={RED}/>Blocked</span></div>
    <p className="mt-4 text-[20px] leading-tight tracking-[-.02em]">A request went further than you allowed</p>
    <ol className="mt-5 space-y-3 border-l border-white/10 pl-4">{chain.map(([who, what, ok]) => <li key={who} className="relative text-[13px] leading-tight">
      <span className="absolute top-1 -left-[20px]"><Dot color={ok ? TEAL : RED}/></span>
      {who}<span className={`block text-[11px] ${ok ? MUTED : ""}`} style={ok ? undefined : {color: RED}}>{what}</span>
    </li>)}</ol>
    <p className={`mt-4 text-[11px] leading-snug ${MUTED}`}>Scope widened at step 3. Each hop signs what it was given, so the request was refused before any email was read.</p>
    <div className="mt-4 flex flex-wrap gap-2 text-[12px] whitespace-nowrap"><Button primary>Review the chain</Button><Button>Revoke travel agent</Button></div>
  </Pane>;
}

function ProofRot() {
  return <Pane className="overflow-hidden">
    <div className="p-5">
      <Eyebrow>Source 4 of 12 · cited 4 Feb 2041</Eyebrow>
      <p className="mt-3 text-[15px] leading-snug">&ldquo;The council will fund the sea wall in full by 2043.&rdquo;</p>
      <p className={`mt-1 font-mono text-[10.5px] ${MUTED}`}>cityhall.example/budget/2041</p>
    </div>
    <div className="border-t border-white/10 bg-[#f2b33d]/[.07] px-5 py-4">
      <p className="flex items-center gap-2 text-[13px]" style={{color: AMBER}}><Dot color={AMBER}/>This page has changed since it was cited</p>
      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 font-mono text-[10.5px] leading-tight">
        <div><dt className={`font-sans text-[10px] tracking-[.1em] uppercase ${MUTED}`}>When cited</dt><dd className="mt-0.5">sha-256 9f3a…e1</dd></div>
        <div><dt className={`font-sans text-[10px] tracking-[.1em] uppercase ${MUTED}`}>Live today</dt><dd className="mt-0.5" style={{color: AMBER}}>sha-256 c71e…04</dd></div>
      </dl>
      <p className="mt-3 flex items-center gap-1.5 text-[11px]" style={{color: TEAL}}><Dot/>Archived copy matches the citation on 3 of 3 mirrors</p>
    </div>
    <div className="flex flex-wrap gap-2 px-5 py-4 text-[12px] whitespace-nowrap"><Button primary>Compare versions</Button><Button>Open archived copy</Button></div>
  </Pane>;
}

function RobotUpdate() {
  const notes = [
    "Better grip on glasses and mugs",
    "Climbs open-riser stairs",
    "12% longer between charges",
  ];
  return <Pane className="p-5">
    <div className="flex items-center justify-between"><Eyebrow>Pip · home robot</Eyebrow><span className={`font-mono text-[10.5px] ${MUTED}`}>14.1 → 14.2</span></div>
    <p className="mt-4 text-[20px] leading-tight tracking-[-.02em]">An update is ready for Pip</p>
    <p className={`mt-1 text-[12px] ${MUTED}`}>Installs tonight at 02:00 while docked</p>
    <ul className="mt-4 space-y-2 text-[13px]">{notes.map((note) => <li key={note} className="flex items-center gap-2"><Dot/>{note}</li>)}
      <li className="flex items-start gap-2"><span className="mt-1.5"><Dot color={AMBER}/></span><span>Moves more slowly near children<span className={`block text-[11px] ${MUTED}`}>after a review of incidents across all Pips</span></span></li>
    </ul>
    <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 font-mono text-[10.5px]">
      <span style={{color: TEAL}}>signed · oriel.example</span><span className={MUTED}>roll back for 30 days</span>
    </div>
    <div className="mt-4 flex flex-wrap gap-2 text-[12px] whitespace-nowrap"><Button primary>Install tonight</Button><Button>Full changelog</Button></div>
  </Pane>;
}

const glow = (a: string, b: string) => `radial-gradient(70% 60% at 15% 0%, ${a}, transparent 70%), radial-gradient(60% 60% at 100% 100%, ${b}, transparent 70%), #0b0b0c`;

const DRAWINGS: Record<string, {body: ReactNode; glow: string}> = {
  "agent-receipt": {body: <AgentReceipt/>, glow: glow(`${TEAL}33`, `${AMBER}26`)},
  "machine-face": {body: <MachineFace/>, glow: glow("#ff3d7f2e", `${TEAL}26`)},
  "proof-view": {body: <ProofView/>, glow: glow(`${AMBER}2e`, `${TEAL}2e`)},
  "consent-sheet": {body: <ConsentSheet/>, glow: glow(`${TEAL}2e`, "#6f8cff26")},
  "data-store": {body: <DataStore/>, glow: glow("#6f8cff2e", `${TEAL}26`)},
  "crawler-bill": {body: <CrawlerBill/>, glow: glow(`${TEAL}2e`, `${AMBER}22`)},
  "agent-statement": {body: <AgentStatement/>, glow: glow(`${AMBER}2a`, "#6f8cff26")},
  "scope-alert": {body: <ScopeAlert/>, glow: glow(`${RED}26`, `${TEAL}1f`)},
  "proof-rot": {body: <ProofRot/>, glow: glow(`${AMBER}2e`, "#ff3d7f22")},
  "robot-update": {body: <RobotUpdate/>, glow: glow(`${TEAL}26`, `${AMBER}26`)},
};

export function ConceptRenders() {
  return <div className="grid gap-2 md:grid-cols-2">
    {CONCEPT_RENDERS.map((render) => <Render key={render.key} forecast={render.forecast} title={render.title} caption={render.caption} label={render.label} glow={DRAWINGS[render.key].glow}>
      {DRAWINGS[render.key].body}
    </Render>)}
  </div>;
}
