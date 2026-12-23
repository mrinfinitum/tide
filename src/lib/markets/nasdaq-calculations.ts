import {percentageChange} from "../scoring/calculations";

const parseNumber=(value:string|number|undefined|null)=>{if(typeof value==="number")return Number.isFinite(value)?value:null;if(!value)return null;const parsed=Number(value.replace(/[$,% ,]/g,""));return Number.isFinite(parsed)?parsed:null;};
const dateValue=(value:string)=>{const [month,day,year]=value.split("/").map(Number);return Date.UTC(year,month-1,day);};

export function calculateNasdaqReturns(current:number|null,rows:readonly {date:string;close:string}[],asOf:Date){
  if(current===null)return{oneMonth:null,threeMonth:null};
  const prior=(days:number)=>{const target=asOf.getTime()-days*86_400_000;const row=rows.find((item)=>dateValue(item.date)<=target);return parseNumber(row?.close);};
  return{oneMonth:percentageChange(current,prior(30)),threeMonth:percentageChange(current,prior(90))};
}

export function interpretNasdaqMomentum(role:string,change:number|null){
  if(change===null)return{trend:"Unavailable",direction:"flat" as const,tone:"neutral" as const,insight:`${role} market momentum cannot be evaluated without a verified history.`};
  if(change>10)return{trend:"Strong",direction:"up" as const,tone:"positive" as const,insight:`Three-month price momentum is strong. Watch whether operating results and infrastructure demand validate the move in ${role.toLowerCase()}.`};
  if(change>2)return{trend:"Improving",direction:"up" as const,tone:"positive" as const,insight:`Three-month momentum is improving alongside its role in ${role.toLowerCase()}.`};
  if(change< -10)return{trend:"Weak",direction:"down" as const,tone:"negative" as const,insight:`Three-month price momentum is weak. The market is demanding clearer evidence from ${role.toLowerCase()}.`};
  if(change< -2)return{trend:"Cooling",direction:"down" as const,tone:"negative" as const,insight:`Three-month momentum is cooling despite the company's exposure to ${role.toLowerCase()}.`};
  return{trend:"Stable",direction:"flat" as const,tone:"neutral" as const,insight:`Price momentum is broadly stable; fundamentals in ${role.toLowerCase()} matter more than the short-term tape.`};
}
