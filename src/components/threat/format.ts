const dateTime=new Intl.DateTimeFormat("en-US",{month:"short",day:"numeric",hour:"numeric",minute:"2-digit",timeZoneName:"short"});
const dayOnly=new Intl.DateTimeFormat("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"});

export const formatDateTime=(value:string)=>dateTime.format(new Date(value));
export const formatDay=(value:string)=>dayOnly.format(new Date(`${value.slice(0,10)}T00:00:00Z`));

export function relativeTime(value:string,now=Date.now()){
  const minutes=Math.round((now-new Date(value).getTime())/60_000);
  if(minutes<1)return "just now";
  if(minutes<60)return `${minutes}m ago`;
  const hours=Math.round(minutes/60);
  if(hours<48)return `${hours}h ago`;
  return `${Math.round(hours/24)}d ago`;
}

export function severityClass(severity:number){
  if(severity>=3)return "text-rust";
  if(severity===2)return "text-ink";
  return "text-muted";
}
