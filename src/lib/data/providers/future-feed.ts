import "server-only";
import {FEED_QUERIES,MASTODON_INSTANCE,parseCommons,parseInstagram,parseMastodon,parseNasa,type FeedItemWrite,type FeedQuery} from "@/lib/future-feed/sources";

const USER_AGENT="FrontierDrift-build/1.0 (https://frontierdrift.org)";
/** Newest items kept from each query on each run. */
const PER_QUERY=15;

async function getJson(url:string,headers:Record<string,string>={}):Promise<unknown>{
  const response=await fetch(url,{headers:{accept:"application/json","user-agent":USER_AGENT,...headers},cache:"no-store",redirect:"error",signal:AbortSignal.timeout(12_000)});
  if(!response.ok)throw new Error(`HTTP ${response.status}`);
  return await response.json();
}

/** Instagram is used only when the site's own Instagram professional account and a Graph API token are configured. */
function instagramConfig(){
  const token=process.env.INSTAGRAM_GRAPH_TOKEN,userId=process.env.INSTAGRAM_BUSINESS_ACCOUNT_ID;
  if(!token||!userId)return null;
  return {token,userId,version:process.env.INSTAGRAM_GRAPH_VERSION??"v24.0"};
}

async function fetchQuery(query:FeedQuery,retrievedAt:string):Promise<FeedItemWrite[]>{
  const q=encodeURIComponent(query.query);
  switch(query.source){
    case "nasa":{
      const yearStart=new Date(retrievedAt).getUTCFullYear()-1;
      return parseNasa(await getJson(`https://images-api.nasa.gov/search?q=${q}&media_type=image&year_start=${yearStart}`),query,retrievedAt);
    }
    case "commons":{
      const category=encodeURIComponent(`Category:${query.query}`);
      const fields=encodeURIComponent("LicenseShortName|Artist|ImageDescription|ObjectName");
      return parseCommons(await getJson(`https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=categorymembers&gcmtitle=${category}&gcmtype=file&gcmsort=timestamp&gcmdir=desc&gcmlimit=20&prop=imageinfo&iiprop=url%7Csize%7Cmime%7Ctimestamp%7Cextmetadata&iiurlwidth=800&iiextmetadatafilter=${fields}`),query,retrievedAt);
    }
    case "mastodon":
      return parseMastodon(await getJson(`https://${MASTODON_INSTANCE}/api/v1/timelines/tag/${q}?limit=40&only_media=true`),query,retrievedAt);
    case "instagram":{
      const config=instagramConfig();
      if(!config)return[];
      const auth={authorization:`Bearer ${config.token}`};
      const base=`https://graph.facebook.com/${config.version}`;
      const search=await getJson(`${base}/ig_hashtag_search?user_id=${config.userId}&q=${q}`,auth) as {data?:{id?:string}[]};
      const hashtagId=search.data?.[0]?.id;
      if(!hashtagId||!/^\d+$/.test(hashtagId))return[];
      return parseInstagram(await getJson(`${base}/${hashtagId}/recent_media?user_id=${config.userId}&fields=id,caption,media_type,permalink,timestamp&limit=25`,auth),query,retrievedAt);
    }
  }
}

export interface FeedQueryResult {query:FeedQuery;items:FeedItemWrite[];error:string|null;skipped:boolean}

export async function fetchFeedQueries(retrievedAt:string,queries:readonly FeedQuery[]=FEED_QUERIES):Promise<FeedQueryResult[]>{
  const instagram=instagramConfig();
  return Promise.all(queries.map(async(query):Promise<FeedQueryResult>=>{
    if(query.source==="instagram"&&!instagram)return {query,items:[],error:null,skipped:true};
    try{
      const items=(await fetchQuery(query,retrievedAt)).sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt)).slice(0,PER_QUERY);
      return {query,items,error:null,skipped:false};
    }catch(error){
      return {query,items:[],error:error instanceof Error?error.message:"Unknown error",skipped:false};
    }
  }));
}
