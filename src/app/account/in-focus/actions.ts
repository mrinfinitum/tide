"use server";
import {refresh,updateTag} from "next/cache";
import {currentAdmin} from "@/lib/account/admin";
import {decideDraft} from "@/lib/data/repositories/spotlight-drafts";

// Each action checks the editor again: server actions can be called directly, not only from the page.
async function editorOrThrow(){
  if(!(await currentAdmin()))throw new Error("Not allowed");
}
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const idOf=(form:FormData)=>{const value=form.get("id");if(typeof value!=="string"||!UUID.test(value))throw new Error("Unknown draft");return value;};
const text=(form:FormData,name:string)=>{const value=form.get(name);return typeof value==="string"?value.slice(0,200):"";};

/** Approved drafts are on the News desk at once: the cached list is expired, not left to age out. */
function shown(){
  updateTag("db-read:approved-spotlights");
  refresh();
}

export async function approveDraft(form:FormData){
  await editorOrThrow();
  await decideDraft(idOf(form),"approved",null);
  shown();
}

export async function rejectDraft(form:FormData){
  await editorOrThrow();
  await decideDraft(idOf(form),"rejected",text(form,"reason")||"Rejected");
  shown();
}

export async function reopenDraft(form:FormData){
  await editorOrThrow();
  await decideDraft(idOf(form),"pending",null);
  shown();
}
