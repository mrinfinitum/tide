import {SHA256,failure,refuseUnlessAgent,reply,versionJson} from "@/lib/social/api";
import {approvalOf,versionsByHash} from "@/lib/social/store";
import {currentDecision} from "@/lib/social/status";

export const dynamic="force-dynamic";

/**
 * The check to run right before posting: is this exact content hash approved now? approved is true only when the
 * version is its post's newest and the owner's latest decision on it is Accept. The full approved content is returned,
 * so the poster can compare it with what it is about to publish (or run scripts/social-check.ts on the local draft).
 */
export async function GET(request:Request,ctx:RouteContext<"/api/social/approvals/[hash]">){
  const refused=refuseUnlessAgent(request);
  if(refused)return refused;
  const {hash}=await ctx.params;
  if(!SHA256.test(hash))return failure(422,"Send a 64-character content hash.");
  const versions=await versionsByHash(hash);
  if(!versions.length)return reply({hash,approved:false,reason:"No version has this hash."});
  for(const version of versions){
    const {approved,bundle}=await approvalOf(version);
    if(approved&&bundle){
      const decision=currentDecision(version,bundle.decisions)!;
      return reply({hash,approved:true,postId:bundle.id,label:bundle.label,version:versionJson(version),decision});
    }
  }
  return reply({hash,approved:false,reason:"This hash is not approved now: it is waiting, was rejected, or a newer version replaced it."});
}
