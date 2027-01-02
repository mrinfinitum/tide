// Where a post stands, worked out from the append-only records. Pure, so the one rule that matters is tested:
// a version is approved only while it is its post's newest version and the owner's latest decision on it, for its
// exact content hash, is Accept. A newer version, or a later Reject, ends that approval.

export interface VersionRef{id:string;postId:string;number:number;contentHash:string;createdAt:string}
/** accept approves one version. reject sends it back with a change request. drop ("Reject completely") means the post
 *  is not to be posted in any version. */
export type Decision="accept"|"reject"|"drop";
export interface DecisionRef{versionId:string;contentHash:string;decision:Decision;changeRequest:string|null;decidedAt:string;decidedBy:string}
export interface PublicationRef{versionId:string;contentHash:string;platform:string;url:string|null;reportedAt:string}
/** The social-media session took the post out of the queue, naming the version that was newest then. */
export interface WithdrawalRef{versionId:string;reason:string;withdrawnAt:string}

export type PostState="draft"|"waiting"|"approved"|"changes-requested"|"rejected"|"published"|"withdrawn";
export const STATE_LABELS:Record<PostState,string>={draft:"Not sent for review",waiting:"Waiting for review",approved:"Accepted",
  "changes-requested":"Changes requested",rejected:"Rejected completely",published:"Posted",withdrawn:"Withdrawn"};

const byTime=(a:{decidedAt:string},b:{decidedAt:string})=>Date.parse(a.decidedAt)-Date.parse(b.decidedAt);

/** The owner's current decision on a version: the latest one made for its exact hash. */
export function currentDecision(version:VersionRef,decisions:DecisionRef[]):DecisionRef|null{
  const mine=decisions.filter((d)=>d.versionId===version.id&&d.contentHash===version.contentHash).sort(byTime);
  return mine.at(-1)??null;
}

/** The owner's Reject, of either kind, still standing on this exact version: nothing has changed since. */
export function standingReject(version:VersionRef,decisions:DecisionRef[]):DecisionRef|null{
  const decision=currentDecision(version,decisions);
  return decision&&decision.decision!=="accept"?decision:null;
}

/** For a newer version: the last one before it that the owner decided on, if that decision sent it back. */
export function sentBackBefore<V extends VersionRef>(version:V,versions:V[],decisions:DecisionRef[]):{version:V;decision:DecisionRef}|null{
  const earlier=versions.filter((v)=>v.postId===version.postId&&v.number<version.number).sort((a,b)=>b.number-a.number);
  for(const v of earlier){const decision=currentDecision(v,decisions);if(decision)return decision.decision==="reject"?{version:v,decision}:null;}
  return null;
}

export function latestVersion<V extends VersionRef>(versions:V[],postId:string):V|null{
  return versions.filter((v)=>v.postId===postId).sort((a,b)=>a.number-b.number).at(-1)??null;
}

/** The withdrawal of this exact version, if the social-media session withdrew it. */
export const withdrawalOf=(version:VersionRef,withdrawals:WithdrawalRef[])=>withdrawals.find((w)=>w.versionId===version.id)??null;

export function isApproved(version:VersionRef,versions:VersionRef[],decisions:DecisionRef[],withdrawals:WithdrawalRef[]=[]):boolean{
  const newest=latestVersion(versions,version.postId);
  if(!newest||newest.id!==version.id)return false;
  if(withdrawalOf(version,withdrawals))return false;
  return currentDecision(version,decisions)?.decision==="accept";
}

export function postState(postId:string,versions:VersionRef[],decisions:DecisionRef[],sentVersionIds:Set<string>,publications:PublicationRef[],withdrawals:WithdrawalRef[]=[]):PostState{
  const newest=latestVersion(versions,postId);
  if(!newest)return "draft";
  if(withdrawalOf(newest,withdrawals))return "withdrawn";
  const decision=currentDecision(newest,decisions);
  if(decision?.decision==="accept")return publications.some((p)=>p.versionId===newest.id&&p.contentHash===newest.contentHash)?"published":"approved";
  if(decision?.decision==="reject")return "changes-requested";
  if(decision?.decision==="drop")return "rejected";
  return sentVersionIds.has(newest.id)?"waiting":"draft";
}

/**
 * Whether the owner may decide on this version now: it must still be its post's newest version, and the form must
 * name the hash the owner was shown, so a page left open on an older version cannot approve a newer one.
 */
export function decisionAllowed(version:VersionRef,shownHash:string,versions:VersionRef[],withdrawals:WithdrawalRef[]=[]):{ok:true}|{ok:false;reason:string}{
  if(version.contentHash!==shownHash)return {ok:false,reason:"This version changed after the page was opened. Reload to see the current version."};
  const newest=latestVersion(versions,version.postId);
  if(!newest||newest.id!==version.id)return {ok:false,reason:`A newer version (v${newest?.number}) has replaced this one. Review that version instead.`};
  const withdrawn=withdrawalOf(version,withdrawals);
  if(withdrawn)return {ok:false,reason:`The social-media session withdrew this post: ${withdrawn.reason}`};
  return {ok:true};
}

/** Whether the social-media session may withdraw the post now: not once its newest version is posted, and not twice. */
export function withdrawAllowed(state:PostState):{ok:true}|{ok:false;reason:string}{
  if(state==="published")return {ok:false,reason:"This post was already posted, so it can't be withdrawn. Take it down on the platform and mark it removed on the Posted page."};
  if(state==="withdrawn")return {ok:false,reason:"This post is already withdrawn."};
  return {ok:true};
}
