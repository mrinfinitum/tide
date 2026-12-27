import "server-only";
import {queryRows} from "@/lib/db/server";
import {CONFIRM_HOURS,PENDING_KEEP_DAYS} from "./config";

// Every newsletter query lives here, so routes never write SQL. Rows are found by the address's keyed hash or by
// the subscriber id, never by the address itself, which is stored only sealed.

export type SubscribeOutcome="send-confirmation"|"already-confirmed";

/**
 * Records a sign-up as pending with a fresh confirmation link. A new address gets a new row; a pending or
 * unsubscribed one is re-armed with the new sealed address and link. A confirmed subscriber is left alone and
 * gets no email, so the box can't be used to flood someone's inbox.
 */
export async function recordSignup(input:{id:string;emailHash:string;emailSealed:string;source:string;consentText:string;confirmTokenHash:string}):Promise<SubscribeOutcome>{
  const [row]=await queryRows<{status:string;armed:boolean}>(
    `insert into public.newsletter_subscribers (id, email_hash, email_sealed, status, source, consent_text, confirm_token_hash, confirm_expires_at)
       values ($1, $2, $3, 'pending', $4, $5, $6, now() + make_interval(hours => $7))
     on conflict (email_hash) do update set
       email_sealed = case when newsletter_subscribers.status = 'confirmed' then newsletter_subscribers.email_sealed else excluded.email_sealed end,
       status = case when newsletter_subscribers.status = 'confirmed' then 'confirmed' else 'pending' end,
       source = case when newsletter_subscribers.status = 'confirmed' then newsletter_subscribers.source else excluded.source end,
       consent_text = case when newsletter_subscribers.status = 'confirmed' then newsletter_subscribers.consent_text else excluded.consent_text end,
       confirm_token_hash = case when newsletter_subscribers.status = 'confirmed' then null else excluded.confirm_token_hash end,
       confirm_expires_at = case when newsletter_subscribers.status = 'confirmed' then null else excluded.confirm_expires_at end,
       unsubscribed_at = case when newsletter_subscribers.status = 'confirmed' then newsletter_subscribers.unsubscribed_at else null end
     returning status, confirm_token_hash is not null as armed`,
    [input.id,input.emailHash,input.emailSealed,input.source,input.consentText,input.confirmTokenHash,CONFIRM_HOURS]);
  return row?.armed?"send-confirmation":"already-confirmed";
}

/** Confirms the pending sign-up this link belongs to. True if it did; false for a used, expired or unknown link. */
export async function confirmSignup(confirmTokenHash:string):Promise<boolean>{
  const rows=await queryRows(
    `update public.newsletter_subscribers
        set status = 'confirmed', confirmed_at = now(), confirm_token_hash = null, confirm_expires_at = null
      where confirm_token_hash = $1 and status = 'pending' and confirm_expires_at > now()
      returning 1`,[confirmTokenHash]);
  return rows.length>0;
}

/**
 * Unsubscribes: deletes the sealed address and keeps only the hash, so this address is never emailed again unless
 * its owner signs up again. Safe to repeat. False only if there is no such subscriber.
 */
export async function unsubscribe(id:string):Promise<boolean>{
  const rows=await queryRows(
    `update public.newsletter_subscribers
        set status = 'unsubscribed', email_sealed = null, confirm_token_hash = null, confirm_expires_at = null,
            unsubscribed_at = coalesce(unsubscribed_at, now())
      where id = $1
      returning 1`,[id]);
  return rows.length>0;
}

/** Daily cleanup: deletes sign-ups whose confirmation link expired more than PENDING_KEEP_DAYS ago, never confirmed. */
export async function cleanupNewsletter():Promise<{expiredSignups:number}>{
  const rows=await queryRows(
    `delete from public.newsletter_subscribers
      where status = 'pending' and confirm_expires_at < now() - make_interval(days => $1)
      returning 1`,[PENDING_KEEP_DAYS]);
  return {expiredSignups:rows.length};
}
