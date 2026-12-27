import type {Metadata} from "next";
import {notFound} from "next/navigation";
import {currentAdmin} from "@/lib/account/admin";
import {turnstileSiteKey} from "@/lib/account/turnstile";
import {AccountPanel, type AccountView} from "@/components/account/account-panel";
import {needsSetup} from "@/lib/account/fields";
import {AppShell} from "@/components/layout/app-shell";
import {CONFIRM_MINUTES,emailSignInEnabled,passwordSignInEnabled} from "@/lib/account/config";
import {PREFERENCE_FIELDS,PREFERENCE_LABELS} from "@/lib/account/preferences";
import {currentSession} from "@/lib/account/session";
import {accountOverview,listPasskeys,loadPreferences} from "@/lib/account/store";
import {pendingTwoStep,twoStepMethods,type TwoStepMethods} from "@/lib/account/two-step";

export const metadata:Metadata={title:"Your account",robots:{index:false,follow:false},alternates:{canonical:"/account"}};
export const dynamic="force-dynamic";

async function loadView():Promise<{view:AccountView|null;twoStep:TwoStepMethods|null;error:boolean}>{
  try{
    const session=await currentSession();
    if(!session){
      // Signed out, but maybe partway through signing in: show the second step instead of the sign-in form.
      const pending=await pendingTwoStep();
      return {view:null,twoStep:pending?await twoStepMethods(pending.accountId,pending.first):null,error:false};
    }
    const [overview,passkeys,{preferences},admin]=await Promise.all([accountOverview(session.accountId),listPasskeys(session.accountId),loadPreferences(session.accountId),currentAdmin().catch(()=>null)]);
    if(!overview)return {view:null,twoStep:null,error:false};
    const confirmedAt=session.confirmedAt?Date.parse(session.confirmedAt):0;
    return {error:false,twoStep:null,view:{
      ref:session.accountId.slice(0,8),
      createdAt:overview.createdAt,
      lastSeenAt:overview.lastSeenAt,
      passkeys:passkeys.map((key)=>({id:key.credentialId.slice(-8),createdAt:key.createdAt,lastUsedAt:key.lastUsedAt})),
      emailLinked:overview.emailVerifiedAt!==null,
      emailVerifiedAt:overview.emailVerifiedAt,
      hasPassword:overview.passwordChangedAt!==null,
      passwordChangedAt:overview.passwordChangedAt,
      totpSince:overview.totpSince,
      sessions:overview.activeSessions,
      preferences:PREFERENCE_FIELDS.map((field)=>({label:PREFERENCE_LABELS[field],at:preferences[field]?.at??null})),
      confirmed:Date.now()-confirmedAt<CONFIRM_MINUTES*60_000,
      admin:admin!==null,
    }};
  }catch{
    return {view:null,twoStep:null,error:true};
  }
}

export default async function AccountPage(){
  if(!passwordSignInEnabled())notFound();
  const {view,twoStep,error}=await loadView();
  const unavailable=<section className="card mx-auto max-w-[460px] px-6 py-7 md:px-9"><p role="alert">Accounts are unavailable right now. The rest of the site works as usual, and your settings are still saved in this browser.</p></section>;
  // Signed out, and signed in but not yet set up, the page is just one centered card.
  if(!view||needsSetup(view))return <AppShell active="account">
    <div className="px-0 py-6 md:py-14">{error?unavailable:<AccountPanel view={view} emailEnabled={emailSignInEnabled()} turnstileSiteKey={turnstileSiteKey()} twoStep={twoStep}/>}</div>
  </AppShell>;
  return <AppShell active="account">
    <AccountPanel view={view} emailEnabled={emailSignInEnabled()} turnstileSiteKey={turnstileSiteKey()}/>
  </AppShell>;
}
