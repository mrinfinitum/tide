"use server";
import {refresh} from "next/cache";
import {currentAdmin} from "@/lib/account/admin";
import {UUID} from "@/lib/social/api";
import {metaToken} from "@/lib/social/config";
import {PLATFORM_NAMES} from "@/lib/social/content";
import {canDeleteInstagram,deleteInstagram} from "@/lib/social/meta-delete";
import {cancelTakedown,finishTakedown,noteTakedown,postedById,requestTakedown} from "@/lib/social/store";

// The owner's Delete on the Live posts page. The choice is recorded first. An Instagram post is then deleted right away
// when the key allows it. Anything else, or a refusal, stays on the list for the social-media session to take down by
// hand. A post is marked removed only once it is known to be down.

export interface TakedownState{ok:boolean;message:string}
const no=(message:string):TakedownState=>({ok:false,message});

export async function deletePosted(_state:TakedownState|null,form:FormData):Promise<TakedownState>{
  const admin=await currentAdmin().catch(()=>null);
  if(!admin)return no("Sign in as the reviewer first.");
  const id=form.get("postedId");
  if(typeof id!=="string"||!UUID.test(id)||form.get("confirm")!=="yes")return no("This form is out of date. Reload the page.");
  const post=await postedById(id);
  if(!post)return no("This post is not in the list any more. Reload the page.");
  if(post.removedAt)return no("This post is already removed.");
  const request=await requestTakedown(post.id,admin.accountId);
  if(!request)return no("You already asked for this one to be deleted. Reload the page.");
  const name=PLATFORM_NAMES[post.platform],token=metaToken();
  let message=`The social manager will delete it from ${name} by hand.`;
  if(post.platform==="instagram"&&token&&await canDeleteInstagram({token})){
    const outcome=await deleteInstagram({token,url:post.url});
    if(outcome.deleted){
      try{await finishTakedown(request);}
      catch(error){
        console.error("social: deleted from Instagram, but the record could not be saved",error);
        return {ok:true,message:"Deleted from Instagram. The app's own record could not be saved, so it may still show here."};
      }
      refresh();
      return {ok:true,message:"Deleted from Instagram."};
    }
    await noteTakedown(request,outcome.message);
    message=`Not deleted yet. ${outcome.message} ${message}`;
  }
  refresh();
  return {ok:true,message};
}

/** Ends a request that hasn't been carried out yet. */
export async function keepPosted(_state:TakedownState|null,form:FormData):Promise<TakedownState>{
  if(!(await currentAdmin().catch(()=>null)))return no("Sign in as the reviewer first.");
  const id=form.get("postedId");
  if(typeof id!=="string"||!UUID.test(id))return no("This form is out of date. Reload the page.");
  const kept=await cancelTakedown(id);
  refresh();
  return kept?{ok:true,message:"Canceled. The post stays up."}:no("Too late to cancel: it was already deleted, or canceled before.");
}
