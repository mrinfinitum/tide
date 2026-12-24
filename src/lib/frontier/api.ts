// Shared helpers for the public, read-only JSON API.
export const IMMUTABLE="public, max-age=31536000, immutable";
export const SHORT="public, max-age=300, s-maxage=300, stale-while-revalidate=3600";

export function jsonResponse(body:unknown,cacheControl:string,status=200):Response{
  return new Response(`${JSON.stringify(body,null,2)}\n`,{status,headers:{
    "Content-Type":"application/json; charset=utf-8",
    "Cache-Control":cacheControl,
    "Access-Control-Allow-Origin":"*",
    "X-Content-Type-Options":"nosniff",
  }});
}

export function notFoundJson(message:string):Response{
  return jsonResponse({error:message},"public, max-age=60",404);
}

/** "REC-2025-0001.json" → latest; "REC-2025-0001.v2.json" → version 2. */
export function parseRecordFile(file:string):{id:string;version?:number}|null{
  const match=/^(REC-\d{4}-\d{4})(?:\.v([1-9]\d{0,3}))?\.json$/.exec(file);
  return match?{id:match[1],version:match[2]?Number(match[2]):undefined}:null;
}

/** "latest.json" or "2026-Q4.json". */
export function parseReleaseFile(file:string):{latest:true}|{quarter:string}|null{
  if(file==="latest.json")return {latest:true};
  const match=/^(\d{4}-Q[1-4])\.json$/.exec(file);
  return match?{quarter:match[1]}:null;
}
