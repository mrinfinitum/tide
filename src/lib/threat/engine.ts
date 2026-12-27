import {CATEGORY_DEFINITIONS,THREAT_CATEGORIES,type SourceKind,type ThreatCategory,type ThreatStage} from "./taxonomy";

// Deterministic AI Threat Index. Inputs are stored Claude classifications; this module never
// calls a model. Identical inputs and asOf always produce identical output.

export const THREAT_INDEX_VERSION=1;

export const THREAT_INDEX_CONFIG={
  version:THREAT_INDEX_VERSION,
  windowDays:7,
  halfLifeDays:3,
  saturation:24,
  breadthShare:.7,
  peakShare:.3,
  severityWeights:[0,1,2.5,5,8] as readonly number[],
  stageWeights:{speculative:.4,warning:.6,reported_incident:1,confirmed_harm:1.3,policy_response:.5} satisfies Record<ThreatStage,number>,
  sourceWeights:{official:1.2,incident:1.2,press:1,breaking:.8,company:.7} satisfies Record<SourceKind,number>,
  levels:[{min:80,label:"Severe"},{min:60,label:"High"},{min:40,label:"Elevated"},{min:20,label:"Guarded"},{min:0,label:"Low"}],
} as const;

export interface ThreatSignal {
  category:ThreatCategory;
  severity:number;
  rationale:string;
}

export interface ClassifiedStory {
  newsItemId:string;
  classificationId:string;
  title:string;
  url:string;
  sourceName:string;
  sourceKind:SourceKind;
  publishedAt:string;
  availableAt:string;
  classifiedAt:string;
  model:string;
  promptVersion:number;
  relevant:boolean;
  stage:ThreatStage;
  signals:ThreatSignal[];
}

export interface StoryContribution {
  newsItemId:string;
  classificationId:string;
  title:string;
  url:string;
  sourceName:string;
  category:ThreatCategory;
  severity:number;
  stage:ThreatStage;
  severityWeight:number;
  stageWeight:number;
  sourceWeight:number;
  ageDays:number;
  decay:number;
  contribution:number;
  rationale:string;
}

export interface CategoryComponent {
  category:ThreatCategory;
  label:string;
  weight:number;
  rawPressure:number;
  score:number;
  storyCount:number;
  breadthContribution:number;
  topStories:StoryContribution[];
}

export interface ThreatIndexResult {
  version:number;
  asOf:string;
  windowDays:number;
  status:"live"|"insufficient";
  score:number|null;
  level:string;
  confidence:number;
  breadthScore:number;
  peakScore:number;
  peakCategory:ThreatCategory|null;
  components:CategoryComponent[];
  contributions:StoryContribution[];
  counts:{storiesInWindow:number;relevantStories:number;unclassifiedInWindow:number;excludedFuture:number};
  explanation:string;
}

const DAY_MS=86_400_000;
const round=(value:number,places=2)=>{const factor=10**places;return Math.round(value*factor)/factor;};

export function threatLevel(score:number|null):string{
  if(score===null)return "Insufficient data";
  return THREAT_INDEX_CONFIG.levels.find((level)=>score>=level.min)?.label??"Low";
}

export function saturate(rawPressure:number,saturation=THREAT_INDEX_CONFIG.saturation):number{
  if(rawPressure<=0)return 0;
  return round(100*(1-Math.exp(-rawPressure/saturation)),1);
}

function clampSeverity(value:number){
  if(!Number.isFinite(value))return 0;
  return Math.min(4,Math.max(0,Math.round(value)));
}

/** Stories packed for caching: scoring stories whole, every other story as its [published, available, classified] times. */
export interface IndexPack {scoring:ClassifiedStory[];others:[string,string,string][]}

/**
 * computeThreatIndex reads every field of a story that can score (relevant, with signals) but only the three
 * timestamps of the rest, which it counts and checks against asOf. Packing keeps exactly that, so the list fits in
 * Next's data cache; unpackForIndex(packForIndex(stories)) gives the same index as the stories themselves.
 */
export function packForIndex(stories:readonly ClassifiedStory[]):IndexPack{
  const scoring:ClassifiedStory[]=[],others:[string,string,string][]=[];
  for(const story of stories){
    if(story.relevant&&story.signals.length>0)scoring.push(story);
    else others.push([story.publishedAt,story.availableAt,story.classifiedAt]);
  }
  return {scoring,others};
}

export function unpackForIndex(pack:IndexPack):ClassifiedStory[]{
  return [...pack.scoring,...pack.others.map(([publishedAt,availableAt,classifiedAt]):ClassifiedStory=>({
    newsItemId:"",classificationId:"",title:"",url:"",sourceName:"",sourceKind:"press",publishedAt,availableAt,classifiedAt,
    model:"",promptVersion:0,relevant:false,stage:"speculative",signals:[],
  }))];
}

export function computeThreatIndex(stories:readonly ClassifiedStory[],options:{asOf:string;unclassifiedInWindow?:number}):ThreatIndexResult{
  const config=THREAT_INDEX_CONFIG;
  const asOfMs=new Date(options.asOf).getTime();
  if(!Number.isFinite(asOfMs))throw new Error("asOf must be a valid timestamp");
  const windowStart=asOfMs-config.windowDays*DAY_MS;
  let excludedFuture=0;

  // Point-in-time filter: nothing that was not yet fetched or classified at asOf may influence the score.
  const inWindow=stories.filter((story)=>{
    const published=new Date(story.publishedAt).getTime();
    const available=new Date(story.availableAt).getTime();
    const classified=new Date(story.classifiedAt).getTime();
    if(available>asOfMs||classified>asOfMs){excludedFuture+=1;return false;}
    return published>=windowStart&&published<=asOfMs;
  });
  const relevant=inWindow.filter((story)=>story.relevant&&story.signals.length>0);

  const contributions:StoryContribution[]=[];
  for(const story of relevant){
    const ageDays=Math.max(0,(asOfMs-new Date(story.publishedAt).getTime())/DAY_MS);
    const decay=0.5**(ageDays/config.halfLifeDays);
    const stageWeight=config.stageWeights[story.stage];
    const sourceWeight=config.sourceWeights[story.sourceKind];
    // One signal per category per story: if a model returns duplicates, the most severe wins.
    const strongest=new Map<ThreatCategory,ThreatSignal>();
    for(const signal of story.signals){
      const current=strongest.get(signal.category);
      if(!current||clampSeverity(signal.severity)>clampSeverity(current.severity))strongest.set(signal.category,signal);
    }
    for(const signal of strongest.values()){
      const severity=clampSeverity(signal.severity);
      const severityWeight=config.severityWeights[severity];
      if(severityWeight===0)continue;
      contributions.push({
        newsItemId:story.newsItemId,classificationId:story.classificationId,title:story.title,url:story.url,sourceName:story.sourceName,
        category:signal.category,severity,stage:story.stage,severityWeight,stageWeight,sourceWeight,
        ageDays:round(ageDays,3),decay:round(decay,4),
        contribution:round(severityWeight*stageWeight*sourceWeight*decay,4),
        rationale:signal.rationale,
      });
    }
  }
  contributions.sort((a,b)=>b.contribution-a.contribution||a.newsItemId.localeCompare(b.newsItemId)||a.category.localeCompare(b.category));

  const components:CategoryComponent[]=THREAT_CATEGORIES.map((category)=>{
    const definition=CATEGORY_DEFINITIONS[category];
    const items=contributions.filter((item)=>item.category===category);
    const rawPressure=round(items.reduce((sum,item)=>sum+item.contribution,0),4);
    const score=saturate(rawPressure);
    return {category,label:definition.label,weight:definition.weight,rawPressure,score,storyCount:items.length,breadthContribution:round(config.breadthShare*definition.weight*score,2),topStories:items.slice(0,5)};
  });

  const unclassified=Math.max(0,options.unclassifiedInWindow??0);
  const confidence=inWindow.length+unclassified===0?0:round(inWindow.length/(inWindow.length+unclassified),3);
  const counts={storiesInWindow:inWindow.length,relevantStories:relevant.length,unclassifiedInWindow:unclassified,excludedFuture};

  if(inWindow.length===0){
    return {version:config.version,asOf:new Date(asOfMs).toISOString(),windowDays:config.windowDays,status:"insufficient",score:null,level:threatLevel(null),confidence,breadthScore:0,peakScore:0,peakCategory:null,components,contributions,counts,
      explanation:"No classified stories fall inside the scoring window, so TIDE does not publish a Threat Index for this time."};
  }

  const breadthScore=round(components.reduce((sum,item)=>sum+item.weight*item.score,0),2);
  const peak=components.reduce((best,item)=>item.score>best.score?item:best,components[0]);
  const peakScore=peak.score;
  const score=round(config.breadthShare*breadthScore+config.peakShare*peakScore,1);
  const level=threatLevel(score);
  const leader=peakScore>0?`${peak.label} is the strongest pressure at ${peakScore}.`:"No category registered measurable pressure.";
  return {version:config.version,asOf:new Date(asOfMs).toISOString(),windowDays:config.windowDays,status:"live",score,level,confidence,breadthScore,peakScore,peakCategory:peakScore>0?peak.category:null,components,contributions,counts,
    explanation:`${level} (${score}/100) from ${relevant.length} threat-relevant stories in the last ${config.windowDays} days. Score = ${config.breadthShare} × weighted breadth ${breadthScore} + ${config.peakShare} × peak ${peakScore}. ${leader}`};
}
