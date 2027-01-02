import {z} from "zod";
import {UUID,failure,readBody,refuseUnlessAgent,reply} from "@/lib/social/api";
import {insertWithdrawal,loadPosts} from "@/lib/social/store";
import {withdrawAllowed} from "@/lib/social/status";

export const dynamic="force-dynamic";

const body=z.object({
  reason:z.string().transform((v)=>v.replace(/\r\n?/g,"\n").trim()).pipe(z.string().min(1,"Give a reason.").max(500)),
  /** Optional guard: withdraw only if this is still the newest version. */
  versionId:z.uuid().optional(),
}).strict();

/**
 * Withdraws a post: it leaves the owner's open queue, and any approval of its newest version ends. Use it when what the
 * post was made for is gone, for example its booking was deleted. Nothing is deleted: the post, its versions and the
 * reason stay on record. A post already posted can't be withdrawn. To bring a withdrawn post back, add a new version
 * (POST /api/social/posts/<id>/versions) and send it for review.
 *   POST /api/social/posts/<id>/withdraw  {"reason": "...", "versionId"?: "<newest version id>"}
 */
export async function POST(request:Request,ctx:RouteContext<"/api/social/posts/[id]/withdraw">){
  const refused=refuseUnlessAgent(request);
  if(refused)return refused;
  const {id}=await ctx.params;
  if(!UUID.test(id))return failure(404,"Unknown post.");
  const read=await readBody(request);
  if(!read.ok)return read.response;
  const parsed=body.safeParse(read.body);
  if(!parsed.success)return reply({error:"Send {reason, versionId?}.",errors:parsed.error.issues.map((i)=>i.message)},422);
  const [bundle]=await loadPosts([id]);
  if(!bundle)return failure(404,"Unknown post.");
  const allowed=withdrawAllowed(bundle.state);
  if(!allowed.ok)return failure(409,allowed.reason);
  const versionId=parsed.data.versionId??bundle.latest.id;
  if(versionId!==bundle.latest.id)return failure(409,`v${bundle.latest.number} is now the newest version, not the one you named. Check it before withdrawing.`);
  const withdrawal=await insertWithdrawal({postId:id,versionId,reason:parsed.data.reason});
  if(!withdrawal)return failure(409,"A newer version arrived just now. Check it before withdrawing.");
  return reply({postId:id,label:bundle.label,state:"withdrawn",version:bundle.latest.number,withdrawal},201);
}
