import {z} from "zod";
import {UUID,failure,mediaProblems,readBody,refuseUnlessAgent,reply,versionJson} from "@/lib/social/api";
import {parseContent} from "@/lib/social/content";
import {checkContent} from "@/lib/social/rules";
import {addVersion,loadPosts} from "@/lib/social/store";

export const dynamic="force-dynamic";

const body=z.object({content:z.unknown(),note:z.string().max(1000).optional()}).strict();

/**
 * Adds a new version of a post, usually after a change request. It replaces the previous version: any approval of
 * that one no longer counts. Send it for review with POST /api/social/batches.
 */
export async function POST(request:Request,ctx:RouteContext<"/api/social/posts/[id]/versions">){
  const refused=refuseUnlessAgent(request);
  if(refused)return refused;
  const {id}=await ctx.params;
  if(!UUID.test(id))return failure(404,"Unknown post.");
  const read=await readBody(request);
  if(!read.ok)return read.response;
  const parsed=body.safeParse(read.body);
  if(!parsed.success)return failure(422,"Send {content, note?}.");
  const content=parseContent(parsed.data.content);
  if(!content.ok)return reply({error:"The draft is not valid.",errors:content.errors},422);
  const [bundle]=await loadPosts([id]);
  if(!bundle)return failure(404,"Unknown post.");
  if(bundle.latest.contentHash===content.hash)return reply({postId:id,unchanged:true,version:versionJson(bundle.latest)});
  const problems=await mediaProblems(content.content);
  if(problems.length)return reply({error:"A media file does not match.",errors:problems},422);
  const version=await addVersion(id,content.content,content.hash,checkContent(content.content),parsed.data.note??null);
  return version?reply({postId:id,version:versionJson(version)},201):failure(404,"Unknown post.");
}
