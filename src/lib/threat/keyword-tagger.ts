// Free, deterministic threat tagger. It runs in-process with no external calls, so tagging
// costs nothing. It is less accurate than a language model: it matches phrases, it cannot
// judge context, and it never assigns Critical (4) severity. Every signal lists the exact
// phrases that triggered it, so a tag can always be checked against the story text.
//
// Bump KEYWORD_TAGGER_VERSION whenever a rule, threshold, or severity step changes. Versions
// at 1000 and above belong to this tagger, keeping them apart from Claude prompt versions in
// news_classifications.prompt_version.

import {mentionsAi} from "./relevance";
import {CATEGORY_DEFINITIONS,THREAT_CATEGORIES,type EconomicRelevance,type HarmTarget,type NewsDomain,type SourceKind,type ThreatCategory,type ThreatStage} from "./taxonomy";

export const KEYWORD_TAGGER_VERSION=1001;
export const KEYWORD_TAGGER_MODEL="keyword-rules-v1";
export const KEYWORD_MAX_SEVERITY=3;

interface Rule {label:string;pattern:RegExp}

const CATEGORY_RULES:Record<ThreatCategory,Rule[]>={
  labor_displacement:[
    {label:"layoffs",pattern:/\blay(s|ing)? off\b|\blaid off\b|\blayoffs?\b/i},
    {label:"job cuts",pattern:/\bjob (cuts?|losses?)\b|\bcut(s|ting)? [\d,]+ (jobs|workers|staff|employees|roles)\b|\bworkforce reduction\b/i},
    {label:"replacing workers",pattern:/\breplac\w* (human |the )?(workers|jobs|staff|employees|humans|people)\b|\b(jobs?|workers|roles) (replaced|eliminated|displaced)\b|\bjob displacement\b/i},
    {label:"hiring freeze",pattern:/\bhiring (freeze|pause|slowdown)\b/i},
    {label:"unemployment",pattern:/\bunemploy(ment|ed)\b|\bjobless\b/i},
    {label:"automation of work",pattern:/\bautomat\w* (away )?(jobs|work|roles|tasks)\b/i},
    {label:"entry-level and white-collar jobs",pattern:/\b(entry-level|white-collar) (jobs|workers|roles|hiring)\b/i},
  ],
  surveillance_tracking:[
    {label:"surveillance",pattern:/\bsurveil(lance|ling)?\b/i},
    {label:"facial recognition",pattern:/\bfac(ial|e) recognition\b/i},
    {label:"tracking people",pattern:/\btrack(s|ed|ing)? (users|people|customers|employees|workers|location|you)\b|\blocation (data|tracking)\b/i},
    {label:"biometrics",pattern:/\bbiometric\w*\b/i},
    {label:"spyware",pattern:/\bspyware\b|\bstalkerware\b/i},
    {label:"data harvesting",pattern:/\bdata (brokers?|harvesting|scraping)\b|\bscrap(ed|ing) (personal|user) data\b/i},
    {label:"privacy violation",pattern:/\bprivacy (violations?|breach(es)?|invasion|concerns?|risks?)\b/i},
  ],
  cyber_systems:[
    {label:"cyberattack",pattern:/\bcyber ?attacks?\b|\bcyber ?(crime|criminals?)\b/i},
    {label:"ransomware or malware",pattern:/\bransomware\b|\bmalware\b/i},
    {label:"vulnerability",pattern:/\bvulnerabilit(y|ies)\b|\bzero-day\b|\bCVE-\d{4}-\d+\b|\bexploit(ed|s)?\b/i},
    {label:"hack or breach",pattern:/\bhack(ed|ers?|ing)?\b|\bbreach(ed|es)?\b/i},
    {label:"phishing",pattern:/\bphishing\b/i},
    {label:"prompt injection or jailbreak",pattern:/\bprompt injection\b|\bjailbreak\w*\b/i},
    {label:"outage or infrastructure failure",pattern:/\boutages?\b|\bsystem failures?\b|\bcritical infrastructure\b/i},
  ],
  misinformation:[
    {label:"deepfake",pattern:/\bdeep ?fakes?\b/i},
    {label:"misinformation",pattern:/\b(mis|dis)information\b|\bfake news\b|\bpropaganda\b/i},
    {label:"impersonation",pattern:/\bimpersonat\w*\b|\bvoice clon\w*\b/i},
    {label:"scam or fraud",pattern:/\bscam(s|mers?)?\b|\bfraud\w*\b/i},
    {label:"election interference",pattern:/\belection (interference|integrity|meddling)\b|\binfluence (operations?|campaigns?)\b/i},
    {label:"synthetic media",pattern:/\b(AI-generated|synthetic) (images?|videos?|audio|media|porn|nudes?)\b|\bnonconsensual\b/i},
  ],
  safety_control:[
    {label:"AI safety",pattern:/\bAI safety\b|\bsafety (risks?|concerns?|testing|evaluations?|researchers?)\b/i},
    {label:"loss of control",pattern:/\bloss of control\b|\bwent rogue\b|\brogue (AI|agents?|models?)\b|\bout of control\b/i},
    {label:"dangerous capabilities",pattern:/\bdangerous capabilit\w*\b|\bbio ?weapons?\b|\bchemical weapons?\b/i},
    {label:"misalignment or deception",pattern:/\bmisalign\w*\b|\bdecepti(ve|on)\b|\bsabotag\w*\b|\bscheming\b/i},
    {label:"safeguards",pattern:/\bsafeguards?\b|\bguardrails?\b|\bred[- ]team\w*\b/i},
    {label:"existential risk",pattern:/\bexistential (risk|threat)s?\b|\bextinction\b|\bsuperintelligen\w*\b/i},
  ],
  creative_ip:[
    {label:"copyright",pattern:/\bcopyright\w*\b|\binfring\w*\b/i},
    {label:"artists and performers",pattern:/\b(artists?|illustrators?|musicians?|actors?|authors?|novelists?|songwriters?|animators?|photographers?)\b/i},
    {label:"training data",pattern:/\btraining data\b|\bscraped (books|art|artwork|images|music|songs)\b/i},
    {label:"licensing",pattern:/\blicensing (deals?|agreements?|disputes?)\b|\bunlicensed\b/i},
    {label:"creative unions",pattern:/\bSAG-AFTRA\b|\bWriters Guild\b|\bWGA\b|\bAuthors Guild\b/},
  ],
  power_concentration:[
    {label:"antitrust",pattern:/\bantitrust\b|\bmonopol\w*\b|\banti-?competitive\b/i},
    {label:"market power",pattern:/\bmarket (dominance|power)\b/i},
    {label:"consolidation",pattern:/\bconsolidat\w*\b|\bacquisitions?\b|\bmergers?\b/i},
    {label:"compute concentration",pattern:/\bcompute (concentration|monopoly|access)\b/i},
    {label:"competition regulators",pattern:/\bFTC\b|\bDOJ\b|\bcompetition (regulators?|authority|watchdog)\b|\bEuropean Commission\b/},
  ],
  physical_harm:[
    {label:"deaths or injuries",pattern:/\bkill(ed|s|ing)?\b|\bdeaths?\b|\bdied\b|\binjur(ed|y|ies)\b|\bfatal\w*\b/i},
    {label:"autonomous vehicles",pattern:/\bself-driving\b|\brobotaxis?\b|\bautonomous (vehicles?|cars?|trucks?)\b/i},
    {label:"weapons",pattern:/\bautonomous weapons?\b|\bkiller robots?\b|\bdrone strikes?\b|\bmilitary AI\b|\bweapons? systems?\b/i},
    {label:"mental health",pattern:/\bsuicid\w*\b|\bself-harm\b|\bmental health\b|\bpsychosis\b/i},
    {label:"medical harm",pattern:/\bmisdiagnos\w*\b|\bmedical (errors?|harm)\b|\bpatient (harm|safety)\b/i},
  ],
};

// Checked in order: the first stage whose pattern matches wins.
const STAGE_RULES:{stage:ThreatStage;pattern:RegExp}[]=[
  {stage:"confirmed_harm",pattern:/\b(killed|died|deaths?|arrested|charged|convicted|pleaded guilty|confirmed|admit(s|ted)|victims?)\b/i},
  {stage:"policy_response",pattern:/\b(lawsuits?|sue|sued|sues|suing|class action|regulat(ion|ions|ors?|es|ory)|ban(s|ned)?|bills?|legislat\w*|laws?|fine[sd]?|penalt\w*|enforcement|executive order|ruling|ruled|court|judge|settle(d|ment)|investigat(ion|es|ing)|probe)\b/i},
  {stage:"reported_incident",pattern:/\b(breach(ed|es)?|attack(ed|s)?|hacked|leak(ed|s)?|outages?|exposed|laid off|layoffs?|cuts?|scam(med)?|stole|stolen|incidents?|accused)\b/i},
  {stage:"warning",pattern:/\b(warn(s|ed|ing)?|risks?|threat(s|en|ens)?|danger(s|ous)?|fears?|concerns?|experts?|researchers?|study|report finds|survey)\b/i},
];

const SCALE_PATTERN=/\b(millions?|billions? of (people|users)|thousands of|nationwide|widespread|critical infrastructure|hospitals?|power grid|elections?)\b|\b\d{1,3}(,\d{3})+ (jobs|workers|people|users|employees)\b/i;

const ENTITY_PATTERNS:{name:string;pattern:RegExp;bigTech?:boolean}[]=[
  {name:"OpenAI",pattern:/\bOpenAI\b|\bChatGPT\b/},
  {name:"Anthropic",pattern:/\bAnthropic\b/},
  {name:"Google",pattern:/\bGoogle\b|\bAlphabet\b|\bGemini\b|\bDeepMind\b/,bigTech:true},
  {name:"Microsoft",pattern:/\bMicrosoft\b|\bCopilot\b/,bigTech:true},
  {name:"Meta",pattern:/\bMeta\b|\bFacebook\b|\bInstagram\b/,bigTech:true},
  {name:"Amazon",pattern:/\bAmazon\b|\bAWS\b/,bigTech:true},
  {name:"Apple",pattern:/\bApple\b/,bigTech:true},
  {name:"NVIDIA",pattern:/\bNVIDIA\b|\bNvidia\b/,bigTech:true},
  {name:"Tesla",pattern:/\bTesla\b/},
  {name:"xAI",pattern:/\bxAI\b|\bGrok\b/},
  {name:"IBM",pattern:/\bIBM\b/},
  {name:"Salesforce",pattern:/\bSalesforce\b/},
  {name:"Palantir",pattern:/\bPalantir\b/},
  {name:"Clearview AI",pattern:/\bClearview\b/},
  {name:"ByteDance",pattern:/\bByteDance\b|\bTikTok\b/},
  {name:"Waymo",pattern:/\bWaymo\b/},
  {name:"Midjourney",pattern:/\bMidjourney\b/},
  {name:"Stability AI",pattern:/\bStability AI\b/},
  {name:"FTC",pattern:/\bFTC\b|\bFederal Trade Commission\b/},
  {name:"CISA",pattern:/\bCISA\b/},
  {name:"European Union",pattern:/\bEuropean (Union|Commission)\b|\bEU\b/},
];

const HUMAN_CATEGORIES=new Set<ThreatCategory>(["labor_displacement","surveillance_tracking","misinformation","creative_ip","physical_harm"]);
const SYSTEM_CATEGORIES=new Set<ThreatCategory>(["cyber_systems","power_concentration"]);
const ECONOMIC_BY_CATEGORY:Partial<Record<ThreatCategory,EconomicRelevance>>={labor_displacement:"high",creative_ip:"medium",power_concentration:"medium",cyber_systems:"low"};
const ECONOMIC_ORDER:EconomicRelevance[]=["none","low","medium","high"];

export interface KeywordTagInput {
  title:string;
  summary:string|null;
  sourceKind:SourceKind;
}

export interface KeywordSignal {
  category:ThreatCategory;
  severity:number;
  rationale:string;
}

export interface KeywordTagResult {
  relevant:boolean;
  stage:ThreatStage;
  harmTarget:HarmTarget;
  domains:NewsDomain[];
  economicRelevance:EconomicRelevance;
  signals:KeywordSignal[];
  entities:string[];
}

function matchedLabels(rules:readonly Rule[],text:string):string[]{
  return rules.filter((rule)=>rule.pattern.test(text)).map((rule)=>rule.label);
}

export function detectStage(text:string):ThreatStage{
  return STAGE_RULES.find((rule)=>rule.pattern.test(text))?.stage??"speculative";
}

export function tagStory(input:KeywordTagInput):KeywordTagResult{
  const title=input.title;
  const full=`${input.title}\n${input.summary??""}`;
  const stage=detectStage(full);
  const entityMatches=ENTITY_PATTERNS.filter((entity)=>entity.pattern.test(full));
  const entities=entityMatches.slice(0,5).map((entity)=>entity.name);
  // The AI Incident Database only lists AI incidents, so its stories need no AI keyword.
  const aiRelated=input.sourceKind==="incident"||mentionsAi(input.title,input.summary);

  const signals:KeywordSignal[]=[];
  if(aiRelated){
    const incidentStage=stage==="reported_incident"||stage==="confirmed_harm";
    const atScale=SCALE_PATTERN.test(full);
    for(const category of THREAT_CATEGORIES){
      const rules=CATEGORY_RULES[category];
      const all=matchedLabels(rules,full);
      const inTitle=matchedLabels(rules,title);
      // A category needs a title hit, or two distinct phrases in title and summary combined.
      if(inTitle.length===0&&all.length<2)continue;
      const base=all.length>=2?2:1;
      const severity=Math.min(KEYWORD_MAX_SEVERITY,base+(incidentStage?1:0)+(atScale&&incidentStage?1:0));
      const where=inTitle.length>0?"headline":"summary";
      signals.push({category,severity,rationale:`Matched ${all.join(", ")} in the ${where}${incidentStage?`, ${stage.replace("_"," ")}`:""}${atScale&&incidentStage?", at scale":""}.`});
    }
  }
  signals.sort((a,b)=>b.severity-a.severity||CATEGORY_DEFINITIONS[b.category].weight-CATEGORY_DEFINITIONS[a.category].weight||a.category.localeCompare(b.category));
  const kept=signals.slice(0,3);
  const relevant=kept.length>0;

  const categories=new Set(kept.map((signal)=>signal.category));
  const touchesHumans=[...categories].some((category)=>HUMAN_CATEGORIES.has(category))||categories.has("safety_control");
  const touchesSystems=[...categories].some((category)=>SYSTEM_CATEGORIES.has(category))||categories.has("safety_control");
  const harmTarget:HarmTarget=!relevant?"none":touchesHumans&&touchesSystems?"both":touchesHumans?"humans":"systems";

  const economicRelevance=[...categories].reduce<EconomicRelevance>((best,category)=>{
    const value=ECONOMIC_BY_CATEGORY[category]??"none";
    return ECONOMIC_ORDER.indexOf(value)>ECONOMIC_ORDER.indexOf(best)?value:best;
  },"none");

  const domains:NewsDomain[]=[];
  const addDomain=(domain:NewsDomain)=>{if(!domains.includes(domain)&&domains.length<3)domains.push(domain);};
  if(categories.has("creative_ip"))addDomain("arts_creative");
  if(categories.has("cyber_systems")||input.sourceKind==="official")addDomain("security");
  if(stage==="policy_response")addDomain("government_policy");
  if(categories.has("labor_displacement")||categories.has("power_concentration"))addDomain("finance_economy");
  if(categories.has("physical_harm")&&/\b(mental health|suicid\w*|patients?|medical|hospitals?)\b/i.test(full))addDomain("health");
  if(entityMatches.some((entity)=>entity.bigTech))addDomain("big_tech");
  if(domains.length===0)addDomain(aiRelated?"ai_industry":"other");

  return {relevant,stage,harmTarget,domains,economicRelevance,signals:kept,entities};
}
