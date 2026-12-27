"use server";
import {refresh} from "next/cache";
import {currentAdmin} from "@/lib/account/admin";
import {approveSignal,dismissSignal,unapproveSignal} from "@/lib/data/repositories/scout";

// Each action checks the editor again: server actions can be called directly, not only from the page.
async function editorOrThrow(){
  if(!(await currentAdmin()))throw new Error("Not allowed");
}
const text=(form:FormData,name:string)=>{const value=form.get(name);return typeof value==="string"?value.slice(0,400):"";};

export async function approve(form:FormData){
  await editorOrThrow();
  await approveSignal(text(form,"key"));
  refresh();
}

export async function dismiss(form:FormData){
  await editorOrThrow();
  await dismissSignal(text(form,"key"),text(form,"label"),text(form,"reason"));
  refresh();
}

export async function undoApproval(form:FormData){
  await editorOrThrow();
  await unapproveSignal(text(form,"key"));
  refresh();
}
