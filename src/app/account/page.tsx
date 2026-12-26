import type {Metadata} from "next";
import {notFound} from "next/navigation";
import {AccountPanel, type AccountView} from "@/components/account/account-panel";
import {AppShell} from "@/components/layout/app-shell";
import {PageHero} from "@/components/layout/page-hero";
import {CONFIRM_MINUTES,accountsEnabled,emailSignInEnabled} from "@/lib/account/config";
import {PREFERENCE_FIELDS,PREFERENCE_LABELS} from "@/lib/account/preferences";
import {currentSession} from "@/lib/account/session";
import {emailHashForAccount,listPasskeys,loadPreferences} from "@/lib/account/store";

export const metadata:Metadata={title:"Your account",robots:{index:false,follow:false},alternates:{canonical:"/account"}};
export const dynamic="force-dynamic";

async function loadView():Promise<{view:AccountView|null;error:boolean}>{
  try{
    const session=await currentSession();
    if(!session)return {view:null,error:false};
    const [passkeys,email,{preferences}]=await Promise.all([listPasskeys(session.accountId),emailHashForAccount(session.accountId),loadPreferences(session.accountId)]);
    const confirmedAt=session.confirmedAt?Date.parse(session.confirmedAt):0;
    return {error:false,view:{
      passkeys:passkeys.map((key)=>({id:key.credentialId.slice(-8),createdAt:key.createdAt,lastUsedAt:key.lastUsedAt})),
      emailLinked:email!==null,
      kept:PREFERENCE_FIELDS.flatMap((field)=>{const entry=preferences[field];return entry?[{label:PREFERENCE_LABELS[field],at:entry.at}]:[];}),
      confirmed:Date.now()-confirmedAt<CONFIRM_MINUTES*60_000,
    }};
  }catch{
    return {view:null,error:true};
  }
}

export default async function AccountPage(){
  if(!accountsEnabled())notFound();
  const {view,error}=await loadView();
  return <AppShell active="account">
    <PageHero tone="teal" eyebrow="Account · optional" title={view?"Your account":"Keep your settings everywhere"}
      lede={<p>An account keeps your home board, watchlist, tracker order and theme the same in every browser. It holds no name and no email address, and you can download or delete it at any time.</p>}/>
    {error?<section className="card px-6 py-7 md:px-10"><p role="alert">Accounts are unavailable right now. The rest of the site works as usual, and your settings are still saved in this browser.</p></section>
      :<AccountPanel view={view} emailEnabled={emailSignInEnabled()}/>}
  </AppShell>;
}
