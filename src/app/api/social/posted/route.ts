import {z} from "zod";
import {failure,readBody,refuseUnlessAgent,reply} from "@/lib/social/api";
import {importItemSchema} from "@/lib/social/posted";
import {listPosted,mediaBySha,upsertImported} from "@/lib/social/store";

export const dynamic="force-dynamic";

const body=z.object({posts:z.array(importItemSchema).min(1).max(200)}).strict();

/**
 * Imports posts made before the review app or outside it, for the Posted overview: {posts:[{platform, url, postedOn,
 * label, kind, postedAt?, series?, caption?, aiLabel?, mediaSha256?, removedAt?}]}. Sending a URL again updates that
 * imported post (to correct it, or to set removedAt when it is taken down). Posts the app recorded are not changed.
 */
export async function POST(request:Request){
  const refused=refuseUnlessAgent(request);
  if(refused)return refused;
  const read=await readBody(request,512*1024);
  if(!read.ok)return read.response;
  const parsed=body.safeParse(read.body);
  if(!parsed.success)return failure(422,parsed.error.issues.slice(0,20).map((i)=>`${i.path.join(".")}: ${i.message}`).join("; "));
  const posts=parsed.data.posts;
  const urls=posts.map((p)=>p.url);
  if(new Set(urls).size!==urls.length)return failure(422,"The same URL appears twice.");
  const shas=posts.flatMap((p)=>p.mediaSha256?[p.mediaSha256]:[]);
  const stored=await mediaBySha(shas);
  const missing=[...new Set(shas.filter((s)=>!stored.has(s)))];
  if(missing.length)return failure(422,`Upload these files first (POST /api/social/media): ${missing.join(", ")}`);
  return reply({results:await upsertImported(posts)});
}

/** Every recorded post, newest first. */
export async function GET(request:Request){
  const refused=refuseUnlessAgent(request);
  if(refused)return refused;
  return reply({posts:await listPosted()});
}
