import "server-only";
import {timingSafeEqual} from "node:crypto";

export function isAuthorizedJob(request:Request):boolean{
  const expected=process.env.CRON_SECRET;
  const provided=request.headers.get("authorization")?.replace(/^Bearer\s+/i,"");
  if(!expected||!provided||expected.length!==provided.length)return false;
  return timingSafeEqual(Buffer.from(expected),Buffer.from(provided));
}
