import "server-only";
import {databaseTimestampString,queryRows} from "@/lib/db/server";
import {CHALLENGE_MINUTES,LOGIN_LINK_MINUTES,SESSION_DAYS,UNUSED_ACCOUNT_DAYS} from "./config";
import {parseStoredPreferences,type StoredPreferences} from "./preferences";

// Every account query lives here, so routes never write SQL and every query is scoped to one account.

type Timestamp=string|Date;
const iso=(value:Timestamp|null)=>value===null?null:databaseTimestampString(value);

/* Accounts */

export async function createAccount(id:string):Promise<void>{
  await queryRows("insert into public.accounts (id) values ($1) on conflict (id) do nothing",[id]);
}

export async function touchAccount(id:string):Promise<void>{
  await queryRows("update public.accounts set last_seen_at = now() where id = $1",[id]);
}

export async function deleteAccount(id:string):Promise<void>{
  await queryRows("delete from public.accounts where id = $1",[id]);
}

/* Sessions */

/** Starts a session. A sign-in has just proved who this is, so the session also counts as freshly confirmed. */
export async function insertSession(tokenHash:string,accountId:string):Promise<Date>{
  const [row]=await queryRows<{expires_at:Timestamp}>(
    "insert into public.account_sessions (token_hash, account_id, expires_at, confirmed_at) values ($1, $2, now() + make_interval(days => $3), now()) returning expires_at",
    [tokenHash,accountId,SESSION_DAYS],
  );
  return new Date(iso(row.expires_at)!);
}

export type SessionRow={accountId:string;confirmedAt:string|null};

export async function findSession(tokenHash:string):Promise<SessionRow|null>{
  const [row]=await queryRows<{account_id:string;confirmed_at:Timestamp|null}>(
    "select account_id, confirmed_at from public.account_sessions where token_hash = $1 and expires_at > now()",
    [tokenHash],
  );
  return row?{accountId:row.account_id,confirmedAt:iso(row.confirmed_at)}:null;
}

export async function deleteSession(tokenHash:string):Promise<void>{
  await queryRows("delete from public.account_sessions where token_hash = $1",[tokenHash]);
}

export async function markSessionConfirmed(tokenHash:string):Promise<void>{
  await queryRows("update public.account_sessions set confirmed_at = now() where token_hash = $1",[tokenHash]);
}

/** Signs the account out everywhere except this browser (after a password change). */
export async function deleteOtherSessions(accountId:string,keepTokenHash:string):Promise<void>{
  await queryRows("delete from public.account_sessions where account_id = $1 and token_hash <> $2",[accountId,keepTokenHash]);
}

/* Rate limits: one statement counts recent events and records this one only if it is allowed. */

export async function hitRateLimit(key:string,windowSeconds:number,max:number):Promise<boolean>{
  const [row]=await queryRows<{allowed:boolean}>(
    `with recent as (
       select count(*) as n from public.account_rate_events where key = $1 and created_at > now() - make_interval(secs => $2)
     ), recorded as (
       insert into public.account_rate_events (key) select $1 from recent where recent.n < $3 returning 1
     )
     select exists (select 1 from recorded) as allowed`,
    [key,windowSeconds,max],
  );
  return row?.allowed===true;
}

/* WebAuthn challenges: single use, five minutes. */

export type ChallengePurpose="register"|"sign-in"|"add"|"confirm";

export async function saveChallenge(id:string,challenge:string,purpose:ChallengePurpose,accountId:string|null):Promise<void>{
  await queryRows(
    "insert into public.account_challenges (id, challenge, purpose, account_id, expires_at) values ($1, $2, $3, $4, now() + make_interval(mins => $5))",
    [id,challenge,purpose,accountId,CHALLENGE_MINUTES],
  );
}

export async function takeChallenge(id:string):Promise<{challenge:string;purpose:ChallengePurpose;accountId:string|null}|null>{
  const [row]=await queryRows<{challenge:string;purpose:ChallengePurpose;account_id:string|null;live:boolean}>(
    "delete from public.account_challenges where id = $1 returning challenge, purpose, account_id, expires_at > now() as live",
    [id],
  );
  return row?.live?{challenge:row.challenge,purpose:row.purpose,accountId:row.account_id}:null;
}

/* Passkeys */

export type PasskeyRow={credentialId:string;accountId:string;publicKey:string;counter:number;transports:string[];createdAt:string;lastUsedAt:string|null};
type PasskeyDb={credential_id:string;account_id:string;public_key:string;counter:string|number;transports:string[]|null;created_at:Timestamp;last_used_at:Timestamp|null};
const passkey=(row:PasskeyDb):PasskeyRow=>({credentialId:row.credential_id,accountId:row.account_id,publicKey:row.public_key,counter:Number(row.counter),transports:row.transports??[],createdAt:iso(row.created_at)!,lastUsedAt:iso(row.last_used_at)});

export async function listPasskeys(accountId:string):Promise<PasskeyRow[]>{
  const rows=await queryRows<PasskeyDb>("select * from public.account_passkeys where account_id = $1 order by created_at",[accountId]);
  return rows.map(passkey);
}

export async function findPasskey(credentialId:string):Promise<PasskeyRow|null>{
  const [row]=await queryRows<PasskeyDb>("select * from public.account_passkeys where credential_id = $1",[credentialId]);
  return row?passkey(row):null;
}

export async function insertPasskey(row:{credentialId:string;accountId:string;publicKey:string;counter:number;transports:string[]}):Promise<void>{
  await queryRows(
    "insert into public.account_passkeys (credential_id, account_id, public_key, counter, transports) values ($1, $2, $3, $4, $5)",
    [row.credentialId,row.accountId,row.publicKey,row.counter,row.transports],
  );
}

export async function recordPasskeyUse(credentialId:string,counter:number):Promise<void>{
  await queryRows("update public.account_passkeys set counter = $2, last_used_at = now() where credential_id = $1",[credentialId,counter]);
}

/* Email (stored only as a keyed hash) */

export async function accountForEmail(emailHash:string):Promise<string|null>{
  const [row]=await queryRows<{account_id:string}>("select account_id from public.account_emails where email_hash = $1",[emailHash]);
  return row?.account_id??null;
}

export async function emailHashForAccount(accountId:string):Promise<string|null>{
  const [row]=await queryRows<{email_hash:string}>("select email_hash from public.account_emails where account_id = $1",[accountId]);
  return row?.email_hash??null;
}

/** Creates an account for an address in one statement; returns the account that owns the address afterwards. */
export async function createAccountWithEmail(id:string,emailHash:string):Promise<string>{
  await queryRows(
    `with created as (insert into public.accounts (id) values ($1) returning id)
     insert into public.account_emails (email_hash, account_id) select $2, id from created on conflict (email_hash) do nothing`,
    [id,emailHash],
  );
  return (await accountForEmail(emailHash))??id;
}

/** Links an address to an account, replacing any earlier one. False if another account already uses it. */
export async function linkEmail(accountId:string,emailHash:string):Promise<boolean>{
  const owner=await accountForEmail(emailHash);
  if(owner)return owner===accountId;
  await queryRows("delete from public.account_emails where account_id = $1",[accountId]);
  const rows=await queryRows("insert into public.account_emails (email_hash, account_id) values ($1, $2) on conflict do nothing returning 1",[emailHash,accountId]);
  return rows.length===1;
}

/* Passwords (scrypt hashes only) */

export async function passwordHashFor(accountId:string):Promise<string|null>{
  const [row]=await queryRows<{password_hash:string}>("select password_hash from public.account_passwords where account_id = $1",[accountId]);
  return row?.password_hash??null;
}

export async function setPassword(accountId:string,passwordHash:string):Promise<void>{
  await queryRows(
    `insert into public.account_passwords (account_id, password_hash, updated_at) values ($1, $2, now())
     on conflict (account_id) do update set password_hash = excluded.password_hash, updated_at = now()`,
    [accountId,passwordHash],
  );
}

/**
 * Creates an account with an email hash and a password hash in one statement. Returns null if the address
 * already belongs to an account, in which case nothing is created.
 */
export async function createAccountWithPassword(id:string,emailHash:string,passwordHash:string):Promise<string|null>{
  const rows=await queryRows<{account_id:string}>(
    `with created as (
       insert into public.accounts (id) select $1 where not exists (select 1 from public.account_emails where email_hash = $2) returning id
     ), email as (
       insert into public.account_emails (email_hash, account_id) select $2, id from created returning account_id
     )
     insert into public.account_passwords (account_id, password_hash) select account_id, $3 from email returning account_id`,
    [id,emailHash,passwordHash],
  );
  return rows[0]?.account_id??null;
}

/* Emailed links: single use, fifteen minutes. */

export type LinkPurpose="sign-in"|"link"|"confirm"|"two-step-password"|"two-step-email"|"two-step-code";

export async function saveLoginToken(tokenHash:string,emailHash:string,purpose:LinkPurpose,accountId:string|null):Promise<void>{
  await queryRows(
    "insert into public.account_login_tokens (token_hash, email_hash, purpose, account_id, expires_at) values ($1, $2, $3, $4, now() + make_interval(mins => $5))",
    [tokenHash,emailHash,purpose,accountId,LOGIN_LINK_MINUTES],
  );
}

export async function takeLoginToken(tokenHash:string):Promise<{emailHash:string;purpose:LinkPurpose;accountId:string|null}|null>{
  const [row]=await queryRows<{email_hash:string;purpose:LinkPurpose;account_id:string|null;live:boolean}>(
    "delete from public.account_login_tokens where token_hash = $1 returning email_hash, purpose, account_id, expires_at > now() as live",
    [tokenHash],
  );
  return row?.live?{emailHash:row.email_hash,purpose:row.purpose,accountId:row.account_id}:null;
}

/** A live token without using it up (the pending second step stays until it succeeds or expires). */
export async function peekLoginToken(tokenHash:string):Promise<{emailHash:string;purpose:LinkPurpose;accountId:string|null}|null>{
  const [row]=await queryRows<{email_hash:string;purpose:LinkPurpose;account_id:string|null}>(
    "select email_hash, purpose, account_id from public.account_login_tokens where token_hash = $1 and expires_at > now()",[tokenHash]);
  return row?{emailHash:row.email_hash,purpose:row.purpose,accountId:row.account_id}:null;
}

export async function deleteLoginToken(tokenHash:string):Promise<void>{
  await queryRows("delete from public.account_login_tokens where token_hash = $1",[tokenHash]);
}

/* Authenticator app (the secret only ever sealed; see totp.ts) */

export async function totpFor(accountId:string):Promise<{sealed:string;lastStep:number|null;createdAt:string}|null>{
  const [row]=await queryRows<{secret_sealed:string;last_step:string|number|null;created_at:Timestamp}>(
    "select secret_sealed, last_step, created_at from public.account_totp where account_id = $1",[accountId]);
  return row?{sealed:row.secret_sealed,lastStep:row.last_step===null?null:Number(row.last_step),createdAt:iso(row.created_at)!}:null;
}

/** Turns the app on (or replaces its secret), counting the step of the code that proved it as used. */
export async function saveTotp(accountId:string,sealed:string,step:number):Promise<void>{
  await queryRows(
    `insert into public.account_totp (account_id, secret_sealed, last_step, created_at) values ($1, $2, $3, now())
     on conflict (account_id) do update set secret_sealed = excluded.secret_sealed, last_step = excluded.last_step, created_at = now()`,
    [accountId,sealed,step],
  );
}

/** Marks a code's step as used. False if that step (or a later one) was already used: the code is refused. */
export async function claimTotpStep(accountId:string,step:number):Promise<boolean>{
  const rows=await queryRows(
    "update public.account_totp set last_step = $2 where account_id = $1 and (last_step is null or last_step < $2) returning 1",[accountId,step]);
  return rows.length>0;
}

export async function deleteTotp(accountId:string):Promise<void>{
  await queryRows("delete from public.account_totp where account_id = $1",[accountId]);
}

/* Preferences */

export async function loadPreferences(accountId:string):Promise<{preferences:StoredPreferences;updatedAt:string|null}>{
  const [row]=await queryRows<{data:unknown;updated_at:Timestamp}>("select data, updated_at from public.account_preferences where account_id = $1",[accountId]);
  return {preferences:parseStoredPreferences(row?.data),updatedAt:row?iso(row.updated_at):null};
}

export async function savePreferences(accountId:string,preferences:StoredPreferences):Promise<void>{
  await queryRows(
    `insert into public.account_preferences (account_id, data, updated_at) values ($1, $2::jsonb, now())
     on conflict (account_id) do update set data = excluded.data, updated_at = now()`,
    [accountId,JSON.stringify(preferences)],
  );
}

/* The account page */

export type AccountOverview={
  createdAt:string; lastSeenAt:string;
  emailVerifiedAt:string|null; passwordChangedAt:string|null; activeSessions:number; totpSince:string|null;
};

/** What the account page shows about an account, in one statement. Never reads the email hash or password hash. */
export async function accountOverview(accountId:string):Promise<AccountOverview|null>{
  const [row]=await queryRows<{created_at:Timestamp;last_seen_at:Timestamp;email_verified_at:Timestamp|null;password_changed_at:Timestamp|null;active_sessions:number;totp_since:Timestamp|null}>(
    `select a.created_at, a.last_seen_at, e.verified_at as email_verified_at, w.updated_at as password_changed_at, t.created_at as totp_since,
        (select count(*)::int from public.account_sessions s where s.account_id = a.id and s.expires_at > now()) as active_sessions
      from public.accounts a
      left join public.account_emails e on e.account_id = a.id
      left join public.account_passwords w on w.account_id = a.id
      left join public.account_totp t on t.account_id = a.id
      where a.id = $1`,[accountId]);
  return row?{createdAt:iso(row.created_at)!,lastSeenAt:iso(row.last_seen_at)!,emailVerifiedAt:iso(row.email_verified_at),passwordChangedAt:iso(row.password_changed_at),activeSessions:Number(row.active_sessions),totpSince:iso(row.totp_since)}:null;
}

/* Export */

export async function accountSummary(accountId:string):Promise<{createdAt:string;lastSeenAt:string}|null>{
  const [row]=await queryRows<{created_at:Timestamp;last_seen_at:Timestamp}>("select created_at, last_seen_at from public.accounts where id = $1",[accountId]);
  return row?{createdAt:iso(row.created_at)!,lastSeenAt:iso(row.last_seen_at)!}:null;
}

/* Admin (callers must check currentAdmin first; see src/lib/account/admin.ts) */

export type AdminAccountRow={
  id:string; createdAt:string; lastSeenAt:string;
  emailLinked:boolean; hasPassword:boolean; hasTotp:boolean; passkeys:number; activeSessions:number; settingsSaved:boolean;
};

/** The newest accounts with how each one signs in. No email address is read: only whether one is linked. */
export async function listAccountsForAdmin(limit=200):Promise<AdminAccountRow[]>{
  return adminAccountRows("order by a.created_at desc limit $1",[limit]);
}

/** One account as the admin list shows it, or null if there is no such account. */
export async function adminAccount(id:string):Promise<AdminAccountRow|null>{
  return (await adminAccountRows("where a.id = $1",[id]))[0]??null;
}

async function adminAccountRows(tail:string,params:unknown[]):Promise<AdminAccountRow[]>{
  const rows=await queryRows<{id:string;created_at:Timestamp;last_seen_at:Timestamp;email_linked:boolean;has_password:boolean;has_totp:boolean;passkeys:number;active_sessions:number;settings_saved:boolean}>(
    `select a.id, a.created_at, a.last_seen_at,
        exists (select 1 from public.account_emails e where e.account_id = a.id) as email_linked,
        exists (select 1 from public.account_passwords w where w.account_id = a.id) as has_password,
        exists (select 1 from public.account_totp t where t.account_id = a.id) as has_totp,
        (select count(*)::int from public.account_passkeys k where k.account_id = a.id) as passkeys,
        (select count(*)::int from public.account_sessions s where s.account_id = a.id and s.expires_at > now()) as active_sessions,
        exists (select 1 from public.account_preferences p where p.account_id = a.id and p.data <> '{}'::jsonb) as settings_saved
      from public.accounts a ${tail}`,params);
  return rows.map((r)=>({id:r.id,createdAt:iso(r.created_at)!,lastSeenAt:iso(r.last_seen_at)!,emailLinked:r.email_linked,hasPassword:r.has_password,hasTotp:r.has_totp,passkeys:Number(r.passkeys),activeSessions:Number(r.active_sessions),settingsSaved:r.settings_saved}));
}

export async function countAccounts():Promise<number>{
  const [row]=await queryRows<{count:number}>("select count(*)::int as count from public.accounts");
  return Number(row?.count??0);
}

/** Ends every session an account has, on every browser. Returns how many were ended. */
export async function deleteAllSessions(accountId:string):Promise<number>{
  return (await queryRows("delete from public.account_sessions where account_id = $1 returning 1",[accountId])).length;
}

/* Daily cleanup, run by the threat score job. */

export async function cleanupAccounts():Promise<{sessions:number;tokens:number;challenges:number;rateEvents:number;unusedAccounts:number}>{
  const count=async(query:string,parameters:unknown[]=[])=>(await queryRows(query,parameters)).length;
  return {
    sessions:await count("delete from public.account_sessions where expires_at < now() returning 1"),
    tokens:await count("delete from public.account_login_tokens where expires_at < now() returning 1"),
    challenges:await count("delete from public.account_challenges where expires_at < now() returning 1"),
    rateEvents:await count("delete from public.account_rate_events where created_at < now() - interval '1 day' returning 1"),
    unusedAccounts:await count(
      `delete from public.accounts a where a.created_at < now() - make_interval(days => $1)
         and a.last_seen_at < now() - make_interval(days => $1)
         and not exists (select 1 from public.account_preferences p where p.account_id = a.id and p.data <> '{}'::jsonb)
         and not exists (select 1 from public.account_passwords w where w.account_id = a.id)
       returning 1`,
      [UNUSED_ACCOUNT_DAYS],
    ),
  };
}
