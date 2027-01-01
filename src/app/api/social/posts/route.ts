import {z} from "zod";
import {bundleJson,failure,mediaProblems,readBody,refuseUnlessAgent,reply,versionJson} from "@/lib/social/api";
import {parseContent} from "@/lib/social/content";
import {checkContent} from "@/lib/social/rules";
import {createPost,listRecentPostIds,loadPosts} from "@/lib/social/store";

export const dynamic="force-dynamic";

const body=z.object({label:z.string().trim().min(1).max(120),content:z.unknown(),note:z.string().max(1000).optional()}).strict();

/** Adds a new post with its first version. It is not emailed until it is sent in a batch (POST /api/social/batches). */
export async function POST(request:Request){
  const refused=refuseUnlessAgent(request);
  if(refused)return refused;
  const read=await readBody(request);
  if(!read.ok)return read.response;
  const parsed=body.safeParse(read.body);
  if(!parsed.success)return failure(422,"Send {label, content, note?}.");
  const content=parseContent(parsed.data.content);
  if(!content.ok)return reply({error:"The draft is not valid.",errors:content.errors},422);
  const problems=await mediaProblems(content.content);
  if(problems.length)return reply({error:"A media file does not match.",errors:problems},422);
  const flags=checkContent(content.content);
  const version=await createPost(parsed.data.label,content.content,content.hash,flags,parsed.data.note??null);
  return reply({postId:version.postId,version:versionJson(version)},201);
}

/** The queue: open posts and those from the last 14 days, by planned time. */
export async function GET(request:Request){
  const refused=refuseUnlessAgent(request);
  if(refused)return refused;
  const bundles=await loadPosts(await listRecentPostIds());
  return reply({posts:bundles.map((b)=>bundleJson(b))});
}
