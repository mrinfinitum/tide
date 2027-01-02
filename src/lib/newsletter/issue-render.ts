// An issue as an email: plain text, and simple HTML with the same words. No images, no tracking pixel and no rewritten
// links: every link goes straight to its source. Pure, so the exact email is tested and shown to the owner first.
import {SITE_NAME,absoluteUrl} from "@/lib/frontier/site";
import {longDate,shortDate,type IssueContent} from "./issue";
import {NEWSLETTER_HEADING} from "./messages";

export interface RenderInput{subject:string;intro:string;content:IssueContent;unsubscribeUrl:string;postalAddress:string}

/** The week's threat index in one sentence. Both figures are rounded first, so the change always adds up. */
export function indexSentence(index:IssueContent["index"]):string|null{
  if(!index)return null;
  const end=Math.round(index.end.score);
  const lead=`The threat index stood at ${end} out of 100 (${index.end.level}) on ${shortDate(index.end.asOf)}`;
  if(!index.start)return `${lead}.`;
  const start=Math.round(index.start.score),change=end-start;
  return change===0?`${lead}, unchanged since ${shortDate(index.start.asOf)}.`:`${lead}, ${change>0?"up":"down"} ${Math.abs(change)} from ${start} on ${shortDate(index.start.asOf)}.`;
}

const more=(total:number,shown:number,what:string)=>total>shown?`${total-shown} more ${what} this week`:null;
const paragraphs=(text:string)=>text.split(/\n\s*\n/).map((p)=>p.trim()).filter(Boolean);
const EMPTY={stories:"No stories this week.",records:"No new or updated records this week.",signals:"No forecast evidence changed this week."};
const sources=(n:number)=>`${n} source${n===1?"":"s"}`;

function parts({content}:RenderInput){
  const stories=content.stories.filter((s)=>s.include);
  return {stories,index:indexSentence(content.index),
    moreRecords:more(content.recordsTotal,content.records.length,"records"),moreSignals:more(content.signalsTotal,content.signals.length,"signals"),
    why:`You're getting this because you signed up at ${new URL(absoluteUrl("/")).host} and confirmed your address. ${SITE_NAME} is a free, non-commercial public reference.`};
}

export function issueText(input:RenderInput):string{
  const {content}=input,p=parts(input);
  const out=[`${NEWSLETTER_HEADING} · ${longDate(content.to)}`,""];
  for(const para of paragraphs(input.intro))out.push(para,"");
  if(p.index)out.push(p.index,absoluteUrl("/threat"),"");
  out.push("THE STORIES THAT MATTERED","");
  if(!p.stories.length)out.push(EMPTY.stories,"");
  for(const s of p.stories){
    out.push(s.headline,`${s.publisher}, ${shortDate(s.publishedAt)}`);
    if(s.excerpt)out.push(s.excerpt);
    if(s.note)out.push(`Why it matters: ${s.note}`);
    out.push(s.url,"");
  }
  out.push("VERIFIED RECORDS","");
  if(!content.records.length)out.push(EMPTY.records,"");
  for(const r of content.records)out.push(`${r.title}${r.change==="updated"?" (updated)":""}`,`${r.id}, ${sources(r.sources)}`,absoluteUrl(`/records/${r.id}`),"");
  if(p.moreRecords)out.push(`${p.moreRecords}: ${absoluteUrl("/records")}`,"");
  out.push("WHAT CHANGED IN THE FORECASTS","");
  if(!content.signals.length)out.push(EMPTY.signals,"");
  for(const s of content.signals){
    out.push(`New evidence: ${s.title} (${s.publisher})`,s.shows);
    for(const claim of s.claims)out.push(`Bears on the forecast: ${claim}`);
    out.push(s.uri,"");
  }
  if(p.moreSignals)out.push(`${p.moreSignals}: ${absoluteUrl("/horizon-2045")}`,"");
  out.push("--",p.why,`Unsubscribe: ${input.unsubscribeUrl}`,input.postalAddress);
  return out.join("\n");
}

const escape=(text:string)=>text.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
/** A link only when the address is https (or http on a local preview); otherwise just its words. */
const link=(url:string,label:string,style="color:#12100f")=>/^https?:\/\//.test(url)?`<a href="${escape(url)}" style="${style}">${escape(label)}</a>`:escape(label);

export function issueHtml(input:RenderInput):string{
  const {content}=input,p=parts(input);
  const meta=(text:string)=>`<p style="margin:4px 0 0;font-size:13px;line-height:1.5;color:#5f5a55">${text}</p>`;
  const body=(text:string)=>`<p style="margin:6px 0 0;font-size:16px;line-height:1.5">${text}</p>`;
  const title=(url:string,text:string)=>`<h3 style="margin:0;font-size:19px;line-height:1.3;font-weight:700">${link(url,text,"color:#12100f;text-decoration:none")}</h3>`;
  const item=(html:string)=>`<div style="padding:16px 0;border-bottom:1px solid #e4dfd8">${html}</div>`;
  const section=(name:string,html:string)=>`<h2 style="margin:32px 0 0;padding-bottom:8px;border-bottom:2px solid #12100f;font-size:13px;letter-spacing:.08em;text-transform:uppercase;font-weight:700">${name}</h2>${html}`;
  const stories=p.stories.map((s)=>item(title(s.url,s.headline)+meta(`<strong style="color:#12100f">${escape(s.publisher)}</strong>, ${shortDate(s.publishedAt)}`)+(s.excerpt?body(escape(s.excerpt)):"")+(s.note?body(`<strong>Why it matters:</strong> ${escape(s.note)}`):""))).join("")||item(body(EMPTY.stories));
  const records=(content.records.map((r)=>item(title(absoluteUrl(`/records/${r.id}`),r.title)+meta(`${escape(r.id)}, ${sources(r.sources)}${r.change==="updated"?", updated this week":""}`))).join("")||item(body(EMPTY.records)))
    +(p.moreRecords?body(link(absoluteUrl("/records"),p.moreRecords)):"");
  const signals=(content.signals.map((s)=>item(title(s.uri,s.title)+meta(`New evidence from ${escape(s.publisher)}`)+body(escape(s.shows))+s.claims.map((c)=>body(`<strong>Bears on the forecast:</strong> ${escape(c)}`)).join(""))).join("")||item(body(EMPTY.signals)))
    +(p.moreSignals?body(link(absoluteUrl("/horizon-2045"),p.moreSignals)):"");
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(input.subject)}</title></head>
<body style="margin:0;padding:0;background:#f6f3ee;color:#12100f;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif">
<div style="max-width:600px;margin:0 auto;padding:32px 20px 40px">
<p style="margin:0;font-size:13px;color:#5f5a55">${escape(longDate(content.to))}</p>
<h1 style="margin:4px 0 0;font-size:32px;line-height:1.1;font-weight:700;letter-spacing:-.02em">${link(absoluteUrl("/"),NEWSLETTER_HEADING,"color:#12100f;text-decoration:none")}</h1>
${paragraphs(input.intro).map((para)=>`<p style="margin:16px 0 0;font-size:17px;line-height:1.55">${escape(para).replace(/\n/g,"<br>")}</p>`).join("")}
${p.index?`<p style="margin:16px 0 0;padding:12px 14px;background:#ece7df;font-size:15px;line-height:1.5">${link(absoluteUrl("/threat"),p.index)}</p>`:""}
${section("The stories that mattered",stories)}
${section("Verified records",records)}
${section("What changed in the forecasts",signals)}
<p style="margin:32px 0 0;font-size:13px;line-height:1.6;color:#5f5a55">${escape(p.why)}<br>${link(input.unsubscribeUrl,"Unsubscribe","color:#5f5a55")}<br>${escape(input.postalAddress)}</p>
</div></body></html>`;
}
