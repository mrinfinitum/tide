import {notFound} from "next/navigation";
import {AccountPanel} from "@/components/account/account-panel";
import {currentAdmin} from "@/lib/account/admin";
import {emailSignInEnabled,passwordSignInEnabled} from "@/lib/account/config";
import {currentSession} from "@/lib/account/session";
import {turnstileSiteKey} from "@/lib/account/turnstile";
import {pendingTwoStep,twoStepMethods} from "@/lib/account/two-step";
import type {CurrentSession} from "@/lib/account/session";

// Only the reviewer (an ADMIN_EMAILS account, see src/lib/account/admin.ts) sees anything here. Signed out, the page
// shows the site's own sign-in form, which reloads this page once signed in. Signed in as anyone else: not found.

export async function reviewer():Promise<CurrentSession|null>{
  return currentAdmin().catch(()=>null);
}

export async function SignIn(){
  if(await currentSession().catch(()=>null))notFound();
  if(!passwordSignInEnabled())return <section className="card mx-auto max-w-[460px] p-6"><p>Sign-in is switched off on this deployment.</p></section>;
  const pending=await pendingTwoStep().catch(()=>null);
  const twoStep=pending?await twoStepMethods(pending.accountId,pending.first):null;
  return <div className="py-4 md:py-10">
    <p className="mx-auto mb-4 max-w-[460px] text-center text-sm text-muted">Sign in with your Frontier Drift account to review posts.</p>
    <AccountPanel view={null} emailEnabled={emailSignInEnabled()} turnstileSiteKey={turnstileSiteKey()} twoStep={twoStep}/>
  </div>;
}
