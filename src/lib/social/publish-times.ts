import {CENTRAL_TIME_ZONE,centralParts} from "./rules";

// When the app's own scheduled posts go out. Vercel calls /api/jobs/social-publish on the hour, 8 AM to 9 PM US Central
// (vercel.json, "schedules"), and on the free plan starts it up to 15 minutes late. Hourly rather than all day, because
// every call wakes the database. Pure, and shared by the page, the actions and the job.

export const FIRST_RUN_HOUR=8;
export const LAST_RUN_HOUR=21;
export const RUN_DELAY_MINUTES=15;
/** A post this late is not sent: the timer was down, and the owner may have posted it by hand. */
export const TOO_LATE_MS=3*3600_000;
/** How long a try may run before it counts as stuck. Longer than any maxDuration that runs one. */
export const POST_NOW_STUCK_MS=6*60_000;

const HOUR=3600_000;
/** The timer run that sends a post planned for this time: the first one at or after it. */
export function runFor(plannedAt:string):Date{
  // Central time is a whole number of hours from UTC, so its hours start when UTC's do.
  let run=Math.ceil(Date.parse(plannedAt)/HOUR)*HOUR;
  for(let i=0;i<24;i++,run+=HOUR){const {hour}=centralParts(new Date(run).toISOString());if(hour>=FIRST_RUN_HOUR&&hour<=LAST_RUN_HOUR)break;}
  return new Date(run);
}

/** Why a planned time can't be scheduled, or null when it can. */
export function scheduleProblem(plannedAt:string,now=new Date()):string|null{
  if(Date.parse(plannedAt)<=now.getTime())return "The planned time has passed.";
  if(runFor(plannedAt).getTime()-Date.parse(plannedAt)>=HOUR)return "The app sends scheduled posts between 8 AM and 9 PM Central.";
  return null;
}

/** When it goes out, in words: "Mon, Jan 18, between 12:00 PM and 12:15 PM Central". */
export function runWindow(plannedAt:string):string{
  const from=runFor(plannedAt),to=new Date(from.getTime()+RUN_DELAY_MINUTES*60_000);
  const day=new Intl.DateTimeFormat("en-US",{timeZone:CENTRAL_TIME_ZONE,weekday:"short",month:"short",day:"numeric"}).format(from);
  const time=(d:Date)=>new Intl.DateTimeFormat("en-US",{timeZone:CENTRAL_TIME_ZONE,hour:"numeric",minute:"2-digit"}).format(d);
  return `${day}, between ${time(from)} and ${time(to)} Central`;
}
