import type {Metadata} from "next";
import Link from "next/link";
import {notFound} from "next/navigation";
import {currentAdmin} from "@/lib/account/admin";
import {turnstileSiteKey} from "@/lib/account/turnstile";
import {AccountPanel, type AccountView} from "@/components/account/account-panel";
import {needsSetup} from "@/lib/account/fields";
import {AppShell} from "@/components/layout/app-shell";
import {PageHero} from "@/components/layout/page-hero";
import {CONFIRM_MINUTES,emailSignInEnabled,passwordSignInEnabled} from "@/lib/account/config";
import {PREFERENCE_FIELDS,PREFERENCE_LABELS} from "@/lib/account/preferences";
import {currentSession} from "@/lib/account/session";
import {emailHashForAccount,listPasskeys,loadPreferences,passwordHashFor} from "@/lib/account/store";

export const metadata:Metadata={title:"Your account",robots:{index:false,follow:false},alternates:{canonical:"/account"}};
export const dynamic="force-dynamic";

async function loadView():Promise<{view:AccountView|null;error:boolean}>{
  try{
    const session=await currentSession();
    if(!session)return {view:null,error:false};
    const [passkeys,email,password,{preferences}]=await Promise.all([listPasskeys(session.accountId),emailHashForAccount(session.accountId),passwordHashFor(session.accountId),loadPreferences(session.accountId)]);
    const confirmedAt=session.confirmedAt?Date.parse(session.confirmedAt):0;
    return {error:false,view:{
      passkeys:passkeys.map((key)=>({id:key.credentialId.slice(-8),createdAt:key.createdAt,lastUsedAt:key.lastUsedAt})),
      emailLinked:email!==null,
      hasPassword:password!==null,
      kept:PREFERENCE_FIELDS.flatMap((field)=>{const entry=preferences[field];return entry?[{label:PREFERENCE_LABELS[field],at:entry.at}]:[];}),
      confirmed:Date.now()-confirmedAt<CONFIRM_MINUTES*60_000,
    }};
  }catch{
    return {view:null,error:true};
  }
}

export default async function AccountPage(){
  if(!passwordSignInEnabled())notFound();
  const {view,error}=await loadView();
  const unavailable=<section className="card mx-auto max-w-[460px] px-6 py-7 md:px-9"><p role="alert">Accounts are unavailable right now. The rest of the site works as usual, and your settings are still saved in this browser.</p></section>;
  // Signed out, and signed in but not yet set up, the page is just one centered card.
  if(!view||needsSetup(view))return <AppShell active="account">
    <div className="px-0 py-6 md:py-14">{error?unavailable:<AccountPanel view={view} emailEnabled={emailSignInEnabled()} turnstileSiteKey={turnstileSiteKey()}/>}</div>
  </AppShell>;
  const admin=await currentAdmin().catch(()=>null);
  return <AppShell active="account">
    <PageHero tone="teal" eyebrow="Account" title="Your account"
      lede={<p>Your home board, trackers, tracker page order and theme follow you to every browser you sign in to. Download or delete everything at any time.</p>}/>
    {admin&&<p className="mb-3"><Link href="/admin" className="pill pill-sm">Admin: users and sign-ups</Link></p>}
    <AccountPanel view={view} emailEnabled={emailSignInEnabled()} turnstileSiteKey={turnstileSiteKey()}/>
  </AppShell>;
}
