import {UUID,bundleJson,failure,refuseUnlessAgent,reply} from "@/lib/social/api";
import {loadPosts} from "@/lib/social/store";

export const dynamic="force-dynamic";

/** One post with every version, decision and publication report. */
export async function GET(request:Request,ctx:RouteContext<"/api/social/posts/[id]">){
  const refused=refuseUnlessAgent(request);
  if(refused)return refused;
  const {id}=await ctx.params;
  if(!UUID.test(id))return failure(404,"Unknown post.");
  const [bundle]=await loadPosts([id]);
  return bundle?reply({post:bundleJson(bundle,true)}):failure(404,"Unknown post.");
}
