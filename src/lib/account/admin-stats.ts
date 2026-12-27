// Pure summaries for the admin page (src/app/admin/page.tsx). They take rows already read from the database, so
// they can be tested without one. Days are UTC calendar days.

export type AdminAccount={
  id:string; createdAt:string; lastSeenAt:string;
  emailLinked:boolean; hasPassword:boolean; hasTotp?:boolean; passkeys:number; activeSessions:number; settingsSaved:boolean;
};

const DAY_MS=86_400_000;
const utcDay=(ms:number)=>new Date(ms).toISOString().slice(0,10);

/** Sign-ups per UTC day for the last `days` days, oldest first, including days with none. */
export function dailySignups(accounts:readonly Pick<AdminAccount,"createdAt">[],now:Date,days=30):{day:string;count:number}[]{
  const today=Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate());
  const series=Array.from({length:days},(_,i)=>({day:utcDay(today-(days-1-i)*DAY_MS),count:0}));
  const index=new Map(series.map((entry,i)=>[entry.day,i]));
  for(const account of accounts){
    const ms=Date.parse(account.createdAt);
    if(Number.isNaN(ms))continue;
    const i=index.get(utcDay(ms));
    if(i!==undefined)series[i].count++;
  }
  return series;
}

/** A user counts as set up when they have a confirmed email and a password, the same rule the account page uses. */
export const isSetUp=(account:Pick<AdminAccount,"emailLinked"|"hasPassword">)=>account.emailLinked&&account.hasPassword;

/** How an account can sign in, in a fixed order, for display. */
export function signInMethods(account:Pick<AdminAccount,"emailLinked"|"hasPassword"|"hasTotp"|"passkeys">):string[]{
  const methods:string[]=[];
  if(account.hasPassword)methods.push("Password");
  if(account.passkeys>0)methods.push(account.passkeys===1?"Passkey":`${account.passkeys} passkeys`);
  if(account.hasTotp)methods.push("Authenticator app");
  if(account.emailLinked)methods.push("Email code");
  return methods;
}

export function signupSummary(accounts:readonly AdminAccount[],total:number,now:Date){
  const since=(days:number)=>accounts.filter((a)=>now.getTime()-Date.parse(a.createdAt)<days*DAY_MS).length;
  return {
    total,
    last7:since(7),
    last30:since(30),
    setUp:accounts.filter(isSetUp).length,
    activeLast7:accounts.filter((a)=>now.getTime()-Date.parse(a.lastSeenAt)<7*DAY_MS).length,
  };
}

/** Account ids are UUIDs; anything else from a form is refused before it reaches SQL. */
export const isAccountId=(value:unknown):value is string=>typeof value==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
