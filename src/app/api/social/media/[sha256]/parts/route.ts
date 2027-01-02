import {createHash} from "node:crypto";
import {SHA256,failure,refuseUnlessAgent,reply} from "@/lib/social/api";
import {mediaBySha} from "@/lib/social/store";
import {fileInfo,markVerified,readPart} from "@/lib/social/x-store";

export const dynamic="force-dynamic";
export const maxDuration=300;

/** Finishes a full-size file: reads the parts back in order and accepts them only if they are that exact file. */
export async function POST(request:Request,ctx:RouteContext<"/api/social/media/[sha256]/parts">){
  const refused=refuseUnlessAgent(request);
  if(refused)return refused;
  const {sha256}=await ctx.params;
  if(!SHA256.test(sha256))return failure(404,"Unknown file.");
  const [file,media]=await Promise.all([fileInfo(sha256),mediaBySha([sha256]).then((m)=>m.get(sha256))]);
  if(!file||!media)return failure(404,"No parts were sent for this file.");
  if(file.verified)return reply({sha256,verified:true});
  const hash=createHash("sha256");
  let bytes=0;
  for(let i=0;i<file.parts;i++){
    const part=await readPart(sha256,i);
    if(!part)return failure(409,`Part ${i} is missing.`);
    hash.update(part);bytes+=part.length;
  }
  if(hash.digest("hex")!==sha256||bytes!==media.bytes)return failure(422,`The parts are not this file (${bytes} bytes, ${media.bytes} expected). Send them again.`);
  await markVerified(sha256);
  return reply({sha256,verified:true});
}
