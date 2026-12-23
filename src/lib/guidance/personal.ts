import type {Tone} from "../types/dashboard";
import type {GuideMarketContext,MarketEvidence,PersonalConclusion,PersonalEvidence,PersonalGuide} from "./types";
import type {PersonalPreferences} from "./preferences";

const answerLabels={
  timeHorizon:{"under-3-years":"Under 3 years","3-to-7-years":"3–7 years","8-plus-years":"8+ years"},
  goal:{"protect-capital":"Protect capital","balanced-growth":"Balanced growth","long-term-growth":"Long-term growth"},
  lossTolerance:{low:"Low — a 10% decline would change my plan",medium:"Medium — I could stay with the plan through a meaningful decline",high:"High — I accept large declines for long-term potential"},
  emergencySavings:{funded:"Fully funded",building:"Still building", "not-started":"Not in place"},
  highInterestDebt:{none:"None",yes:"Yes", "not-sure":"Not sure"},
  contributionStyle:{recurring:"Recurring contributions", "lump-sum":"Lump sum",both:"Both"},
  liquidityNeed:{"within-2-years":"Within 2 years","2-to-5-years":"2–5 years","5-plus-years":"More than 5 years"},
} as const;

const personal=(label:string,value:string):PersonalEvidence=>({label,value});
const market=(score:GuideMarketContext["economic"]):MarketEvidence=>({label:score.label,value:score.score===null?score.state:`${score.score}/100 · ${score.state}`,source:score.source,observedAt:score.observedAt});

function conclusion(label:string,state:string,tone:Tone,explanation:string,personalEvidence:PersonalEvidence[],marketEvidence:MarketEvidence[]):PersonalConclusion{
  return{label,state,tone,explanation,personalEvidence,marketEvidence};
}

export function buildPersonalGuide(preferences:PersonalPreferences,marketContext:GuideMarketContext):PersonalGuide{
  const emergencyMissing=preferences.emergencySavings==="not-started";
  const emergencyBuilding=preferences.emergencySavings==="building";
  const debtPriority=preferences.highInterestDebt==="yes";
  const debtUnclear=preferences.highInterestDebt==="not-sure";
  const foundationBlocked=emergencyMissing||debtPriority;
  const foundationCaution=emergencyBuilding||debtUnclear;
  const shortHorizon=preferences.timeHorizon==="under-3-years";
  const nearLiquidity=preferences.liquidityNeed==="within-2-years";
  const mediumLiquidity=preferences.liquidityNeed==="2-to-5-years";
  const lowTolerance=preferences.lossTolerance==="low";
  const growthMismatch=preferences.goal==="long-term-growth"&&(lowTolerance||shortHorizon||nearLiquidity);
  const economicScore=marketContext.economic.score;
  const bitcoinScore=marketContext.bitcoin.score;
  const economicEvidence=[market(marketContext.economic)];

  let foundationState="FOUNDATIONS IN PLACE",foundationTone:Tone="positive",foundationExplanation="Your emergency reserve and high-interest-debt answers do not create a personal override. Market evidence may inform pacing, but it still cannot guarantee an outcome.";
  if(debtPriority){foundationState="HIGH-INTEREST DEBT FIRST";foundationTone="negative";foundationExplanation="A favorable market score cannot make high-interest debt less costly or less certain. Strengthening this foundation takes priority over adding volatile exposure.";}
  else if(emergencyMissing){foundationState="BUILD A CASH BUFFER FIRST";foundationTone="negative";foundationExplanation="Money for an emergency should not depend on selling an investment at a favorable time. Market conditions do not override this reserve need.";}
  else if(foundationCaution){foundationState="STRENGTHEN THE FOUNDATION";foundationTone="neutral";foundationExplanation=debtUnclear?"Confirm whether any debt carries a high rate before treating cash as investable. The market score cannot resolve that personal constraint.":"Continue building emergency reserves before treating additional cash as available for market risk.";}

  let planState="BALANCE GROWTH AND STABILITY",planTone:Tone="neutral",planExplanation="Your stated goal and capacity for loss point to a balanced research approach. Keep the money needed sooner in more stable holdings.";
  if(growthMismatch){planState="RECONCILE GOAL AND RISK";planTone="negative";planExplanation="The growth goal conflicts with at least one of your time, liquidity, or loss-tolerance answers. Resolve that trade-off before using the market backdrop to add risk.";}
  else if(shortHorizon||nearLiquidity){planState="STABILITY OVER RETURN";planTone="neutral";planExplanation="A short horizon or near-term cash need makes loss avoidance more important than capturing a favorable market environment.";}
  else if(preferences.goal==="protect-capital"){planState="CAPITAL STABILITY";planTone="neutral";planExplanation="Your goal places stability ahead of maximum growth. Market scores may guide research, but should not redefine the objective.";}
  else if(preferences.goal==="long-term-growth"&&preferences.timeHorizon==="8-plus-years"&&!lowTolerance){planState="LONG-HORIZON GROWTH";planTone="positive";planExplanation="Your long horizon and stated loss tolerance are compatible with researching diversified growth exposure, subject to the foundation checks above.";}

  let recurringState="STAY SYSTEMATIC",recurringTone:Tone="positive",recurringExplanation="For money that is genuinely long term, a repeatable contribution plan depends less on finding one perfect market entry.";
  if(preferences.contributionStyle==="lump-sum"){recurringState="NOT YOUR CURRENT METHOD";recurringTone="neutral";recurringExplanation="You selected lump-sum deployment rather than recurring contributions, so this is not the active part of your guide.";}
  else if(foundationBlocked){recurringState="FOUNDATION BEFORE NEW RISK";recurringTone="negative";recurringExplanation="Your emergency-savings or debt answer takes priority over the current economic score for new risk contributions.";}
  else if(foundationCaution||shortHorizon||nearLiquidity){recurringState="SEPARATE NEAR-TERM CASH";recurringTone="neutral";recurringExplanation="Keep reserve and near-term needs distinct from any recurring long-term plan. Only the genuinely long-term portion should use market context.";}
  else if(economicScore!==null&&economicScore<35){recurringState="CONTINUE WITH A RISK CHECK";recurringTone="neutral";recurringExplanation="The economic backdrop is weak enough to justify reviewing diversification and loss capacity, without turning one score into a market-timing command.";}

  let lumpState="STAGE SELECTIVELY",lumpTone:Tone="neutral",lumpExplanation="With mixed evidence, smaller planned stages reduce dependence on a single entry date. This is pacing context, not a trade instruction.";
  if(preferences.contributionStyle==="recurring"){lumpState="NOT YOUR CURRENT METHOD";lumpTone="neutral";lumpExplanation="You selected recurring contributions rather than a lump sum, so no lump-sum posture is needed now.";}
  else if(foundationBlocked){lumpState="KEEP CASH UNCOMMITTED";lumpTone="negative";lumpExplanation="Your personal foundation takes priority. A favorable economic score cannot turn reserve or debt-paydown money into long-term risk capital.";}
  else if(foundationCaution||shortHorizon||nearLiquidity){lumpState="PRESERVE FLEXIBILITY";lumpTone="neutral";lumpExplanation="Your reserve, time, or liquidity answer argues for flexibility before considering staged long-term deployment.";}
  else if(lowTolerance||mediumLiquidity){lumpState="STAGE CAUTIOUSLY";lumpTone="neutral";lumpExplanation="Your loss tolerance or possible medium-term cash need makes gradual pacing more compatible than relying on one entry point.";}
  else if(economicScore!==null&&economicScore>=65){lumpState="STAGE GRADUALLY";lumpTone="positive";lumpExplanation="The economic score is supportive and your personal guardrails do not block long-term investing. Staging still avoids pretending the score can identify a perfect day.";}
  else if(economicScore!==null&&economicScore<45){lumpState="KEEP FLEXIBILITY";lumpTone="negative";lumpExplanation="The economic score is weak. If this money is truly long term, define staged checkpoints rather than treating the score as a permanent conclusion.";}

  let speculativeState="KEEP OPTIONAL",speculativeTone:Tone="neutral",speculativeExplanation="Speculative assets are not required for a sound plan. Their role should remain small enough that a severe loss would not damage the goal.";
  if(foundationBlocked||foundationCaution||shortHorizon||nearLiquidity||lowTolerance){speculativeState="NOT A FIT RIGHT NOW";speculativeTone="negative";speculativeExplanation="At least one personal guardrail conflicts with large drawdown risk. A favorable Bitcoin score cannot override that constraint.";}
  else if(bitcoinScore===null){speculativeState="NO VERIFIED SIGNAL";speculativeTone="neutral";speculativeExplanation="TIDE does not have a verified Bitcoin opportunity score for this calculation. Personal suitability alone is not a reason to add speculative exposure.";}
  else if(bitcoinScore>=75&&preferences.lossTolerance==="high"&&preferences.timeHorizon==="8-plus-years"){speculativeState="OPTIONAL · STRICTLY LIMITED";speculativeTone="positive";speculativeExplanation="Both the personal answers and Bitcoin score permit further research, but neither removes the possibility of a large drawdown. Avoid leverage and treat it as optional.";}
  else if(bitcoinScore<45){speculativeState="CONDITIONS UNSUPPORTIVE";speculativeTone="negative";speculativeExplanation="The current Bitcoin score does not support adding speculative risk, even though your personal answers may permit researching it.";}

  const summary=foundationBlocked?"Personal financial foundations are the binding constraint. Current market conditions do not override emergency savings or high-interest debt.":foundationCaution?"Strengthen or verify the financial foundation before giving market conditions much weight.":growthMismatch?"Your goal and risk capacity point in different directions. Resolve that personal trade-off before using macro signals.":shortHorizon||nearLiquidity?"Near-term needs are the binding constraint. Keep required cash separate from long-term market decisions.":"Your answers allow market conditions to inform pacing, while diversification and loss capacity remain the primary guardrails.";
  const state=foundationBlocked?"FOUNDATION FIRST":foundationCaution?"PROTECT FLEXIBILITY":growthMismatch?"ALIGN THE PLAN":shortHorizon||nearLiquidity?"NEAR-TERM STABILITY":"READY FOR MARKET CONTEXT";
  const tone:Tone=foundationBlocked||growthMismatch?"negative":foundationCaution||shortHorizon||nearLiquidity?"neutral":"positive";

  return{state,tone,summary,conclusions:[
    conclusion("Financial foundation",foundationState,foundationTone,foundationExplanation,[personal("Emergency savings",answerLabels.emergencySavings[preferences.emergencySavings]),personal("High-interest debt",answerLabels.highInterestDebt[preferences.highInterestDebt])],economicEvidence),
    conclusion("Goal and risk fit",planState,planTone,planExplanation,[personal("Goal",answerLabels.goal[preferences.goal]),personal("Time horizon",answerLabels.timeHorizon[preferences.timeHorizon]),personal("Loss tolerance",answerLabels.lossTolerance[preferences.lossTolerance]),personal("Need for liquidity",answerLabels.liquidityNeed[preferences.liquidityNeed])],economicEvidence),
    conclusion("Recurring contributions",recurringState,recurringTone,recurringExplanation,[personal("Funding method",answerLabels.contributionStyle[preferences.contributionStyle]),personal("Emergency savings",answerLabels.emergencySavings[preferences.emergencySavings]),personal("Time horizon",answerLabels.timeHorizon[preferences.timeHorizon])],economicEvidence),
    conclusion("Lump-sum deployment",lumpState,lumpTone,lumpExplanation,[personal("Funding method",answerLabels.contributionStyle[preferences.contributionStyle]),personal("Need for liquidity",answerLabels.liquidityNeed[preferences.liquidityNeed]),personal("Loss tolerance",answerLabels.lossTolerance[preferences.lossTolerance])],economicEvidence),
    conclusion("Speculative risk",speculativeState,speculativeTone,speculativeExplanation,[personal("Loss tolerance",answerLabels.lossTolerance[preferences.lossTolerance]),personal("Time horizon",answerLabels.timeHorizon[preferences.timeHorizon]),personal("Emergency savings",answerLabels.emergencySavings[preferences.emergencySavings])],[market(marketContext.bitcoin)]),
  ]};
}
