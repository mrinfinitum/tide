// Threat taxonomy shared by the classifier schema, the index engine, and the UI.
// Changing any weight or label that affects scoring requires bumping THREAT_INDEX_VERSION.

export const THREAT_CATEGORIES=[
  "labor_displacement",
  "surveillance_tracking",
  "cyber_systems",
  "misinformation",
  "safety_control",
  "creative_ip",
  "power_concentration",
  "physical_harm",
] as const;
export type ThreatCategory=(typeof THREAT_CATEGORIES)[number];

export const THREAT_STAGES=["speculative","warning","reported_incident","confirmed_harm","policy_response"] as const;
export type ThreatStage=(typeof THREAT_STAGES)[number];

export const HARM_TARGETS=["humans","systems","both","none"] as const;
export type HarmTarget=(typeof HARM_TARGETS)[number];

export const NEWS_DOMAINS=["ai_industry","big_tech","arts_creative","tech","government_policy","finance_economy","security","health","other"] as const;
export type NewsDomain=(typeof NEWS_DOMAINS)[number];

export const ECONOMIC_RELEVANCE=["none","low","medium","high"] as const;
export type EconomicRelevance=(typeof ECONOMIC_RELEVANCE)[number];

export const SOURCE_KINDS=["press","breaking","official","incident","company"] as const;
export type SourceKind=(typeof SOURCE_KINDS)[number];

export interface CategoryDefinition {
  key:ThreatCategory;
  label:string;
  short:string;
  description:string;
  weight:number;
}

export const CATEGORY_DEFINITIONS:Record<ThreatCategory,CategoryDefinition>={
  labor_displacement:{key:"labor_displacement",label:"Jobs & economic disruption",short:"Jobs",description:"AI-driven layoffs, wage pressure, hiring freezes, and automation of work.",weight:.16},
  surveillance_tracking:{key:"surveillance_tracking",label:"Surveillance & tracking",short:"Surveillance",description:"Facial recognition, location and behavioral tracking, data harvesting, and loss of privacy.",weight:.14},
  cyber_systems:{key:"cyber_systems",label:"Cyber & critical systems",short:"Cyber",description:"AI-assisted attacks, autonomous intrusion, and failures in infrastructure, finance, or software supply chains.",weight:.16},
  misinformation:{key:"misinformation",label:"Deepfakes & misinformation",short:"Misinfo",description:"Synthetic media, impersonation, fraud, election interference, and erosion of shared facts.",weight:.12},
  safety_control:{key:"safety_control",label:"Model safety & control",short:"Safety",description:"Dangerous capabilities, agents acting outside intent, alignment failures, and weakened safeguards.",weight:.14},
  creative_ip:{key:"creative_ip",label:"Arts & creative work",short:"Arts",description:"Artist and performer displacement, unlicensed training data, and copyright conflict.",weight:.08},
  power_concentration:{key:"power_concentration",label:"Concentration of power",short:"Power",description:"Market dominance, compute and capital concentration, and accountability gaps at large companies.",weight:.08},
  physical_harm:{key:"physical_harm",label:"Physical & health harm",short:"Physical",description:"Autonomous weapons, vehicle and robotics incidents, medical errors, and mental-health harm.",weight:.12},
};

export const SEVERITY_LABELS=["None","Low","Moderate","High","Critical"] as const;

export const STAGE_LABELS:Record<ThreatStage,string>={
  speculative:"Speculative",
  warning:"Credible warning",
  reported_incident:"Reported incident",
  confirmed_harm:"Confirmed harm",
  policy_response:"Policy response",
};

export const DOMAIN_LABELS:Record<NewsDomain,string>={
  ai_industry:"AI industry",
  big_tech:"Big tech",
  arts_creative:"Arts & creative",
  tech:"Tech",
  government_policy:"Government & policy",
  finance_economy:"Finance & economy",
  security:"Security",
  health:"Health",
  other:"Other",
};

export const SOURCE_KIND_LABELS:Record<SourceKind,string>={
  press:"Press",
  breaking:"Breaking aggregator",
  official:"Official",
  incident:"Incident database",
  company:"Company",
};

export function isThreatCategory(value:unknown):value is ThreatCategory{
  return typeof value==="string"&&(THREAT_CATEGORIES as readonly string[]).includes(value);
}
