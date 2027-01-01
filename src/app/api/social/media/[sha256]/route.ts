import {currentAdmin} from "@/lib/account/admin";
import {SHA256,failure} from "@/lib/social/api";
import {isSocialAgent} from "@/lib/social/config";
import {r2Config,viewUrl} from "@/lib/social/r2";
import {mediaBySha} from "@/lib/social/store";

export const dynamic="force-dynamic";

/** Shows a stored file to the owner (signed in) or the social-media session: a redirect to a signed URL that expires in 10 minutes. */
export async function GET(request:Request,ctx:RouteContext<"/api/social/media/[sha256]">){
  const {sha256}=await ctx.params;
  if(!SHA256.test(sha256))return failure(404,"Unknown file.");
  if(!isSocialAgent(request)&&!(await currentAdmin().catch(()=>null)))return failure(404,"Unknown file.");
  const config=r2Config();
  const media=config?(await mediaBySha([sha256])).get(sha256):undefined;
  if(!config||!media)return failure(404,"Unknown file.");
  return new Response(null,{status:302,headers:{Location:viewUrl(config,media.storageKey),"Cache-Control":"private, no-store","Referrer-Policy":"no-referrer"}});
}
