// Schema.org JSON-LD for search engines and AI agents. Pure builders: pages render the result with <JsonLd>.
// Every node uses stable @id URLs, so the site, its publisher and each page link into one graph that a crawler
// can follow. Nothing here invents facts: names, descriptions and dates all come from the site's own data.
import type {EntityDefinition} from "./entities";
import type {EntityProfile} from "./entity-profiles";
import type {TaxonomyEntry,TaxonomyVersion} from "./taxonomy";
import type {ReleaseManifest} from "@/lib/schema";
import {SITE_PAGES} from "./site-pages";
import {SITE_DESCRIPTION,SITE_NAME,absoluteUrl} from "./site";

const CONTEXT="https://schema.org";
export const ORG_ID=absoluteUrl("/#organization");
export const WEBSITE_ID=absoluteUrl("/#website");
type Node=Record<string,unknown>;

/** The publisher and the site, emitted once on every page by the root layout. */
export function siteGraph():Node{
  return {
    "@context":CONTEXT,
    "@graph":[
      {"@type":"Organization","@id":ORG_ID,name:SITE_NAME,url:absoluteUrl("/"),logo:absoluteUrl("/icon.svg"),description:SITE_DESCRIPTION,
        nonprofitStatus:"NonprofitType",publishingPrinciples:absoluteUrl("/llms.txt")},
      {"@type":"WebSite","@id":WEBSITE_ID,name:SITE_NAME,url:absoluteUrl("/"),description:SITE_DESCRIPTION,inLanguage:"en",publisher:{"@id":ORG_ID},isAccessibleForFree:true},
    ],
  };
}

/** Titles for breadcrumb steps, from the site's page list; unknown segments fall back to the given label. */
function titleFor(path:string):string|undefined{
  return SITE_PAGES.find((page)=>page.path===path)?.title;
}

/** Home → section → … → this page, built from the path. `last` names the final step when it isn't a listed page. */
export function breadcrumbs(path:string,last?:string):Node{
  const parts=path.split("/").filter(Boolean);
  const steps=[{name:"Home",path:"/"}];
  parts.forEach((_,i)=>{
    const sub=`/${parts.slice(0,i+1).join("/")}`;
    const isLast=i===parts.length-1;
    const name=isLast?(last??titleFor(sub)):titleFor(sub);
    if(name)steps.push({name,path:sub});
  });
  return {"@type":"BreadcrumbList",itemListElement:steps.map((step,i)=>({"@type":"ListItem",position:i+1,name:step.name,item:absoluteUrl(step.path)}))};
}

export type PageKind="WebPage"|"CollectionPage"|"AboutPage"|"ProfilePage"|"ItemPage";

export interface PageInput{path:string;name:string;description:string;kind?:PageKind;mainEntity?:Node;dateModified?:string;crumb?:string}

/** A page node that belongs to the site, with its breadcrumb trail and, optionally, what the page is about. */
export function pageGraph({path,name,description,kind="WebPage",mainEntity,dateModified,crumb}:PageInput):Node{
  return {
    "@context":CONTEXT,
    "@graph":[
      {"@type":kind,"@id":absoluteUrl(path),url:absoluteUrl(path),name,description,inLanguage:"en",isPartOf:{"@id":WEBSITE_ID},publisher:{"@id":ORG_ID},
        breadcrumb:breadcrumbs(path,crumb),...(mainEntity?{mainEntity}:{}),...(dateModified?{dateModified}:{})},
    ],
  };
}

/** For a listed section page: its title and summary come from SITE_PAGES so they never drift from llms.txt. */
export function sectionGraph(path:string,kind:PageKind="CollectionPage"):Node{
  const page=SITE_PAGES.find((p)=>p.path===path);
  if(!page)throw new Error(`${path} is not in SITE_PAGES`);
  return pageGraph({path,name:page.title,description:page.about,kind});
}

const ENTITY_TYPE:Record<EntityDefinition["group"],string>={leaders:"Person",companies:"Organization",models:"SoftwareApplication",crypto:"Thing",physical:"Thing",energy:"Thing"};

/** A tracker page: a profile of one person, company, model or programme, linked to Wikidata when known. */
export function entityGraph(entity:EntityDefinition,profile:EntityProfile|undefined,image?:string):Node{
  const sameAs=[profile?.wikidata?`https://www.wikidata.org/wiki/${profile.wikidata}`:null,profile?.summary?.url??null,profile?.website??null].filter((x):x is string=>!!x);
  const about:Node={"@type":ENTITY_TYPE[entity.group],name:entity.name,...(profile?.description?{description:profile.description}:{}),
    ...(sameAs.length?{sameAs}:{}),...(image?{image:absoluteUrl(image)}:{}),
    ...(entity.group==="models"?{applicationCategory:"AI model"}:{})};
  return pageGraph({path:`/tracker/${entity.slug}`,name:`${entity.name} in the news`,kind:"ProfilePage",crumb:entity.name,
    description:`Headlines that name ${entity.name}, with sources and timestamps.`,mainEntity:about});
}

const termSetId=(version:string)=>absoluteUrl(`/taxonomy/${version}`);

/** A versioned taxonomy: a DefinedTermSet listing every term. */
export function taxonomyGraph(version:TaxonomyVersion):Node{
  return pageGraph({path:`/taxonomy/${version.version}`,name:`Taxonomy ${version.version}`,description:version.summary,crumb:version.version,kind:"CollectionPage",
    mainEntity:{"@type":"DefinedTermSet","@id":`${termSetId(version.version)}#set`,name:`Frontier Drift taxonomy ${version.version}`,version:version.version,datePublished:version.published,
      hasDefinedTerm:version.entries.map((entry)=>({"@type":"DefinedTerm",name:entry.label,termCode:entry.slug,url:absoluteUrl(`/taxonomy/${version.version}/${entry.slug}`)}))}});
}

/** One taxonomy term, inside its versioned set; retired terms point to their replacements. */
export function termGraph(version:string,entry:TaxonomyEntry):Node{
  const path=`/taxonomy/${version}/${entry.slug}`;
  return pageGraph({path,name:entry.label,description:entry.definition,crumb:entry.label,kind:"ItemPage",
    mainEntity:{"@type":"DefinedTerm","@id":`${absoluteUrl(path)}#term`,name:entry.label,termCode:entry.slug,description:entry.definition,
      inDefinedTermSet:{"@id":`${termSetId(version)}#set`},
      ...(entry.supersededBy.length?{isReplacedBy:entry.supersededBy.map((ref)=>absoluteUrl(`/taxonomy/${ref}`))}:{})}});
}

/** A frozen release: a Dataset whose files are downloadable and pinned by SHA-256. */
export function releaseGraph(release:ReleaseManifest):Node{
  const path=`/releases/${release.quarter}`;
  return pageGraph({path,name:`Release ${release.quarter}`,description:release.notes,crumb:release.quarter,kind:"ItemPage",dateModified:release.frozen_at,
    mainEntity:{"@type":"Dataset","@id":`${absoluteUrl(path)}#dataset`,name:`Frontier Drift release ${release.quarter}`,description:release.notes,
      version:release.quarter,datePublished:release.frozen_at,isAccessibleForFree:true,creator:{"@id":ORG_ID},
      measurementTechnique:`Frontier Drift methodology ${release.methodology_release}`,
      distribution:release.files.map((file)=>({"@type":"DataDownload",contentUrl:absoluteUrl(`/${file.path.replace(/^\//,"")}`),contentSize:`${file.bytes} B`,sha256:file.sha256,
        encodingFormat:file.path.endsWith(".jsonl")?"application/jsonl":file.path.endsWith(".json")?"application/json":file.path.endsWith(".md")?"text/markdown":"application/octet-stream"}))}});
}
