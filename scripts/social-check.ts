// The social-media session's check before posting: is this exact draft approved?
//
//   node scripts/social-check.ts draft.json [file ...]
//
// draft.json holds the draft's "content" object, exactly as sent to POST /api/social/posts. Each file is a local media
// file to be posted; its SHA-256 must match an entry in content.media. The script prints the content hash, then asks
// the review API whether that hash is approved now (needs SOCIAL_API_TOKEN, and SOCIAL_API_BASE, default
// https://social.frontierdrift.org). It exits 0 only when every file matches and the hash is approved.
//
// Runs on Node's built-in TypeScript support (Node 22.18+), so imports carry .ts extensions.
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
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
const answer=await response.json() as {approved?:boolean;reason?:string;label?:string;version?:{number:number};decision?:{decidedAt:string}};
if(!response.ok){console.error(`The API answered ${response.status}: ${JSON.stringify(answer)}`);process.exit(1);}
if(answer.approved)console.log(`APPROVED: "${answer.label}" v${answer.version?.number}, accepted ${answer.decision?.decidedAt}`);
else console.log(`NOT APPROVED: ${answer.reason}`);
process.exit(ok&&answer.approved?0:1);
