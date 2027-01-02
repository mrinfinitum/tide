import Link from "next/link";
import {PLATFORM_NAMES} from "@/lib/social/content";
import {checkContent,formatCentral} from "@/lib/social/rules";
import {isOwnerEdit} from "@/lib/social/owner-edit";
import {STATE_LABELS,currentDecision,sentBackBefore,standingReject,withdrawalOf} from "@/lib/social/status";
import type {PostBundle,StoredVersion} from "@/lib/social/store";
import {copyField,decisionFormId} from "@/lib/social/owner-edit-fields";
import {DecisionForm} from "./decision-form";
import {EditableText} from "./editable-text";
import {PlatformPreview} from "./previews";

const SERIES_NAMES={"2045":"2045 series",news:"News",other:"Other"} as const;
const PLACEMENT_NAMES={feed:"Feed post",reel:"Reel",story:"Story"} as const;
const when=(iso:string)=>formatCentral(iso);
const mb=(bytes:number)=>`${(bytes/1_000_000).toFixed(bytes<1_000_000?2:1)} MB`;
const megabytes=(sha:string,b:PostBundle)=>{const s=b.media[sha];return s?mb(s.bytes):"not uploaded";};
function shownAs(sha:string,b:PostBundle):string{
  const s=b.media[sha];
  if(!s)return "Not uploaded yet.";
  if(s.exact)return "Shown above: the exact file.";
  const kind=s.preview.mime==="video/mp4"?"a preview clip":"one frame";
  return `Shown above: ${kind} (${mb(s.preview.bytes)}). The full file is checked by its fingerprint before posting.`;
}

export function StatePill({state}:{state:PostBundle["state"]}){
  const strong=state==="waiting"||state==="changes-requested";
  return <span className={`pill pill-sm ${strong?"pill-active":""}`}>{STATE_LABELS[state]}</span>;
}

function Flags({version}:{version:StoredVersion}){
  // Checked again now, so a planned time that has passed since the draft was added shows up.
  const flags=checkContent(version.content);
  if(!flags.length)return <p className="mt-4 text-sm text-muted">No rule flags: it meets the playbook checks (hashtags, links, spelling, sizes, labels, sources, timing).</p>;
  return <ul className="mt-4 space-y-1.5" aria-label="Rule flags">
    {flags.map((f,i)=><li key={`${f.rule}-${i}`} className="flex gap-2 text-sm leading-6">
      <span className={`mono shrink-0 pt-[3px] text-[11px] uppercase tracking-wider ${f.level==="problem"?"text-rust":"text-muted"}`}>{f.level==="problem"?"Problem":"Check"}</span><span>{f.message}</span>
    </li>)}
  </ul>;
}

/** One post as the owner reviews it: every platform preview, the facts behind it, and the decision buttons. */
export function PostReview({bundle,version,historyHref}:{bundle:PostBundle;version:StoredVersion;historyHref?:string}){
  const c=version.content;
  const isLatest=bundle.latest.id===version.id;
  const decision=currentDecision(version,bundle.decisions);
  // The latest version, unless withdrawn, can be decided, and its words edited in place in the previews.
  const editForm=isLatest&&!withdrawalOf(version,bundle.withdrawals)?decisionFormId(version.id):undefined;
  // Rejected and still the same version, or a new version after one that was sent back.
  const unchanged=editForm?standingReject(version,bundle.decisions):null;
  const answered=unchanged?null:sentBackBefore(version,bundle.versions,bundle.decisions);
  return <article className="card p-5 md:p-8" aria-labelledby={`post-${version.id}`}>
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p className="meta">{SERIES_NAMES[c.series]} · {PLACEMENT_NAMES[c.placement]} · v{version.number}</p>
        <h2 id={`post-${version.id}`} className="mt-1 text-[21px] font-medium leading-snug">{bundle.label}</h2>
        <p className="mt-1.5 text-[15px]">Planned for <strong className="font-medium">{when(c.plannedAt)}</strong> on {c.platforms.map((p)=>PLATFORM_NAMES[p]).join(", ")}</p>
      </div>
      {isLatest?<StatePill state={bundle.state}/>:<span className="pill pill-sm">Replaced by v{bundle.latest.number}</span>}
    </header>

    {unchanged&&<div role="note" className="mt-4 rounded-lg border-2 border-rust p-4">
      <p className="text-[16px] font-medium">{unchanged.decision==="drop"?"You rejected this completely":"Not changed yet"}</p>
      <p className="mt-1 text-sm">{unchanged.decision==="drop"?`v${version.number} is the version you rejected`:`v${version.number} is still the version you sent back`} {when(unchanged.decidedAt)}.{unchanged.changeRequest?unchanged.decision==="drop"?" Your reason:":" You asked for:":""}</p>
      {unchanged.changeRequest&&<p className="mt-2 whitespace-pre-wrap text-[15px] leading-6">{unchanged.changeRequest}</p>}
    </div>}
    {answered&&<div className="mt-4 rounded-lg border border-[var(--line)] p-4">
      <p className="text-[16px] font-medium">Changed since you sent it back</p>
      <p className="mt-1 text-sm">This is v{version.number}. On v{answered.version.number} you asked for:</p>
      <p className="mt-2 whitespace-pre-wrap text-[15px] leading-6">{answered.decision.changeRequest}</p>
    </div>}
    {version.note&&<div className="mt-3"><p className="meta">{isOwnerEdit(version.note)?"Your edit":"Note from the social-media session"}</p><p className="mt-1 whitespace-pre-wrap text-sm leading-6">{version.note}</p></div>}

    <Flags version={version}/>

    <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {c.platforms.map((p)=><PlatformPreview key={p} platform={p} content={c} media={bundle.media} editForm={editForm}/>)}
    </div>
    {editForm&&<p className="mt-3 text-sm">Click any caption to change its words. Accept saves your edits as a new version and accepts it.</p>}
    <p className="meta mt-2">Previews are approximate frames. Text, stills and sizes are exactly what was submitted. A reel marked &ldquo;Preview copy&rdquo; is a lighter copy. Your approval covers the full-size file, and the posting check refuses any other.</p>

    <dl className="mt-6 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[10rem_1fr]">
      <dt className="meta">AI label</dt><dd>{c.aiLabel?"On: this app sets it when it posts to Instagram or X. Anywhere else it is set by hand":"Off"}</dd>
      {c.media.map((m,i)=><div key={`${m.sha256}-${i}`} className="contents">
        <dt className="meta">{c.media.length>1?`Slide ${i+1}`:m.mime==="video/mp4"?"Video":"Image"}</dt>
        <dd>{m.width}×{m.height} {m.mime.split("/")[1].toUpperCase()}{m.durationMs?`, ${(m.durationMs/1000).toFixed(1)} s`:""}, {megabytes(m.sha256,bundle)}
          <span className="mt-1 block text-muted">{shownAs(m.sha256,bundle)}</span>
          {m.mime!=="video/mp4"&&(editForm?<span className="mt-1 block"><span className="text-muted">Alt text</span><EditableText form={editForm} name={copyField.alt(i)} defaultValue={m.alt} maxLength={1500} label={c.media.length>1?`Alt text, slide ${i+1}`:"Alt text"} className="-mx-2 mt-0.5 px-2 py-1 text-sm leading-6"/></span>
            :<span className="mt-1 block text-muted">Alt text: {m.alt||<em>none</em>}</span>)}</dd>
      </div>)}
      {c.sources.length>0&&<><dt className="meta">Sources</dt><dd><ul className="space-y-1">{c.sources.map((s)=><li key={s.url}>
        <a href={s.url} target="_blank" rel="noreferrer noopener" className="underline underline-offset-2">{s.title}</a>, {s.publisher}, {s.publishedAt.slice(0,10)}{s.accessedAt?` (read ${s.accessedAt.slice(0,10)})`:""}
      </li>)}</ul></dd></>}
      <dt className="meta">Version hash</dt><dd className="mono break-all text-[12px]">{version.contentHash}</dd>
    </dl>

    {decision&&!unchanged&&<p className="mt-5 text-sm">{decision.decision==="accept"?"Accepted":decision.decision==="drop"?"Rejected completely":"Sent back"} {when(decision.decidedAt)}{decision.changeRequest?`: “${decision.changeRequest}”`:""}</p>}
    {isLatest&&withdrawalOf(version,bundle.withdrawals)?<p className="mt-5 border-t border-[var(--line)] pt-5 text-sm">
      Withdrawn by the social-media session {when(withdrawalOf(version,bundle.withdrawals)!.withdrawnAt)}: &ldquo;{withdrawalOf(version,bundle.withdrawals)!.reason}&rdquo; Nothing to decide. It stays here on record.</p>
    :isLatest?<DecisionForm versionId={version.id} contentHash={version.contentHash} number={version.number} unchanged={unchanged!==null}/>
      :<p className="mt-5 text-sm">This version was replaced. {historyHref&&<Link href={historyHref} className="text-link">Review v{bundle.latest.number} →</Link>}</p>}
    {historyHref&&isLatest&&bundle.versions.length>1&&<p className="mt-4 text-sm"><Link href={historyHref} className="text-link">All {bundle.versions.length} versions →</Link></p>}
  </article>;
}
