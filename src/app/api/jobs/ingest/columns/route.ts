import {NextResponse} from "next/server";
import {isAuthorizedJob} from "@/lib/jobs/auth";
import {refreshColumns} from "@/lib/columns/refresh";

export const maxDuration=60;

// The daily floor for Columns. Page views refresh it more often (see lib/columns/refresh.ts).
async function ingest(request:Request){
  if(!isAuthorizedJob(request))return NextResponse.json({error:"Unauthorized"},{status:401});
  try{
    const result=await refreshColumns(5);
    if(!result)return NextResponse.json({status:"skipped",reason:"A refresh started in the last 5 minutes"});
    return NextResponse.json(result,{status:result.status==="failed"?502:200});
  }catch{
    return NextResponse.json({error:"Unable to refresh columns"},{status:500});
  }
}

export const GET=ingest;export const POST=ingest;
