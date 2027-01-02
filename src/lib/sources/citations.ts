// The site's sourcing bar, shared by every hand-curated fact (deal tables and the like). A fact stated as confirmed
// needs a primary source (the company, the filing, the official body or document itself) or at least two independent
// publishers. Anything resting on one unrepeated demo or one outlet's word is marked unverified, however often it is
// repeated. Social posts and aggregator accounts are never sources. Pure: no network or database access here.

export interface Citation{
  /** The publisher or document as readers know it: "Reuters", "Nvidia press release", "OpenAI system card". */
  name:string;
  url:string;
  /** YYYY-MM-DD, as the page itself dates it. */
  publishedAt:string;
  /** The company, filing, official body or document itself, rather than a publisher reporting on it. */
  primary?:boolean;
}

export type Confirmation="reported"|"unverified";

/** Hosts that are never a source: social platforms, where viral claims start. */
const NOT_A_SOURCE=/(?:^|\.)(?:instagram\.com|x\.com|twitter\.com|tiktok\.com|facebook\.com|threads\.net)$/i;

export const citationHost=(url:string)=>new URL(url).hostname.replace(/^www\./,"");

/** Why a set of citations falls short of the bar for a fact of this status, or null when it meets it. */
export function citationProblem(citations:readonly Citation[],status:Confirmation,checkedAt:string):string|null{
  if(!citations.length)return "no source";
  for(const citation of citations){
    if(!citation.url.startsWith("https://"))return `not https: ${citation.url}`;
    if(NOT_A_SOURCE.test(citationHost(citation.url)))return `social post as a source: ${citation.url}`;
    if(!/^\d{4}-\d{2}-\d{2}$/.test(citation.publishedAt))return `undated: ${citation.url}`;
    if(citation.publishedAt>checkedAt)return `dated after the check: ${citation.url}`;
  }
  if(status==="reported"&&!citations.some((citation)=>citation.primary)&&new Set(citations.map((citation)=>citationHost(citation.url))).size<2)
    return "reported on one publisher's word: needs a primary source or a second publisher";
  return null;
}
