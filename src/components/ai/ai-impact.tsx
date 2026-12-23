import type {AiCapitalInterpretation} from "@/lib/types/ai-capital";

const panels=(insight:AiCapitalInterpretation)=>[
  {number:"01",label:"Economy",title:"A construction and equipment wave",body:insight.economy},
  {number:"02",label:"Crypto",title:"An indirect, conditional link",body:insight.crypto},
];

export function AiImpact({insight}:{insight:AiCapitalInterpretation}){
  const watch=insight.watch.filter((item)=>!item.includes("Transformer")&&!item.includes("Power prices"));
  return <div><div className="grid border-y hairline lg:grid-cols-2">{panels(insight).map((panel)=><article key={panel.label} className="border-b hairline px-0 py-7 lg:border-b-0 lg:border-r lg:px-7 lg:first:pl-0 lg:last:border-r-0"><p className="eyebrow"><span className="mr-3 text-line">{panel.number}</span>{panel.label}</p><h3 className="mt-5 text-xl font-medium tracking-[-.03em] md:text-2xl">{panel.title}</h3><p className="mt-4 text-base leading-7 text-muted">{panel.body}</p></article>)}</div><div className="mt-8 grid gap-4 md:grid-cols-[.34fr_1fr]"><p className="eyebrow pt-1">What to watch next</p><ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">{watch.map((item)=><li key={item} className="flex gap-3 text-sm leading-6"><span className="text-sea">→</span><span>{item}</span></li>)}</ul></div></div>;
}
