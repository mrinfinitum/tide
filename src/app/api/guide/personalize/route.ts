import {NextResponse} from "next/server";
import {loadTodayDashboard} from "@/lib/data/dashboard/live-overlays";
import {buildPersonalGuide} from "@/lib/guidance/personal";
import {personalPreferencesSchema} from "@/lib/guidance/preferences";
import type {GuideMarketContext} from "@/lib/guidance/types";

export const dynamic="force-dynamic";

export async function POST(request:Request){
  const parsed=personalPreferencesSchema.safeParse(await request.json().catch(()=>null));
  if(!parsed.success)return NextResponse.json({error:"Please answer every setup question."},{status:400,headers:{"Cache-Control":"no-store"}});
  try{
    const {dashboard,btcOpportunity}=await loadTodayDashboard();
    const context:GuideMarketContext={
      economic:{label:"Economic Tide score",score:dashboard.regime.score??null,state:dashboard.regime.label,source:dashboard.regime.isLive?`TIDE explainable score v${dashboard.regime.version??"current"}`:`TIDE ${dashboard.dataStatus??"typed dataset"}`,observedAt:dashboard.asOf},
      bitcoin:{label:"Bitcoin opportunity score",score:btcOpportunity?.score??null,state:btcOpportunity?.state??"Unavailable",source:btcOpportunity?`TIDE explainable score v${btcOpportunity.version}`:"Verified score unavailable",observedAt:btcOpportunity?.timestamp??dashboard.asOf},
    };
    return NextResponse.json({guide:buildPersonalGuide(parsed.data,context)},{headers:{"Cache-Control":"private, no-store, max-age=0"}});
  }catch{
    return NextResponse.json({error:"Personal guidance is temporarily unavailable. The market-only guide remains available below."},{status:503,headers:{"Cache-Control":"no-store"}});
  }
}
