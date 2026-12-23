import "server-only";
import {queryRows} from "@/lib/db/server";
import type {Json} from "@/lib/database.types";

export async function upsertSignalDefinition(input:{key:string;name:string;scoreType:string;version:number;calculationConfig:Json}):Promise<string>{
  const rows=await queryRows<{id:string}>(`insert into public.signal_definitions
    (key,name,score_type,version,calculation_config,enabled)
    values ($1,$2,$3,$4,$5::jsonb,true)
    on conflict (key) do update set name=excluded.name,score_type=excluded.score_type,version=excluded.version,calculation_config=excluded.calculation_config,enabled=true,updated_at=now()
    returning id`,[input.key,input.name,input.scoreType,input.version,JSON.stringify(input.calculationConfig)]);
  if(!rows[0])throw new Error(`Unable to persist ${input.key} definition`);
  return rows[0].id;
}

export async function upsertCompositeScore(input:{scoreType:string;scoreDate:string;availableAt:string;score:number;state:string;confidence:number;definitionVersion:number;explanation:string}):Promise<void>{
  await queryRows(`insert into public.composite_scores
    (score_type,score_date,available_at,score,state,confidence,definition_version,explanation)
    values ($1,$2::date,$3,$4,$5,$6,$7,$8)
    on conflict (score_type,score_date,definition_version) do update set available_at=excluded.available_at,score=excluded.score,state=excluded.state,confidence=excluded.confidence,explanation=excluded.explanation`,[input.scoreType,input.scoreDate,input.availableAt,input.score,input.state,input.confidence,input.definitionVersion,input.explanation]);
}

export async function hasSignalContributions(signalDefinitionId:string,calculatedAt:string,definitionVersion:number):Promise<boolean>{
  const rows=await queryRows<{exists:boolean}>(`select exists(
    select 1 from public.signal_contributions
    where signal_definition_id=$1 and calculated_at=$2 and inputs @> $3::jsonb
  ) as exists`,[signalDefinitionId,calculatedAt,JSON.stringify({definition_version:definitionVersion})]);
  return rows[0]?.exists??false;
}

export async function insertSignalContributions(rows:{signalDefinitionId:string;calculatedAt:string;rawValue:number|null;normalizedValue:number;weight:number;direction:number;contribution:number;explanation:string;inputs:Json}[]):Promise<void>{
  if(!rows.length)return;
  const values:unknown[]=[];
  const tuples=rows.map((row)=>{const start=values.length;values.push(row.signalDefinitionId,row.calculatedAt,row.rawValue,row.normalizedValue,row.weight,row.direction,row.contribution,row.explanation,JSON.stringify(row.inputs));return `($${start+1},null,$${start+2},$${start+3},$${start+4},$${start+5},$${start+6},$${start+7},$${start+8},$${start+9}::jsonb)`;});
  await queryRows(`insert into public.signal_contributions
    (signal_definition_id,indicator_id,calculated_at,raw_value,normalized_value,weight,direction,contribution,explanation,inputs)
    values ${tuples.join(",")}`,values);
}

export async function upsertRegime(input:{regimeDate:string;availableAt:string;regime:string;confidence:number;inputs:Json;definitionVersion:number;explanation:string}):Promise<void>{
  await queryRows(`insert into public.regime_history
    (regime_date,available_at,regime,confidence,inputs,definition_version,explanation)
    values ($1::date,$2,$3,$4,$5::jsonb,$6,$7)
    on conflict (regime_date,definition_version) do update set available_at=excluded.available_at,regime=excluded.regime,confidence=excluded.confidence,inputs=excluded.inputs,explanation=excluded.explanation`,[input.regimeDate,input.availableAt,input.regime,input.confidence,JSON.stringify(input.inputs),input.definitionVersion,input.explanation]);
}
