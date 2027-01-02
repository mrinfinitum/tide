// Where a post stands, worked out from the append-only records. Pure, so the one rule that matters is tested:
// a version is approved only while it is its post's newest version and the owner's latest decision on it, for its
// exact content hash, is Accept. A newer version, or a later Reject, ends that approval.

export interface VersionRef{id:string;postId:string;number:number;contentHash:string;createdAt:string}
/** accept approves one version. reject sends it back with a change request. drop ("Reject completely") means the post
 *  is not to be posted in any version. */
export type Decision="accept"|"reject"|"drop";
export interface DecisionRef{versionId:string;contentHash:string;decision:Decision;changeRequest:string|null;decidedAt:string;decidedBy:string}
export interface PublicationRef{versionId:string;contentHash:string;platform:string;url:string|null;reportedAt:string}

export type PostState="draft"|"waiting"|"approved"|"changes-requested"|"rejected"|"published";
export const STATE_LABELS:Record<PostState,string>={draft:"Not sent for review",waiting:"Waiting for review",approved:"Approved",
  "changes-requested":"Changes requested",rejected:"Rejected completely",published:"Posted"};

const byTime=(a:{decidedAt:string},b:{decidedAt:string})=>Date.parse(a.decidedAt)-Date.parse(b.decidedAt);

/** The owner's current decision on a version: the latest one made for its exact hash. */
export function currentDecision(version:VersionRef,decisions:DecisionRef[]):DecisionRef|null{
  const mine=decisions.filter((d)=>d.versionId===version.id&&d.contentHash===version.contentHash).sort(byTime);
  return mine.at(-1)??null;
}

export function latestVersion<V extends VersionRef>(versions:V[],postId:string):V|null{
  return versions.filter((v)=>v.postId===postId).sort((a,b)=>a.number-b.number).at(-1)??null;
}

export function isApproved(version:VersionRef,versions:VersionRef[],decisions:DecisionRef[]):boolean{
  const newest=latestVersion(versions,version.postId);
  if(!newest||newest.id!==version.id)return false;
  return currentDecision(version,decisions)?.decision==="accept";
}

export function postState(postId:string,versions:VersionRef[],decisions:DecisionRef[],sentVersionIds:Set<string>,publications:PublicationRef[]):PostState{
  const newest=latestVersion(versions,postId);
  if(!newest)return "draft";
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
export function decisionAllowed(version:VersionRef,shownHash:string,versions:VersionRef[]):{ok:true}|{ok:false;reason:string}{
  if(version.contentHash!==shownHash)return {ok:false,reason:"This version changed after the page was opened. Reload to see the current version."};
  const newest=latestVersion(versions,version.postId);
  if(!newest||newest.id!==version.id)return {ok:false,reason:`A newer version (v${newest?.number}) has replaced this one. Review that version instead.`};
  return {ok:true};
}
