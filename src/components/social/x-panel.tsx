"use client";
import {useActionState} from "react";
import {checkX,connectX,disconnectX,type XState} from "@/app/social/x-actions";

const Result=({state}:{state:XState|null})=>state&&<p role={state.ok?"status":"alert"} className={`mt-2 text-sm ${state.ok?"":"text-rust"}`}>{state.message}</p>;

export function ConnectX({again=false}:{again?:boolean}){
  const [state,act,busy]=useActionState<XState|null,FormData>(connectX,null);
  return <form action={act}><button type="submit" disabled={busy} className={`pill ${again?"":"pill-active"}`}>{busy?"Opening X…":again?"Connect again":"Connect X"}</button><Result state={state}/></form>;
}

export function DisconnectX(){
  const [state,act,busy]=useActionState<XState|null,FormData>(disconnectX,null);
  return <form action={act}><button type="submit" disabled={busy} className="pill">{busy?"Disconnecting…":"Disconnect X"}</button><Result state={state}/></form>;
}

/** full reads every post again, which finds deleted ones and costs more. */
export function CheckX({full=false,label}:{full?:boolean;label:string}){
  const [state,act,busy]=useActionState<XState|null,FormData>(checkX,null);
  return <form action={act}><input type="hidden" name="full" value={full?"yes":"no"}/><button type="submit" disabled={busy} className="pill">{busy?"Checking…":label}</button><Result state={state}/></form>;
}
