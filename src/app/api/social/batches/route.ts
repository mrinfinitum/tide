import {z} from "zod";
import {failure,readBody,refuseUnlessAgent,reply} from "@/lib/social/api";
import {reviewUrl} from "@/lib/social/config";
import {sendReviewEmail} from "@/lib/social/notify";
import {createBatch,loadPosts,versionsById} from "@/lib/social/store";

export const dynamic="force-dynamic";

const body=z.object({versionIds:z.array(z.uuid()).min(1).max(30)}).strict();

/** Sends versions for review: records the batch and emails the owner one link to review them all. */
export async function POST(request:Request){
  const refused=refuseUnlessAgent(request);
  if(refused)return refused;
  const read=await readBody(request);
  if(!read.ok)return read.response;
  const parsed=body.safeParse(read.body);
  if(!parsed.success)return failure(422,"Send {versionIds: [uuid, ...]}.");
  const ids=[...new Set(parsed.data.versionIds)];
  const versions=await versionsById(ids);
  const bundles=new Map((await loadPosts([...new Set(versions.map((v)=>v.postId))])).map((b)=>[b.id,b]));
  const errors=ids.flatMap((id)=>{
    const version=versions.find((v)=>v.id===id);
    if(!version)return [`${id}: unknown version.`];
    const bundle=bundles.get(version.postId);
    if(bundle?.latest.id!==id)return [`${id}: v${version.number} has been replaced by v${bundle?.latest.number}. Send the newest version.`];
    return [];
  });
  if(errors.length)return reply({error:"Some versions can't be sent.",errors},422);
  const batchId=await createBatch(ids);
  const items=ids.map((id)=>{const version=versions.find((v)=>v.id===id)!;return {label:bundles.get(version.postId)!.label,version};});
  const email=await sendReviewEmail(batchId,items);
  return reply({batchId,reviewUrl:reviewUrl(batchId),email},201);
}
