import Link from "next/link";
import type {ReactNode} from "react";

// Concept renders: what an ordinary web page might look like in 2045 if the forecasts hold.
// Everything inside them is fictional (names use the reserved .example domain) and each says which forecast it illustrates.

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
    ["Proved: licence held 5+ years", "no document shared"],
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

const glow = (a: string, b: string) => `radial-gradient(70% 60% at 15% 0%, ${a}, transparent 70%), radial-gradient(60% 60% at 100% 100%, ${b}, transparent 70%), #0b0b0c`;

export function ConceptRenders() {
  return <div className="grid gap-2 md:grid-cols-2">
    <Render forecast="FC-2045-01" title="The page you open is the receipt" glow={glow(`${TEAL}33`, `${AMBER}26`)}
      label="Concept render of an agent receipt: an agent renewed car insurance within a spending mandate, listing the steps it took, with buttons to replay, dispute or revoke."
      caption="Agents do the browsing. People open pages to see what was done on their behalf, replay it, and take back the mandate.">
      <AgentReceipt/>
    </Render>
    <Render forecast="FC-2035-01" title="Every site has a machine face" glow={glow("#ff3d7f2e", `${TEAL}26`)}
      label="Concept render of a site with two faces: a visual page for people and a signed capability manifest for agents listing inputs, permissions and a per-quote price."
      caption="The visual page and the agent contract are separate products. Agents read signed capabilities, permissions and prices instead of scraping layouts.">
      <MachineFace/>
    </Render>
    <Render forecast="FC-2035-02" title="Proof outlives the server" glow={glow(`${AMBER}2e`, `${TEAL}2e`)}
      label="Concept render of a news photo with content credentials: capture and edits verified, the publisher's site offline, and the content hash still resolving on mirrors."
      caption="A photo's credentials still verify after the publisher's site has gone, because the proof travels with a content hash rather than a URL.">
      <ProofView/>
    </Render>
    <Render forecast="FC-2030-02" title="Prove one thing, share nothing else" glow={glow(`${TEAL}2e`, "#6f8cff26")}
      label="Concept render of a phone wallet asking to prove the holder is over 18, sharing only that claim and not name, birth date, address or ID number."
      caption="Age and eligibility checks ask a wallet for a single signed claim instead of a photo of an ID document.">
      <ConsentSheet/>
    </Render>
  </div>;
}
