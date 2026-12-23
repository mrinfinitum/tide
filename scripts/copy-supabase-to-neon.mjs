import {createHash} from "node:crypto";
import nextEnv from "@next/env";
import {Pool,types} from "@neondatabase/serverless";

nextEnv.loadEnvConfig(process.cwd());

const sourceUrl=process.env.NEXT_PUBLIC_SUPABASE_URL;
const sourceKey=process.env.SUPABASE_SERVICE_ROLE_KEY;
const destinationUrl=process.env.DATABASE_URL_UNPOOLED??process.env.DATABASE_URL;
const replace=process.argv.includes("--replace");
const verifyOnly=process.argv.includes("--verify-only");
if(!sourceUrl||!sourceKey)throw new Error("Supabase source environment is not configured");
if(!destinationUrl)throw new Error("Neon destination environment is not configured");
if(replace===verifyOnly)throw new Error("Choose exactly one mode: --replace or --verify-only");

types.setTypeParser(types.builtins.DATE,(value)=>value);

const pageSize=1000;
const batchSize=200;
const tables=[
  "data_sources",
  "assets",
  "indicators",
  "signal_definitions",
  "indicator_observations",
  "asset_prices",
  "flow_observations",
  "signal_contributions",
  "composite_scores",
  "regime_history",
  "daily_snapshots",
  "model_predictions",
  "model_results",
  "ingestion_runs",
];

function quoteIdentifier(value){
  if(!tables.includes(value))throw new Error(`Unexpected table ${value}`);
  return `"${value}"`;
}

async function readSourceTable(table){
  const rows=[];
  for(let offset=0;;offset+=pageSize){
    const response=await fetch(`${sourceUrl}/rest/v1/${table}?select=*&order=id.asc`,{
      headers:{apikey:sourceKey,authorization:`Bearer ${sourceKey}`,Range:`${offset}-${offset+pageSize-1}`,"Range-Unit":"items"},
    });
    if(response.status===416)break;
    if(!response.ok)throw new Error(`Unable to read Supabase table ${table} (${response.status})`);
    const page=await response.json();
    if(!Array.isArray(page))throw new Error(`Unexpected Supabase response for ${table}`);
    rows.push(...page);
    if(page.length<pageSize)break;
  }
  return rows;
}

function parameterValue(value){
  return value!==null&&typeof value==="object"?JSON.stringify(value):value;
}

async function insertBatch(client,table,rows){
  if(!rows.length)return;
  const columns=Object.keys(rows[0]);
  const values=[];
  const tuples=rows.map((row)=>`(${columns.map((column)=>{values.push(parameterValue(row[column]));return `$${values.length}`;}).join(",")})`);
  const columnSql=columns.map((column)=>`"${column.replaceAll('"','""')}"`).join(",");
  await client.query(`insert into public.${quoteIdentifier(table)} (${columnSql}) values ${tuples.join(",")}`,values);
}

function normalize(value){
  if(value===null)return null;
  if(value instanceof Date)return value.toISOString();
  if(Array.isArray(value))return value.map(normalize);
  if(typeof value==="object")return Object.fromEntries(Object.entries(value).sort(([left],[right])=>left.localeCompare(right)).map(([key,item])=>[key,normalize(item)]));
  if(typeof value==="number")return Number.isFinite(value)?String(value):value;
  if(typeof value==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(value))return `${value}T00:00:00.000Z`;
  if(typeof value==="string"&&/^\d{4}-\d{2}-\d{2}T/.test(value)){
    const date=new Date(value);if(!Number.isNaN(date.valueOf()))return date.toISOString();
  }
  if(typeof value==="string"&&/^-?\d+(?:\.\d+)?$/.test(value))return String(Number(value));
  return value;
}

function fingerprint(rows){
  const canonical=rows.map(normalize).sort((left,right)=>String(left.id??"").localeCompare(String(right.id??"")));
  return createHash("sha256").update(JSON.stringify(canonical)).digest("hex");
}

function firstDifference(sourceRows,destinationRows){
  const sortRows=(rows)=>rows.map(normalize).sort((left,right)=>String(left.id??"").localeCompare(String(right.id??"")));
  const source=sortRows(sourceRows);const destination=sortRows(destinationRows);
  for(let index=0;index<Math.min(source.length,destination.length);index++){
    const keys=[...new Set([...Object.keys(source[index]),...Object.keys(destination[index])])].sort();
    for(const key of keys)if(JSON.stringify(source[index][key])!==JSON.stringify(destination[index][key]))return `row ${String(source[index].id??index)}, field ${key}, source ${JSON.stringify(source[index][key])}, destination ${JSON.stringify(destination[index][key])}`;
  }
  return `source rows ${source.length}, destination rows ${destination.length}`;
}

async function validateData(client){
  for(const table of tables){
    const sourceRows=sourceData.get(table)??[];
    const destinationResult=await client.query(`select * from public.${quoteIdentifier(table)} order by id asc`);
    const destinationRows=destinationResult.rows;
    if(sourceRows.length!==destinationRows.length)throw new Error(`Row-count mismatch for ${table}: source ${sourceRows.length}, destination ${destinationRows.length}`);
    if(fingerprint(sourceRows)!==fingerprint(destinationRows))throw new Error(`Content fingerprint mismatch for ${table}: ${firstDifference(sourceRows,destinationRows)}`);
    console.log(`Validated ${table}: ${sourceRows.length} rows and matching content`);
  }
}

console.log(`Reading the complete Supabase public dataset before ${replace?"changing":"checking"} Neon...`);
const sourceData=new Map();
for(const table of tables){
  const rows=await readSourceTable(table);
  sourceData.set(table,rows);
  console.log(`Read ${rows.length} rows from ${table}`);
}

const pool=new Pool({connectionString:destinationUrl});
const client=await pool.connect();
try{
  const existingTables=await client.query("select table_name from information_schema.tables where table_schema='public'");
  const existingNames=new Set(existingTables.rows.map((row)=>row.table_name));
  for(const table of tables)if(!existingNames.has(table))throw new Error(`Neon schema is missing ${table}; run npm run db:migrate first`);

  if(verifyOnly){
    await validateData(client);
  }else{
    await client.query("begin");
    try{
      await client.query(`truncate table ${tables.map((table)=>`public.${quoteIdentifier(table)}`).join(",")} cascade`);
      console.log("Replacing destination rows inside a transaction after the full source read succeeded.");

      for(const table of tables){
        const rows=sourceData.get(table)??[];
        for(let offset=0;offset<rows.length;offset+=batchSize)await insertBatch(client,table,rows.slice(offset,offset+batchSize));
        console.log(`Copied ${rows.length} rows into ${table}`);
      }

      await validateData(client);
      await client.query("commit");
    }catch(error){
      await client.query("rollback");
      throw error;
    }
  }
}finally{
  client.release();
  await pool.end();
}

console.log(verifyOnly?"Supabase and Neon public data match. No destination data was changed.":"Supabase public data was copied to Neon and validated successfully.");
