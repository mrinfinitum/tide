"use server";
import {refresh} from "next/cache";
import {currentAdmin} from "@/lib/account/admin";
import {emailHashForAccount} from "@/lib/account/store";
import {applyIssueEdits,INTRO_MAX,issueHash,parseIssueContent,SUBJECT_MAX} from "@/lib/newsletter/issue";
import {makeDraft} from "@/lib/newsletter/issue-draft";
import {approveIssue,listIssues,tablesMissing,unapproveIssue,updateDraft} from "@/lib/newsletter/issue-store";
import {sendTest} from "@/lib/newsletter/send";

export interface IssueState{ok:boolean;message:string}

const text=(form:FormData,name:string)=>{const v=form.get(name);return typeof v==="string"?v.replace(/\r\n?/g,"\n").trim():"";};

/** Save, test, approve, take back an approval, or make this week's draft. The editor is checked again on every call,
 *  because server actions can be called directly. Nothing here emails a subscriber: the morning job does that. */
export async function issueAction(_state:IssueState|null,form:FormData):Promise<IssueState>{
  const admin=await currentAdmin().catch(()=>null);
  if(!admin)return {ok:false,message:"Sign in as an editor first."};
  const intent=text(form,"intent");
  try{
    const result=intent==="draft"?await draft():await onIssue(intent,form,admin.accountId);
    refresh();
    return result;
  }catch(error){
    if(tablesMissing(error))return {ok:false,message:"The newsletter tables don't exist in the database yet."};
    console.error("[newsletter] editor action failed",error instanceof Error?error.message:error);
    return {ok:false,message:"That didn't work. Nothing was sent. Try again."};
  }
}

const draft=async():Promise<IssueState>=>await makeDraft(new Date())?{ok:true,message:"Drafted from the last seven days."}:{ok:false,message:"Today's issue is already drafted."};

async function onIssue(intent:string,form:FormData,accountId:string):Promise<IssueState>{
  const issue=(await listIssues()).find((i)=>i.id===text(form,"id"));
  if(!issue)return {ok:false,message:"This issue no longer exists. Reload the page."};
  if(intent==="unapprove")return await unapproveIssue(issue.id)?{ok:true,message:"Approval taken back. It's a draft again."}:{ok:false,message:"Too late to take back: it has started going out."};
  const shownHash=text(form,"hash"),content=parseIssueContent(issue.content);
  if(!content||issue.status!=="draft"||shownHash!==issue.contentHash)return {ok:false,message:"This issue changed since you opened it. Reload the page."};
  const subject=text(form,"subject").replace(/\s+/g," ").slice(0,SUBJECT_MAX),intro=text(form,"intro").slice(0,INTRO_MAX);
  if(!subject)return {ok:false,message:"The subject can't be empty."};
  const edited={subject,intro,content:JSON.stringify(applyIssueEdits(content,form))};
  const hash=issueHash(edited);
  if(!await updateDraft({id:issue.id,shownHash,...edited,hash}))return {ok:false,message:"This issue changed since you opened it. Reload the page."};
  if(intent==="test")return sendTest({...issue,...edited},await emailHashForAccount(accountId));
  if(intent==="approve")return await approveIssue({id:issue.id,hash,accountId})?{ok:true,message:"Approved."}:{ok:false,message:"Saved, but not approved. Reload the page."};
  return {ok:true,message:"Saved."};
}
