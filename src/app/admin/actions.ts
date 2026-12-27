"use server";
import {refresh} from "next/cache";
import {currentAdmin} from "@/lib/account/admin";
import {isAccountId} from "@/lib/account/admin-stats";
import {deleteAccount,deleteAllSessions} from "@/lib/account/store";

// Server actions can be called directly, not only from the page, so each one checks the admin again, accepts only
// a well-formed account id, and refuses to act on the admin's own account (use the account page for that).
async function targetAccount(form:FormData):Promise<string>{
  const admin=await currentAdmin();
  if(!admin)throw new Error("Not allowed");
  const id=form.get("account");
  if(!isAccountId(id))throw new Error("Unknown account");
  if(id===admin.accountId)throw new Error("Use your account page to change your own account");
  return id;
}

export async function signOutEverywhere(form:FormData){
  const id=await targetAccount(form);
  await deleteAllSessions(id);
  refresh();
}

export async function removeAccount(form:FormData){
  const id=await targetAccount(form);
  if(form.get("confirm")!=="yes")throw new Error("Tick the box to confirm");
  await deleteAccount(id);
  refresh();
}
