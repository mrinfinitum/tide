import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { calculateAndPersistLatestScores } from "@/lib/scoring/persist";

export const runtime="nodejs";
export const maxDuration=60;
function authorized(request:Request){const expected=process.env.CRON_SECRET;const provided=request.headers.get("authorization")?.replace(/^Bearer\s+/i,"");if(!expected||!provided||expected.length!==provided.length)return false;return timingSafeEqual(Buffer.from(expected),Buffer.from(provided));}
async function score(request:Request){if(!authorized(request))return NextResponse.json({error:"Unauthorized"},{status:401});try{const scores=await calculateAndPersistLatestScores();return NextResponse.json({status:"success",scores});}catch(error){return NextResponse.json({status:"failed",error:error instanceof Error?error.message:"Unknown scoring error"},{status:500});}}
export const GET=score;
export const POST=score;
