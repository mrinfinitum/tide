// The social-media session's check before posting: is this exact draft approved?
//
//   node scripts/social-check.ts draft.json [file ...]
//
// draft.json holds the draft's "content" object, exactly as sent to POST /api/social/posts. Each file is a local media
// file to be posted; its SHA-256 must match an entry in content.media. The script prints the content hash, then asks
// the review API whether that hash is approved now (needs SOCIAL_API_TOKEN, and SOCIAL_API_BASE, default
// https://social.frontierdrift.org). It exits 0 only when every file matches and the hash is approved.
//
// If the owner edited the copy in the review app and accepted that version, the draft's hash is no longer the approved
// one. The script then says which words changed and writes the accepted content next to the draft, as
// <draft>.approved.json: post that text, and run this check again on that file.
//
// Runs on Node's built-in TypeScript support (Node 22.18+), so imports carry .ts extensions.
import {createHash} from "node:crypto";
import {readFileSync,writeFileSync} from "node:fs";
import {basename} from "node:path";
import {parseContent} from "../src/lib/social/content.ts";

const [draftPath,...files]=process.argv.slice(2);
if(!draftPath){console.error("Usage: node scripts/social-check.ts draft.json [file ...]");process.exit(2);}

const parsed=parseContent(JSON.parse(readFileSync(draftPath,"utf8")));
if(!parsed.ok){console.error("The draft is not valid:\n- "+parsed.errors.join("\n- "));process.exit(1);}
console.log(`Content hash: ${parsed.hash}`);

let ok=true;
const shas=new Set(parsed.content.media.map((m)=>m.sha256));
for(const file of files){
  const sha=createHash("sha256").update(readFileSync(file)).digest("hex");
  const match=shas.has(sha);
  if(!match)ok=false;
  console.log(`${match?"matches":"NOT IN DRAFT"}  ${basename(file)}  ${sha}`);
}

const token=process.env.SOCIAL_API_TOKEN;
if(!token){console.log("SOCIAL_API_TOKEN is not set, so approval was not checked.");process.exit(ok?3:1);}
const base=(process.env.SOCIAL_API_BASE??"https://social.frontierdrift.org").replace(/\/$/,"");
const response=await fetch(`${base}/api/social/approvals/${parsed.hash}`,{headers:{authorization:`Bearer ${token}`}});
type Replacement={approved:boolean;ownerEdit:boolean;version:{number:number;note:string|null;content:typeof parsed.content}};
const answer=await response.json() as {approved?:boolean;reason?:string;label?:string;version?:{number:number};decision?:{decidedAt:string};posted?:{platform:string;url:string|null}[];app?:Record<string,{postingNow:boolean;scheduledAt:string|null}>;replacedBy?:Replacement};
if(!response.ok){console.error(`The API answered ${response.status}: ${JSON.stringify(answer)}`);process.exit(1);}
if(answer.approved)console.log(`APPROVED: "${answer.label}" v${answer.version?.number}, accepted ${answer.decision?.decidedAt}`);
else console.log(`NOT APPROVED: ${answer.reason}`);
for(const p of answer.posted??[])console.log(`ALREADY POSTED on ${p.platform}: ${p.url??"no link recorded"}. Don't post it there again.`);
for(const [platform,{postingNow,scheduledAt}] of Object.entries(answer.app??{})){
  if(postingNow)console.log(`THE APP IS POSTING THIS on ${platform}, or its result is not known yet. Don't post it there.`);
  if(scheduledAt)console.log(`SCHEDULED BY THE OWNER on ${platform} for ${scheduledAt}. The app posts it. Don't post or book it there.`);
}
const next=answer.replacedBy;
if(!answer.approved&&next?.approved){
  const mine=parsed.content,theirs=next.version.content;
  if(next.version.note)console.log(`Note on v${next.version.number}: ${next.version.note}`);
  for(const p of theirs.platforms)if(theirs.captions[p]!==mine.captions[p])console.log(`\n${p} caption, as accepted:\n${theirs.captions[p]}`);
  if(theirs.youtubeTitle!==mine.youtubeTitle)console.log(`\nYouTube title, as accepted: ${theirs.youtubeTitle}`);
  theirs.media.forEach((m,i)=>{if(m.alt!==mine.media[i]?.alt)console.log(`\nAlt text ${i+1}, as accepted: ${m.alt}`);});
  const out=draftPath.replace(/\.json$/,"")+".approved.json";
  writeFileSync(out,JSON.stringify(theirs,null,2)+"\n");
  console.log(`\nWrote the accepted content to ${out}. Post that text, then run this check on that file.`);
}
process.exit(ok&&answer.approved?0:1);
