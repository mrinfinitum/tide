"use client";

import {useCallback,useEffect,useRef,useState,useSyncExternalStore} from "react";
import {personalPreferencesSchema,type PersonalPreferences} from "@/lib/guidance/preferences";
import type {PersonalGuide} from "@/lib/guidance/types";

const STORAGE_KEY="tide.guide.preferences.v1";
type PreferenceDraft={ [Key in keyof PersonalPreferences]:PersonalPreferences[Key]|"" };
type Question={key:keyof PersonalPreferences;label:string;hint:string;options:{value:string;label:string}[]};

const emptyDraft:PreferenceDraft={timeHorizon:"",goal:"",lossTolerance:"",emergencySavings:"",highInterestDebt:"",contributionStyle:"",liquidityNeed:""};
const questions:Question[]=[
  {key:"timeHorizon",label:"Time horizon",hint:"When might this invested money be needed?",options:[{value:"under-3-years",label:"Under 3 years"},{value:"3-to-7-years",label:"3–7 years"},{value:"8-plus-years",label:"8+ years"}]},
  {key:"goal",label:"Primary goal",hint:"What matters most for this pool of money?",options:[{value:"protect-capital",label:"Protect capital"},{value:"balanced-growth",label:"Balance growth and stability"},{value:"long-term-growth",label:"Long-term growth"}]},
  {key:"lossTolerance",label:"Ability to tolerate losses",hint:"Choose the answer that would still feel true during a decline.",options:[{value:"low",label:"Low — a 10% decline would change my plan"},{value:"medium",label:"Medium — I could stay with the plan"},{value:"high",label:"High — I accept large declines"}]},
  {key:"emergencySavings",label:"Emergency savings",hint:"Keep this separate from money exposed to market losses.",options:[{value:"funded",label:"Fully funded"},{value:"building",label:"Still building"},{value:"not-started",label:"Not in place"}]},
  {key:"highInterestDebt",label:"High-interest debt",hint:"Credit cards and other costly balances usually outrank market timing.",options:[{value:"none",label:"None"},{value:"yes",label:"Yes"},{value:"not-sure",label:"Not sure"}]},
  {key:"contributionStyle",label:"Money to deploy",hint:"This changes which pacing guidance is relevant.",options:[{value:"recurring",label:"Recurring contributions"},{value:"lump-sum",label:"Lump sum"},{value:"both",label:"Both"}]},
  {key:"liquidityNeed",label:"Near-term liquidity",hint:"When could you need a meaningful part of this money?",options:[{value:"within-2-years",label:"Within 2 years"},{value:"2-to-5-years",label:"2–5 years"},{value:"5-plus-years",label:"More than 5 years"}]},
];

const toneText={positive:"text-sea",negative:"text-rust",neutral:"text-ink"} as const;
const toneRow={positive:"signal-positive-row",negative:"signal-negative-row",neutral:"signal-neutral-row"} as const;

function subscribeToStorage(callback:()=>void){window.addEventListener("storage",callback);return()=>window.removeEventListener("storage",callback);}
function getStoredPreferences(){return window.localStorage.getItem(STORAGE_KEY);}
function parseStoredPreferences(stored:string|null):PersonalPreferences|null{
  if(!stored)return null;
  try{const parsed=personalPreferencesSchema.safeParse(JSON.parse(stored));return parsed.success?parsed.data:null;}catch{return null;}
}

function PersonalGuideForm({initialPreferences}:{initialPreferences:PersonalPreferences|null}){
  const [draft,setDraft]=useState<PreferenceDraft>(initialPreferences??emptyDraft);
  const [guide,setGuide]=useState<PersonalGuide|null>(null);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState<string|null>(null);
  const [saved,setSaved]=useState(initialPreferences!==null);
  const [dirty,setDirty]=useState(false);
  const requestId=useRef(0);

  const requestGuide=useCallback(async(preferences:PersonalPreferences)=>{
    const currentRequest=++requestId.current;
    setLoading(true);
    setError(null);
    try{
      const response=await fetch("/api/guide/personalize",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(preferences),cache:"no-store"});
      const payload=await response.json() as {guide?:PersonalGuide;error?:string};
      if(!response.ok||!payload.guide)throw new Error(payload.error??"Unable to calculate personal guidance.");
      if(currentRequest===requestId.current)setGuide(payload.guide);
    }catch(cause){
      if(currentRequest===requestId.current){setGuide(null);setError(cause instanceof Error?cause.message:"Unable to calculate personal guidance.");}
    }finally{
      if(currentRequest===requestId.current)setLoading(false);
    }
  },[]);

  useEffect(()=>{
    const timeout=initialPreferences?window.setTimeout(()=>{void requestGuide(initialPreferences);},0):undefined;
    return()=>{if(timeout!==undefined)window.clearTimeout(timeout);requestId.current+=1;};
  },[initialPreferences,requestGuide]);

  function submit(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();
    const parsed=personalPreferencesSchema.safeParse(draft);
    if(!parsed.success){setError("Answer every question before applying your guardrails.");return;}
    window.localStorage.setItem(STORAGE_KEY,JSON.stringify(parsed.data));
    setSaved(true);setDirty(false);void requestGuide(parsed.data);
  }

  function reset(){
    requestId.current+=1;
    window.localStorage.removeItem(STORAGE_KEY);
    setDraft(emptyDraft);setGuide(null);setError(null);setLoading(false);setSaved(false);setDirty(false);
  }

  return <section className="border-b hairline" aria-labelledby="personal-setup-title">
    <div className="grid bg-surface lg:grid-cols-[.62fr_1.38fr]">
      <div className="border-b hairline px-5 py-10 md:px-10 md:py-14 lg:border-b-0 lg:border-r">
        <p className="eyebrow">01 · Personal guardrails</p>
        <h2 id="personal-setup-title" className="mt-4 max-w-xl text-[clamp(2rem,4vw,3.8rem)] font-medium uppercase leading-[.94] tracking-[-.055em]">Set the context macro scores cannot know</h2>
        <p className="mt-6 max-w-xl text-base leading-7 text-muted">Seven broad answers separate personal suitability from the market environment. TIDE does not ask for account access, exact wealth, or brokerage credentials.</p>
        <div className="mt-8 border-l-2 border-sea pl-4 text-sm leading-6 text-muted"><p>Preferences are saved only in this browser. They are sent to TIDE only to calculate this view and are not written to the database.</p></div>
      </div>
      <form onSubmit={submit} className="px-5 py-10 md:px-10 md:py-14">
        <div className="grid gap-x-8 gap-y-7 md:grid-cols-2">
          {questions.map((question)=><label key={question.key} htmlFor={`guide-${question.key}`} className="block border-t hairline pt-4">
            <span className="text-sm font-semibold">{question.label}</span>
            <span className="mt-1 block text-xs leading-5 text-muted">{question.hint}</span>
            <select id={`guide-${question.key}`} name={question.key} required value={draft[question.key]} onChange={(event)=>{setDraft((current)=>({...current,[question.key]:event.target.value}));setDirty(true);}} className="mt-3 w-full border border-line bg-paper px-3 py-3 text-sm text-ink outline-none focus:border-sea">
              <option value="">Choose one</option>
              {question.options.map((option)=><option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </label>)}
        </div>
        <div className="mt-9 flex flex-wrap items-center gap-4 border-t hairline pt-6">
          <button type="submit" disabled={loading} className="bg-inverse px-5 py-3 font-mono text-[11px] font-semibold uppercase tracking-[.1em] text-inverse-text disabled:cursor-wait disabled:opacity-60">{loading?"Calculating…":guide?"Update my guide →":"Build my guide →"}</button>
          {saved&&<button type="button" onClick={reset} className="px-2 py-3 font-mono text-[11px] font-semibold uppercase tracking-[.1em] text-muted hover:text-ink">Clear saved answers</button>}
          <p className="text-xs text-muted" aria-live="polite">{dirty&&saved?"Changes are not applied yet.":saved?"Saved in this browser.":"Nothing is saved until you apply it."}</p>
        </div>
        {error&&<p role="alert" className="mt-5 border-l-2 border-rust pl-4 text-sm text-rust">{error}</p>}
      </form>
    </div>

    {guide&&<div aria-live="polite">
      <div className="bg-inverse px-5 py-10 text-inverse-text md:px-10 md:py-12">
        <p className="eyebrow !text-inverse-muted">Your guardrail-adjusted posture</p>
        <h3 className="mt-4 max-w-5xl text-[clamp(2.2rem,5vw,4.8rem)] font-medium uppercase leading-[.92] tracking-[-.06em]">{guide.state}</h3>
        <p className="mt-5 max-w-3xl text-base leading-7 text-inverse-muted">{guide.summary}</p>
      </div>
      <div className="px-5 py-10 md:px-10 md:py-14">
        <p className="eyebrow">Why TIDE reached each conclusion</p>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-muted">Personal answers set the boundaries. Market scores can change pacing inside those boundaries, but cannot override them.</p>
        <div className="mt-7 border-t hairline">
          {guide.conclusions.map((item)=><article key={item.label} className={`${toneRow[item.tone]} grid gap-5 border-b hairline px-4 py-6 xl:grid-cols-[.75fr_1.25fr_1fr] xl:px-6`}>
            <div><p className="eyebrow text-ink">{item.label}</p><h4 className={`mt-3 text-lg font-semibold uppercase tracking-[-.02em] ${toneText[item.tone]}`}>{item.state}</h4><p className="mt-3 text-sm leading-6 text-muted">{item.explanation}</p></div>
            <div><p className="eyebrow text-ink">Your answers</p><dl className="mt-3 grid gap-2 sm:grid-cols-2">{item.personalEvidence.map((evidence)=><div key={`${evidence.label}-${evidence.value}`}><dt className="text-xs text-muted">{evidence.label}</dt><dd className="text-sm font-medium">{evidence.value}</dd></div>)}</dl></div>
            <div><p className="eyebrow text-ink">Market evidence</p>{item.marketEvidence.map((evidence)=><div key={evidence.label} className="mt-3"><p className="text-sm font-medium">{evidence.label}: {evidence.value}</p><p className="mt-1 font-mono text-[10px] uppercase leading-4 tracking-[.06em] text-muted">{evidence.source}<br/>{evidence.observedAt}</p></div>)}</div>
          </article>)}
        </div>
      </div>
    </div>}
  </section>;
}

export function PersonalGuideSetup(){
  const stored=useSyncExternalStore(subscribeToStorage,getStoredPreferences,()=>null);
  const initialPreferences=parseStoredPreferences(stored);
  return <PersonalGuideForm key={stored??"new-profile"} initialPreferences={initialPreferences}/>;
}
