import {DEMAND,EVIDENCE_CHECKED_AT,LINK_EVIDENCE,OTHER_CAUSES,PROTECTIONS,VERDICTS,VERDICT_LABEL,sourceDate,
  type Finding,type Verdict} from "@/lib/energy/data-center-bills";

// Are data centers raising power bills? The answer by place, how much power they use, the evidence on both sides and
// the rules now in place. Every item is from lib/energy/data-center-bills.ts with its publisher, date and link; the
// verdict is written in words and a label, never shown by colour alone.
const MARK:Record<Verdict,string>={"confirmed":"●","not-supported":"○","not-measured":"◌"};

function Source({finding}:{finding:Finding}){
  return <p className="meta mt-2"><a href={finding.source.url} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink">{finding.source.publisher}, {finding.source.title}</a>, {sourceDate(finding.source.date)}</p>;
}

function Item({finding}:{finding:Finding}){
  return <li className="border-t border-[var(--line)] py-4 first:border-t-0 first:pt-0">
    <p className="text-[15px] leading-7">{finding.figure&&<span className="number mr-1.5 text-lg">{finding.figure}</span>}{finding.text}</p>
    {finding.quote&&<p className="mt-1.5 text-[15px] italic leading-7 text-muted">&ldquo;{finding.quote}&rdquo;</p>}
    <Source finding={finding}/>
  </li>;
}

export function DataCentersAndBills(){
  return <section id="data-centers-and-bills" aria-labelledby="dc-bills-title" className="card scroll-mt-24 px-6 py-7 md:px-10 md:py-9">
    <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
      <h2 id="dc-bills-title" className="h-section">Are data centers raising power bills?</h2>
      <p className="meta max-w-md">In one large region, yes: the evidence is official and has numbers. Across the US as a whole, the evidence so far does not show it. Every claim below links to its source.</p>
    </div>

    <ul className="mt-6 grid gap-2 lg:grid-cols-3">{VERDICTS.map((v)=><li key={v.place} className="subcard flex flex-col p-5">
      <p className="eyebrow flex items-center gap-2"><span aria-hidden>{MARK[v.verdict]}</span>{VERDICT_LABEL[v.verdict]}</p>
      <h3 className="mt-2 text-lg leading-6">{v.place}</h3>
      <p className="mt-2 text-[15px] leading-6 text-muted">{v.summary}</p>
    </li>)}</ul>

    <div className="mt-10">
      <h3 className="text-lg">How much power data centers use</h3>
      <ul className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">{DEMAND.map((finding)=><li key={finding.id} className="flex flex-col rounded-[var(--radius-sm,12px)] bg-chip px-5 py-4">
        <p className="number text-3xl">{finding.figure}</p>
        <p className="mt-1 text-sm leading-6">{finding.text}</p>
        <div className="mt-auto"><Source finding={finding}/></div>
      </li>)}</ul>
    </div>

    <div className="mt-10 grid gap-10 lg:grid-cols-2">
      <div>
        <h3 className="text-lg">Evidence they are</h3>
        <p className="meta mt-1">All from the PJM region, the grid serving 67 million people from New Jersey to Illinois.</p>
        <ul className="mt-4">{LINK_EVIDENCE.map((finding)=><Item key={finding.id} finding={finding}/>)}</ul>
      </div>
      <div>
        <h3 className="text-lg">Evidence of other causes</h3>
        <p className="meta mt-1">Fuel prices, grid spending and market rules, and regulators who say more demand can lower costs per unit.</p>
        <ul className="mt-4">{OTHER_CAUSES.map((finding)=><Item key={finding.id} finding={finding}/>)}</ul>
      </div>
    </div>

    <div className="mt-10">
      <h3 className="text-lg">What is being done</h3>
      <p className="meta mt-1">Rules that make data centers carry the costs of serving them, so other customers do not.</p>
      <ul className="mt-4 grid gap-x-10 md:grid-cols-2">{PROTECTIONS.map((finding)=><Item key={finding.id} finding={finding}/>)}</ul>
    </div>

    <p className="meta mt-6">Checked against each source on {sourceDate(EVIDENCE_CHECKED_AT)}. Market monitor figures compare auction costs with and without data center demand; they are not household bills. The International Energy Agency&apos;s worldwide data center totals are not shown because its pages could not be checked directly.</p>
  </section>;
}
