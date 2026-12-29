import type {AiCapitalInterpretation} from "@/lib/types/ai-capital";

const panels=(insight:AiCapitalInterpretation)=>[
  {number:"01",label:"Economy",title:"A construction and equipment wave",body:insight.economy},
  {number:"02",label:"Crypto",title:"An indirect, conditional link",body:insight.crypto},
];

/** watch: also list what to watch next (off where the page's brief already lists it). */
export function AiImpact({insight,watch:showWatch=true}:{insight:AiCapitalInterpretation;watch?:boolean}){
  const watch=insight.watch.filter((item)=>!item.includes("Transformer")&&!item.includes("Power prices"));
  return <div><div className="grid gap-2 lg:grid-cols-2">{panels(insight).map((panel)=><article key={panel.label} className="card p-6 md:p-7"><p className="eyebrow flex items-center gap-2.5"><span className="index-num">{panel.number}</span><span aria-hidden className="h-px w-5 bg-[var(--line)]"/>{panel.label}</p><h3 className="display mt-4 text-2xl md:text-3xl">{panel.title}</h3><p className="mt-4 text-base leading-7 text-muted">{panel.body}</p></article>)}</div>{showWatch&&<div className="card mt-2 grid gap-4 p-6 md:grid-cols-[.34fr_1fr] md:p-7"><p className="eyebrow pt-1">What to watch next</p><ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">{watch.map((item)=><li key={item} className="flex gap-3 text-sm leading-6"><span aria-hidden className="text-sea">→</span><span>{item}</span></li>)}</ul></div>}</div>;
}
