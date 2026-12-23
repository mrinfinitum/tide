import {NextResponse} from "next/server";
import {countUnclassifiedSince,insertThreatSnapshot,loadClassifiedStories} from "@/lib/data/repositories/news";
import {isAuthorizedJob} from "@/lib/jobs/auth";
import {computeThreatIndex,THREAT_INDEX_CONFIG} from "@/lib/threat/engine";
import {activeTagger} from "@/lib/threat/tagger-config";

export const maxDuration=60;

function hourFloor(date:Date){
  const copy=new Date(date);
  copy.setUTCMinutes(0,0,0);
  return copy.toISOString();
}

async function score(request:Request){
  if(!isAuthorizedJob(request))return NextResponse.json({error:"Unauthorized"},{status:401});
  const tagger=activeTagger();
  const computedAt=new Date();
  const asOf=hourFloor(computedAt);
  const since=new Date(new Date(asOf).getTime()-THREAT_INDEX_CONFIG.windowDays*86_400_000).toISOString();
  const [stories,unclassified]=await Promise.all([
    loadClassifiedStories(tagger.version,since),
    countUnclassifiedSince(tagger.version,since,asOf),
  ]);
  const result=computeThreatIndex(stories,{asOf,unclassifiedInWindow:unclassified});
  const inserted=await insertThreatSnapshot(result,{computedAt:computedAt.toISOString(),promptVersion:tagger.version});
  return NextResponse.json({asOf,inserted,tagger:tagger.kind,status:result.status,score:result.score,level:result.level,confidence:result.confidence,counts:result.counts});
}

export const GET=score;export const POST=score;
