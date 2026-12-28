import "server-only";
import {parseXmlFeed} from "@/lib/news/feeds";
import {COLUMN_WRITERS,toColumns,type ColumnWrite,type ColumnWriter} from "@/lib/columns/writers";

const USER_AGENT="FrontierDrift-build/1.0 (https://frontierdrift.org)";
/** Newest columns kept from each writer on each run. */
const PER_WRITER=15;
/** Feeds larger than this are refused rather than parsed. */
const MAX_BYTES=5_000_000;

export interface WriterFeedResult {writer:ColumnWriter;items:ColumnWrite[];error:string|null}

async function fetchWriter(writer:ColumnWriter,retrievedAt:string):Promise<ColumnWrite[]>{
  const response=await fetch(writer.feed,{headers:{accept:"application/rss+xml, application/atom+xml, application/xml;q=0.9, text/xml;q=0.8","user-agent":USER_AGENT},cache:"no-store",redirect:"error",signal:AbortSignal.timeout(15_000)});
  if(!response.ok)throw new Error(`HTTP ${response.status}`);
  const length=Number(response.headers.get("content-length")??0);
  if(length>MAX_BYTES)throw new Error("Feed too large");
  const xml=await response.text();
  if(xml.length>MAX_BYTES)throw new Error("Feed too large");
  return toColumns(writer,parseXmlFeed(xml,{withContent:writer.excerptFrom!==undefined}),retrievedAt).sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt)).slice(0,PER_WRITER);
}

export async function fetchWriterFeeds(retrievedAt:string,writers:readonly ColumnWriter[]=COLUMN_WRITERS):Promise<WriterFeedResult[]>{
  return Promise.all(writers.map(async(writer):Promise<WriterFeedResult>=>{
    try{return {writer,items:await fetchWriter(writer,retrievedAt),error:null};}
    catch(error){return {writer,items:[],error:error instanceof Error?error.message:"Unknown error"};}
  }));
}
