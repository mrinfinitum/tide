// Builds the header search index from what the site already holds in code: its pages, the compiled records, the
// Tracker's names, the featured essays and the Articles writers. No database reads, so it can be built once and
// served as a static file.
import {FEATURED_ESSAYS} from "@/lib/columns/featured-essays";
import {COLUMN_WRITERS} from "@/lib/columns/writers";
import {ENTITIES,ENTITY_GROUPS} from "./entities";
import {filterLabel} from "./filters";
import {latestRecords} from "./records";
import {SITE_PAGES} from "./site-pages";
import type {SearchItem} from "./site-search";

const GROUP_TITLE=new Map<string,string>(ENTITY_GROUPS.map((group)=>[group.key,group.title]));

export function buildSearchIndex():SearchItem[]{
  const pages:SearchItem[]=SITE_PAGES.map((page)=>({kind:"Page",title:page.title,sub:page.about,href:page.path}));

  const tracker:SearchItem[]=ENTITIES.map((entity)=>({
    kind:"Tracker",title:entity.name,sub:GROUP_TITLE.get(entity.group)??"Tracker",href:`/tracker/${entity.slug}`,
    keys:[...entity.aliases,...(entity.caseInsensitive??[])].join(" "),
  }));

  const writers:SearchItem[]=COLUMN_WRITERS.map((writer)=>({
    kind:"Writer",title:writer.name,sub:`Articles from ${writer.publication}`,href:`/articles?writer=${writer.key}`,
    keys:writer.people.map((person)=>person.name).join(" "),
  }));

  const records:SearchItem[]=latestRecords().map(({record})=>({
    kind:record.status==="scenario-2045"?"Scenario":"Record",
    title:record.title,
    sub:`${record.id} · ${filterLabel("status",record.status)} · ${record.occurred_at.slice(0,4)}`,
    href:`/records/${record.id}`,
    keys:[record.id,record.system.identifier,...record.taxonomy.modes.map((mode)=>filterLabel("mode",mode)),...record.taxonomy.domains.map((domain)=>filterLabel("domain",domain))].join(" "),
  }));

  const essays:SearchItem[]=FEATURED_ESSAYS.map((essay)=>({
    kind:"Article",title:essay.title,sub:`${essay.author} · ${essay.publication}`,href:essay.url,external:true,keys:essay.author,
  }));

  return [...pages,...tracker,...writers,...records,...essays];
}
