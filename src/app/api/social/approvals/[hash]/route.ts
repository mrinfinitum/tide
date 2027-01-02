import {SHA256,failure,refuseUnlessAgent,reply,versionJson} from "@/lib/social/api";
import {approvalOf,latestPublishAttempt,versionsByHash,type AppPlatform,type StoredVersion} from "@/lib/social/store";
import {isOwnerEdit} from "@/lib/social/owner-edit";
import {currentDecision,isApproved} from "@/lib/social/status";

export const dynamic="force-dynamic";

async function appPosting(postId:string,version:StoredVersion,platform:AppPlatform):Promise<{scheduledAt:string|null;postingNow:boolean}>{
  const attempt=await latestPublishAttempt(postId,platform).catch(()=>null);
  return {postingNow:attempt?.state==="started",scheduledAt:attempt?.state==="scheduled"&&attempt.versionId===version.id?attempt.runAt:null};
}

/**
 * The check to run right before posting: is this exact content hash approved now? approved is true only when the
 * version is its post's newest and the owner's latest decision on it is Accept. The full approved content is returned,
 * so the poster can compare it with what it is about to publish (or run scripts/social-check.ts on the local draft).
 * When a newer version has replaced this hash, replacedBy names it: ownerEdit is true when the owner wrote it in the
 * review app, and approved says whether it is accepted now. Post the replacement's content, never the old one.
 * posted lists where the post already went out. app says, for Instagram and for X, whether the owner scheduled it to go out
 * there from this app (scheduledAt), or a try is unsettled (postingNow). In each case don't post or book it there. The
 * top-level scheduledAt and postingNow are Instagram's, kept for callers from before X.
 */
export async function GET(request:Request,ctx:RouteContext<"/api/social/approvals/[hash]">){
  const refused=refuseUnlessAgent(request);
  if(refused)return refused;
  const {hash}=await ctx.params;
  if(!SHA256.test(hash))return failure(422,"Send a 64-character content hash.");
  const versions=await versionsByHash(hash);
  if(!versions.length)return reply({hash,approved:false,reason:"No version has this hash."});
  let replaced:{postId:string;label:string;latest:Parameters<typeof versionJson>[0];approved:boolean}|null=null;
  for(const version of versions){
    const {approved,bundle}=await approvalOf(version);
    if(approved&&bundle){
      const decision=currentDecision(version,bundle.decisions)!;
      const [instagram,x]=await Promise.all([appPosting(bundle.id,version,"instagram"),appPosting(bundle.id,version,"x")]);
      return reply({hash,approved:true,postId:bundle.id,label:bundle.label,version:versionJson(version),decision,
        posted:bundle.publications.map((p)=>({platform:p.platform,url:p.url,reportedAt:p.reportedAt})),
        ...instagram,app:{instagram,x}});
    }
    if(bundle&&bundle.latest.id!==version.id&&(!replaced||bundle.latest.number>replaced.latest.number))
      replaced={postId:bundle.id,label:bundle.label,latest:bundle.latest,approved:isApproved(bundle.latest,bundle.versions,bundle.decisions,bundle.withdrawals)};
  }
  if(replaced){
    const {latest}=replaced;
    const who=isOwnerEdit(latest.note)?"The owner edited this post":"A newer version replaced this one";
    return reply({hash,approved:false,
      reason:`${who}: v${latest.number} is ${replaced.approved?"accepted":"not accepted"}. ${replaced.approved?"Post v"+latest.number+"'s content, not this draft.":"Nothing is approved to post yet."}`,
      replacedBy:{postId:replaced.postId,label:replaced.label,approved:replaced.approved,ownerEdit:isOwnerEdit(latest.note),version:versionJson(latest)}});
  }
  return reply({hash,approved:false,reason:"This hash is not approved now: it is waiting or was rejected."});
}
