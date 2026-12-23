import {readFile,readdir} from "node:fs/promises";
import {join} from "node:path";
import nextEnv from "@next/env";
import {neon} from "@neondatabase/serverless";

nextEnv.loadEnvConfig(process.cwd());

const connectionString=process.env.DATABASE_URL_UNPOOLED??process.env.DATABASE_URL;
if(!connectionString)throw new Error("DATABASE_URL_UNPOOLED or DATABASE_URL is required");

const sql=neon(connectionString);
const migrationDirectory=join(process.cwd(),"supabase","migrations");

function splitStatements(source){
  return source.split(";").map((statement)=>statement.trim()).filter(Boolean);
}

await sql.query(`
  create table if not exists public.tide_schema_migrations (
    filename text primary key,
    applied_at timestamptz not null default now()
  )
`);

const appliedRows=await sql.query("select filename from public.tide_schema_migrations");
const applied=new Set(appliedRows.map((row)=>row.filename));
const files=(await readdir(migrationDirectory)).filter((file)=>file.endsWith(".sql")).sort();

for(const file of files){
  if(applied.has(file)){console.log(`Already applied ${file}`);continue;}
  const source=await readFile(join(migrationDirectory,file),"utf8");
  const statements=splitStatements(source);
  await sql.transaction([
    ...statements.map((statement)=>sql.query(statement)),
    sql.query("insert into public.tide_schema_migrations (filename) values ($1)",[file]),
  ]);
  console.log(`Applied ${file}`);
}

console.log(`Neon schema is current (${files.length} migrations).`);
