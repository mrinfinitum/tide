// The forecast scout: reads a week of stored headlines and proposes stories that could become present-day signals
// on the 2045 Horizon page. It only proposes. A person approves or dismisses each suggestion on the private review
// page, and an approved one is added to forecasts.ts only after its source has been read, fetched and hashed.
// Pure functions over headlines; no model calls. A headline qualifies when it names a forecast topic and reads
// like a signal (something launched, standardized, legislated or published), not commentary or market chatter.

import {SIGNALS,TOPIC_LABELS,type ForecastTopic,type Signal} from "./forecasts";
import {splitHeadline} from "@/lib/headline";
import type {ScoutStory} from "./scout";

/** Words that mark each forecast topic. Matched case-insensitively on whole words. */
export const TOPIC_TERMS:Record<ForecastTopic,readonly string[]>={
  internet:["llms\\.txt","robots\\.txt","pay per crawl","AI crawlers?","AI search","web standards?","W3C","IETF","open web"],
  ai:["frontier models?","open[- ]weights?","AI safety institute","model cards?","AI chips?","data cent(?:er|re)s?","compute clusters?"],
  agents:["AI agents?","agentic","Model Context Protocol","MCP","A2A","agent protocols?","computer use","browser agents?"],
  crypto:["stablecoins?","tokeni[sz](?:ation|ed)","CBDCs?","central bank digital currenc(?:y|ies)","GENIUS Act","MiCA","on-?chain"],
  transactions:["agentic commerce","agent payments?","AI payments?","x402","machine payments?","real-time payments?","instant payments?"],
  identity:["digital ID","digital identity","verifiable credentials?","passkeys?","age verification","proof of personhood","World ID","eIDAS","digital wallets?"],
  security:["prompt injection","AI-powered (?:cyber)?attacks?","model weights","AI vulnerabilit(?:y|ies)","post-quantum","deepfake fraud","AI red team(?:ing)?"],
  physical:["humanoids?","humanoid robots?","robotaxis?","autonomous vehicles?","self-driving","drones?","holograph(?:ic|y)","volumetric displays?","rare earths?","battery supply","power chips?","robotics"],
};

/** Words that make a headline read like a signal, with the kind of signal they suggest. */
const CUES:readonly [Signal["kind"],RegExp][]=[
  ["law",/\b(?:signs?|signed|(?:passes|passed) (?:the )?(?:bill|law|act)|enacts?|enacted|law|bill|act|regulations?|rules?|ban|bans|mandates?)\b/i],
  ["standard",/\b(?:standards?|specification|spec|ratif(?:y|ies|ied)|W3C|IETF|ISO)\b/i],
  ["protocol",/\b(?:protocol|open[- ]sources?|open[- ]sourced|API)\b/i],
  ["research",/\b(?:study|paper|researchers?|research|report|survey|benchmark)\b/i],
  ["product",/\b(?:launch(?:es|ed)?|unveil(?:s|ed)?|introduc(?:es|ed)|releas(?:es|ed)|debuts?|rolls? out|ships?|goes? live|available)\b/i],
];

/** Headlines about prices and trading are not signals, however topical. */
const NOISE=/\b(?:stock|stocks|shares|price prediction|price|rall(?:y|ies)|surges?|plunges?|soars?|tumbles?|ETF|buy now|top \d+|best \w+ to buy|webinar|podcast|sponsored)\b/i;

export const SIGNAL_RULES={limit:15,perTopic:4};

export interface SignalEvidence{title:string;publisher:string;url:string;publishedAt:string}
export interface SignalCandidate{
  key:string;topic:ForecastTopic;topicLabel:string;kind:Signal["kind"];
  title:string;publisher:string;url:string;publishedAt:string;
  /** The topic words and signal word that qualified it. */
  matched:string[];
  /** Other publishers' reports of the same story, grouped into this suggestion (at most three). */
  alsoReported:SignalEvidence[];
}

/** One key per story address, so the same story is never proposed twice. */
export function signalKey(url:string):string{
  try{
    const u=new URL(url);
    return `${u.host.replace(/^www\./,"")}${u.pathname.replace(/\/+$/,"")}`.toLowerCase().slice(0,300);
  }catch{return url.toLowerCase().slice(0,300);}
}

/** Topic words that name one specific thing (a law, protocol or standard): stories sharing one are one story. */
const NAMED=new Set(["llms\\.txt","robots\\.txt","pay per crawl","W3C","IETF","AI safety institute","Model Context Protocol","MCP","A2A","GENIUS Act","MiCA","x402","World ID","eIDAS"]);

const word=(term:string)=>new RegExp(`(?<![\\p{L}\\p{N}])(?:${term})(?![\\p{L}\\p{N}])`,"iu");
const TOPIC_PATTERNS=Object.entries(TOPIC_TERMS).map(([topic,terms])=>({topic:topic as ForecastTopic,terms:terms.map((t)=>({term:t,re:word(t)}))}));

const COMMON=new Set("with from that this have will into over under after their about says said report reports than more most what when your just also some been being make makes made".split(" "));
const words=(text:string)=>new Set(text.toLowerCase().split(/[^a-z0-9]+/).filter((w)=>w.length>=4&&!COMMON.has(w)).map((w)=>w.replace(/(?<=[a-z]{3})s$/,"")));
// The topic words themselves ("humanoid robot", "stablecoin") say nothing about whether two stories are the same.
const TOPIC_WORDS=new Set(Object.values(TOPIC_TERMS).flat().flatMap((term)=>[...words(term.replace(/\(\?:[^)]*\)\??|[?\\]/g," "))]));

/** Share of distinctive words, other than topic words, that two headlines have in common (Jaccard), 0 to 1. */
export function overlap(a:string,b:string):number{
  const strip=(set:Set<string>)=>new Set([...set].filter((w)=>!TOPIC_WORDS.has(w)));
  const x=strip(words(a)),y=strip(words(b));
  if(!x.size||!y.size)return 0;
  let both=0;for(const w of x)if(y.has(w))both+=1;
  return both/(x.size+y.size-both);
}

export function scoutSignals(stories:readonly ScoutStory[],rules=SIGNAL_RULES,skip:ReadonlySet<string>=new Set(),existing:readonly Signal[]=SIGNALS):SignalCandidate[]{
  const known=new Set([...existing.map((s)=>signalKey(s.uri)),...skip]);
  const seenTitles=new Set<string>();
  const scored:{candidate:SignalCandidate;score:number;terms:string[]}[]=[];
  for(const story of [...stories].sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt))){
    const key=signalKey(story.url);
    if(known.has(key))continue;
    const {headline,publisher}=splitHeadline(story.title,story.sourceName);
    if(NOISE.test(headline))continue;
    const titleKey=headline.toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
    if(seenTitles.has(titleKey))continue;
    const cue=CUES.find(([,re])=>re.test(headline));
    if(!cue)continue;
    let best:{topic:ForecastTopic;terms:string[]}|null=null;
    for(const {topic,terms} of TOPIC_PATTERNS){
      const hits=terms.filter(({re})=>re.test(headline)).map(({term})=>term);
      if(hits.length&&(!best||hits.length>best.terms.length))best={topic,terms:hits};
    }
    if(!best)continue;
    seenTitles.add(titleKey);
    const matchedWords=[...best.terms.map((t)=>headline.match(word(t))?.[0]??t),headline.match(cue[1])?.[0]??cue[0]];
    scored.push({terms:best.terms,score:best.terms.length*2+(cue[0]==="product"?0:1),candidate:{
      key,topic:best.topic,topicLabel:TOPIC_LABELS[best.topic],kind:cue[0],title:headline,publisher,url:story.url,publishedAt:story.publishedAt,matched:matchedWords,alsoReported:[],
    }});
  }
  const perTopic=new Map<ForecastTopic,number>();
  const out:SignalCandidate[]=[];
  const termsOf=new Map<string,string[]>();
  for(const {candidate,terms} of scored.sort((a,b)=>b.score-a.score||b.candidate.publishedAt.localeCompare(a.candidate.publishedAt))){
    // The same story from several publishers is one suggestion: the others are listed as also reported. Stories are
    // the same when their headlines share most distinctive words or name the same law, protocol or standard.
    const same=out.find((chosen)=>chosen.topic===candidate.topic&&(overlap(chosen.title,candidate.title)>=0.2||(termsOf.get(chosen.key)??[]).some((t)=>NAMED.has(t)&&terms.includes(t))));
    if(same){
      if(!same.alsoReported.some((e)=>e.url===candidate.url))same.alsoReported=[{title:candidate.title,publisher:candidate.publisher,url:candidate.url,publishedAt:candidate.publishedAt},...same.alsoReported].slice(0,3);
      continue;
    }
    const n=perTopic.get(candidate.topic)??0;
    if(n>=rules.perTopic)continue;
    perTopic.set(candidate.topic,n+1);
    termsOf.set(candidate.key,terms);
    out.push(candidate);
    if(out.length>=rules.limit)break;
  }
  return out;
}
