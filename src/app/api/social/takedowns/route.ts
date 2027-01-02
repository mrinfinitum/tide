import {z} from "zod";
import {failure,readBody,refuseUnlessAgent,reply} from "@/lib/social/api";
import {finishTakedown,noteTakedown,openTakedowns} from "@/lib/social/store";

export const dynamic="force-dynamic";

const body=z.discriminatedUnion("result",[
  z.object({id:z.uuid(),result:z.literal("done")}).strict(),
  z.object({id:z.uuid(),result:z.literal("problem"),detail:z.string().trim().min(1).max(1000)}).strict(),
]);

/** Live posts the owner chose to delete that are still up, oldest first. Delete each by hand, then report it below. */
export async function GET(request:Request){
  const refused=refuseUnlessAgent(request);
  if(refused)return refused;
  return reply({takedowns:await openTakedowns()});
}

/**
 * Reports one: {id, result:"done"} once the post is down, which marks it removed, or {id, result:"problem", detail}
 * to tell the owner why it is still up. Refused (409) when the owner canceled it, so read the list right before deleting.
 */
export async function POST(request:Request){
  const refused=refuseUnlessAgent(request);
  if(refused)return refused;
  const read=await readBody(request);
  if(!read.ok)return read.response;
  const parsed=body.safeParse(read.body);
  if(!parsed.success)return failure(422,'Send {id, result:"done"} or {id, result:"problem", detail}.');
  const saved=parsed.data.result==="done"?await finishTakedown(parsed.data.id):await noteTakedown(parsed.data.id,parsed.data.detail);
  return saved?reply({recorded:true}):failure(409,"This is not an open request. The owner may have canceled it.");
}
