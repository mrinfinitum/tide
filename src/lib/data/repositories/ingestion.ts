import "server-only";
import {databaseDateString,queryRows} from "@/lib/db/server";
import type {Json} from "@/lib/database.types";
import type {NormalizedObservation} from "@/lib/data/types";
import {planObservationWrites} from "@/lib/data/observation-writes";

export interface ObservationWrite {
  indicatorId:string;
  observationDate:string;
  releaseDate:string|null;
  availableAt:string;
  value:number;
  revisionNumber:number;
  sourceTimestamp:string|null;
}

export interface ObservationVersion {
  observation_date:string;
  value:number;
  revision_number:number;
}

interface IngestionRunStart {
  provider:string;
  startedAt:string;
  requestedSeries:number;
  metadata:Json;
}

interface IngestionRunFinish {
  completedAt:string;
  status:string;
  successfulSeries:number;
  failedSeries:number;
  observationsWritten:number;
  errors:Json;
}

export async function createIngestionRun(input:IngestionRunStart):Promise<string>{
  const rows=await queryRows<{id:string}>(`insert into public.ingestion_runs
    (provider,started_at,completed_at,status,requested_series,successful_series,failed_series,observations_written,errors,metadata)
    values ($1,$2,null,'running',$3,0,0,0,'[]'::jsonb,$4::jsonb)
    returning id`,[input.provider,input.startedAt,input.requestedSeries,JSON.stringify(input.metadata)]);
  if(!rows[0])throw new Error("Unable to log ingestion run");
  return rows[0].id;
}

export async function finishIngestionRun(id:string,input:IngestionRunFinish):Promise<void>{
  await queryRows(`update public.ingestion_runs set completed_at=$2,status=$3,successful_series=$4,failed_series=$5,observations_written=$6,errors=$7::jsonb where id=$1`,[id,input.completedAt,input.status,input.successfulSeries,input.failedSeries,input.observationsWritten,JSON.stringify(input.errors)]);
}

export async function findIndicatorId(symbol:string):Promise<string|null>{
  const rows=await queryRows<{id:string}>("select id from public.indicators where symbol=$1 limit 1",[symbol]);
  return rows[0]?.id??null;
}

export async function getObservationVersions(indicatorId:string,firstDate:string,lastDate:string):Promise<ObservationVersion[]>{
  const rows=await queryRows<{observation_date:string|Date;value:number|string;revision_number:number}>(`select observation_date,value,revision_number
    from public.indicator_observations
    where indicator_id=$1 and observation_date >= $2::date and observation_date <= $3::date
    order by observation_date`,[indicatorId,firstDate,lastDate]);
  return rows.map((row)=>({observation_date:databaseDateString(row.observation_date),value:Number(row.value),revision_number:row.revision_number}));
}

export async function insertIndicatorObservations(rows:ObservationWrite[]):Promise<number>{
  let inserted=0;
  const batchSize=500;
  for(let offset=0;offset<rows.length;offset+=batchSize){
    const batch=rows.slice(offset,offset+batchSize);const values:unknown[]=[];
    const tuples=batch.map((row)=>{const start=values.length;values.push(row.indicatorId,row.observationDate,row.releaseDate,row.availableAt,row.value,row.revisionNumber,row.sourceTimestamp);return `($${start+1},$${start+2}::date,$${start+3}::date,$${start+4},$${start+5},$${start+6},$${start+7})`;});
    const result=await queryRows<{id:string}>(`insert into public.indicator_observations
      (indicator_id,observation_date,release_date,available_at,value,revision_number,source_timestamp)
      values ${tuples.join(",")}
      on conflict (indicator_id,observation_date,revision_number) do nothing
      returning id`,values);
    inserted+=result.length;
  }
  return inserted;
}

export async function findAssetAndSource(assetSymbol:string,sourceSlug:string):Promise<{assetId:string;sourceId:string}|null>{
  const rows=await queryRows<{asset_id:string;source_id:string}>(`select asset.id as asset_id,source.id as source_id
    from public.assets asset cross join public.data_sources source
    where asset.symbol=$1 and source.slug=$2 limit 1`,[assetSymbol,sourceSlug]);
  return rows[0]?{assetId:rows[0].asset_id,sourceId:rows[0].source_id}:null;
}

export async function insertAssetPrice(input:{assetId:string;priceDate:string;availableAt:string;close:number;volume:number|null;sourceId:string}):Promise<void>{
  await queryRows(`insert into public.asset_prices
    (asset_id,price_date,available_at,open,high,low,close,volume,source_id)
    values ($1,$2,$3,null,null,null,$4,$5,$6)
    on conflict (asset_id,price_date,source_id) do nothing`,[input.assetId,input.priceDate,input.availableAt,input.close,input.volume,input.sourceId]);
}

/** Registers an indicator for a source's series if it is not there yet (a provider file declares its own series).
 *  Existing rows are left as they are. Returns the indicator's id, or null when the data source is not seeded. */
export async function ensureIndicator(input:{symbol:string;name:string;category:string;subcategory:string|null;sourceSlug:string;frequency:string;unit:string;description:string;higherIsPositive:boolean|null}):Promise<string|null>{
  await queryRows(`insert into public.indicators (symbol,name,display_name,category,subcategory,source_id,frequency,unit,description,higher_is_positive,enabled)
    select $1,$2,$2,$3,$4,source.id,$6,$7,$8,$9,true from public.data_sources source where source.slug=$5
    on conflict (symbol) do nothing`,[input.symbol,input.name,input.category,input.subcategory,input.sourceSlug,input.frequency,input.unit,input.description,input.higherIsPositive]);
  return findIndicatorId(input.symbol);
}

/** Writes one series' observations, skipping values already stored and storing changes as new revisions. */
export async function writeSeriesObservations(indicatorId:string,observations:readonly NormalizedObservation[]):Promise<number>{
  if(!observations.length)return 0;
  const dates=observations.map((o)=>o.observationDate).sort();
  const existing=await getObservationVersions(indicatorId,dates[0],dates.at(-1)!);
  const rows=planObservationWrites(observations,existing.map((row)=>({observationDate:row.observation_date,value:Number(row.value),revisionNumber:row.revision_number})));
  return insertIndicatorObservations(rows.map((row)=>({indicatorId,...row})));
}
