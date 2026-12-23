import type {Direction,Tone} from "@/lib/types/dashboard";
import type {FlowDatum,FlowSupportingIndicator,Timeframe} from "@/lib/types/domain";

export interface FlowSignalInput {
  indicator:string;
  change:number|null;
  formattedChange:string;
  scale:number;
  positiveDirection:1|-1;
  source:string;
  observedAt:string;
  explanation:string;
}

export interface FlowDefinition {id:string;label:string;minimumCoverage:number;}
export interface CalculatedFlow {flow:FlowDatum;signal:number;}

const clamp=(value:number)=>Math.max(-1,Math.min(1,value));
const direction=(value:number,threshold=.15):Direction=>Math.abs(value)<threshold?"flat":value>0?"up":"down";
const tone=(value:Direction):Tone=>value==="up"?"positive":value==="down"?"negative":"neutral";

export function calculateDirectionalFlow(definition:FlowDefinition,inputs:readonly FlowSignalInput[],timeframe:Timeframe):CalculatedFlow {
  const available=inputs.filter((input):input is FlowSignalInput&{change:number}=>typeof input.change==="number"&&Number.isFinite(input.change)&&input.scale>0);
  const coverage=inputs.length?available.length/inputs.length:0;
  const asOf=available.map((input)=>input.observedAt).sort().at(-1);
  if(!inputs.length||coverage<definition.minimumCoverage){return{signal:0,flow:{id:definition.id,label:definition.label,direction:"flat",strength:1,momentum:"Unavailable",confidence:Math.round(coverage*100),tone:"neutral",isLive:false,timeframe,asOf,supportingIndicators:available.map(toSupporting)}};}
  const normalized=available.map((input)=>clamp((input.change/input.scale)*input.positiveDirection));
  const signal=normalized.reduce((sum,value)=>sum+value,0)/normalized.length;
  const flowDirection=direction(signal);
  const agreement=flowDirection==="flat"?normalized.filter((value)=>Math.abs(value)<.15).length/normalized.length:normalized.filter((value)=>direction(value)===flowDirection).length/normalized.length;
  const breadth=Math.min(1,available.length/2);
  const confidence=Math.round(coverage*(.5+.5*agreement)*(.5+.5*breadth)*100);
  const strength:1|2=Math.abs(signal)>=.6&&agreement>=.67?2:1;
  const momentum=flowDirection==="up"?(strength===2?"Strong inflow":"Inflow"):flowDirection==="down"?(strength===2?"Strong outflow":"Outflow"):"Balanced";
  return{signal,flow:{id:definition.id,label:definition.label,direction:flowDirection,strength,momentum,confidence,tone:tone(flowDirection),isLive:true,timeframe,asOf,supportingIndicators:available.map(toSupporting)}};
}

function toSupporting(input:FlowSignalInput):FlowSupportingIndicator {
  const impact=input.change===null?0:(input.change/input.scale)*input.positiveDirection;
  return{indicator:input.indicator,change:input.change,formattedChange:input.formattedChange,direction:direction(impact),source:input.source,observedAt:input.observedAt,explanation:input.explanation};
}

export function markFlowLeader(calculated:readonly CalculatedFlow[]):FlowDatum[]{
  const leader=calculated.filter((item)=>item.flow.isLive&&item.flow.direction==="up").sort((a,b)=>b.signal-a.signal)[0]?.flow.id;
  return calculated.map(({flow})=>({...flow,leader:flow.id===leader}));
}
