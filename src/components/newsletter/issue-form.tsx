"use client";
import {startTransition,useActionState} from "react";
import {issueAction,type IssueState} from "@/app/account/newsletter/actions";

/** The form around one issue. Sent by hand rather than through the form's action, because React empties a form after
 *  its action, a failed one too, and that would lose what the owner typed. */
export function IssueForm({children}:{children:React.ReactNode}){
  const [state,act,busy]=useActionState<IssueState|null,FormData>(issueAction,null);
  return <form onSubmit={(event)=>{
    event.preventDefault();
    const form=new FormData(event.currentTarget,(event.nativeEvent as SubmitEvent).submitter);
    startTransition(()=>act(form));
  }}>
    <fieldset disabled={busy} className="contents">{children}</fieldset>
    <p role="status" className={`mt-3 min-h-6 text-sm ${state&&!state.ok?"text-rust":""}`}>{busy?"Working…":state?.message}</p>
  </form>;
}
