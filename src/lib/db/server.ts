import "server-only";
import {neon} from "@neondatabase/serverless";

export function getDatabase(){
  const connectionString=process.env.DATABASE_URL;
  if(!connectionString)throw new Error("Neon database environment is not configured");
  return neon(connectionString);
}

export async function queryRows<Row>(query:string,parameters:unknown[]=[]):Promise<Row[]>{
  return await getDatabase().query(query,parameters) as Row[];
}

export function databaseDateString(value:string|Date):string{
  return value instanceof Date?value.toISOString().slice(0,10):value.slice(0,10);
}

export function databaseTimestampString(value:string|Date):string{
  return value instanceof Date?value.toISOString():value;
}
