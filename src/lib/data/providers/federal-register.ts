// US stablecoin rules from the Federal Register API (public domain, no key): proposed, interim and final rules
// whose title names stablecoins or the GENIUS Act. Each stored version keeps its retrieval time and a SHA-256 of
// the fields we store, so a changed document becomes a new row rather than an overwrite.
import {createHash} from "node:crypto";
import {z} from "zod";

export const FEDERAL_REGISTER_SOURCE={slug:"federal-register",name:"Federal Register",url:"https://www.federalregister.gov/"} as const;

const FIELDS=["document_number","title","type","action","agencies","publication_date","effective_on","comments_close_on","html_url","abstract"];
export const FEDERAL_REGISTER_QUERY=`https://www.federalregister.gov/api/v1/documents.json?${[
  "conditions[term]=stablecoin","conditions[type][]=RULE","conditions[type][]=PRORULE","order=newest","per_page=100",
  ...FIELDS.map((field)=>`fields[]=${field}`),
].map((part)=>part.replace(/\[/g,"%5B").replace(/\]/g,"%5D")).join("&")}`;

const agencySchema=z.object({name:z.string().nullish(),raw_name:z.string().nullish(),id:z.number().nullish(),parent_id:z.number().nullish()}).passthrough();
const documentSchema=z.object({
  document_number:z.string(),title:z.string(),type:z.string(),action:z.string().nullish(),agencies:z.array(agencySchema).default([]),
  publication_date:z.string(),effective_on:z.string().nullish(),comments_close_on:z.string().nullish(),html_url:z.string().url(),abstract:z.string().nullish(),
}).passthrough();
const responseSchema=z.object({results:z.array(documentSchema).default([])}).passthrough();

export interface Agency{name:string;id:number|null;parentId:number|null}
export interface RegulatoryDocument{
  documentNumber:string;title:string;type:string;action:string|null;agencies:Agency[];
  publicationDate:string;effectiveOn:string|null;commentsCloseOn:string|null;htmlUrl:string;abstract:string|null;
}

const STABLECOIN_TITLE=/stablecoin|GENIUS Act|Guiding and Establishing National Innovation for U\.S\. Stablecoins/i;
/** Only documents whose title is about stablecoins: a full-text match alone pulls in unrelated rules. */
export const isStablecoinRule=(doc:{title:string})=>STABLECOIN_TITLE.test(doc.title);

export function parseDocuments(json:unknown):RegulatoryDocument[]{
  const parsed=responseSchema.safeParse(json);
  if(!parsed.success)throw new Error("The Federal Register returned an invalid response");
  return parsed.data.results.filter(isStablecoinRule).map((doc)=>({
    documentNumber:doc.document_number,title:doc.title,type:doc.type,action:doc.action??null,
    agencies:doc.agencies.flatMap((agency)=>{const name=agency.name??agency.raw_name;return name?[{name,id:agency.id??null,parentId:agency.parent_id??null}]:[];}),
    publicationDate:doc.publication_date,effectiveOn:doc.effective_on??null,commentsCloseOn:doc.comments_close_on??null,htmlUrl:doc.html_url,abstract:doc.abstract??null,
  }));
}

/** SHA-256 of the stored fields in a fixed order: the same document gives the same hash on every run. */
export function documentHash(doc:RegulatoryDocument):string{
  const canonical=JSON.stringify([doc.documentNumber,doc.title,doc.type,doc.action,doc.agencies.map((a)=>[a.name,a.id,a.parentId]),doc.publicationDate,doc.effectiveOn,doc.commentsCloseOn,doc.htmlUrl,doc.abstract]);
  return createHash("sha256").update(canonical).digest("hex");
}

export type RuleStage="Advance notice"|"Proposed"|"Interim final"|"Final"|"In force";

/** Where a rule stands on `today` (YYYY-MM-DD): from its type and action, and for final rules its effective date. */
export function ruleStage(doc:Pick<RegulatoryDocument,"type"|"action"|"effectiveOn">,today:string):RuleStage{
  const action=(doc.action??"").toLowerCase();
  if(doc.type==="Proposed Rule")return action.includes("advance notice")?"Advance notice":"Proposed";
  if(action.includes("interim final"))return "Interim final";
  return doc.effectiveOn&&doc.effectiveOn<=today?"In force":"Final";
}

/** The agencies to name: a parent department is dropped when one of its own agencies is listed (Treasury → OCC). */
export function agencyLabel(agencies:readonly Agency[]):string{
  const parents=new Set(agencies.map((a)=>a.parentId).filter((id):id is number=>id!==null));
  const shown=agencies.filter((a)=>a.id===null||!parents.has(a.id));
  return (shown.length?shown:agencies).map((a)=>a.name).join(" · ");
}

export async function fetchStablecoinRules():Promise<{documents:RegulatoryDocument[];retrievedAt:string}>{
  const retrievedAt=new Date().toISOString();
  const response=await fetch(FEDERAL_REGISTER_QUERY,{headers:{accept:"application/json"},signal:AbortSignal.timeout(30_000),cache:"no-store"});
  if(!response.ok)throw new Error(`Federal Register request failed (${response.status})`);
  return {documents:parseDocuments(await response.json()),retrievedAt};
}
