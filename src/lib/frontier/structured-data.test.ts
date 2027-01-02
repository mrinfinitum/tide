import {describe,expect,it} from "vitest";
import {ENTITIES} from "./entities";
import {entityProfile} from "./entity-profiles";
import {latestRecords,releases} from "./records";
import {recordDatasetId,recordJsonLd} from "./presentation";
import {SITE_PAGES} from "./site-pages";
import {TAXONOMY_VERSIONS} from "./taxonomy";
import {ORG_ID,WEBSITE_ID,breadcrumbs,entityGraph,pageGraph,releaseGraph,sectionGraph,siteGraph,taxonomyGraph,termGraph} from "./structured-data";

type Node=Record<string,unknown>;
const first=(graph:Node)=>(graph["@graph"] as Node[])[0];
const crumbNames=(node:Node)=>((node.breadcrumb as Node).itemListElement as Node[]).map((item)=>item.name);

describe("structured data",()=>{
  it("keeps each record's Dataset apart from its web page, so the Dataset never picks up isPartOf → WebSite",()=>{
    for(const item of latestRecords()){
      const dataset=recordJsonLd(item) as unknown as Node;
      const page=first(pageGraph({path:`/records/${item.record.id}`,name:item.record.title,description:item.record.summary,kind:"ItemPage",mainEntity:{"@id":recordDatasetId(item.record)}}));
      expect(dataset["@id"]).not.toBe(page["@id"]);
      expect(page.mainEntity).toEqual({"@id":dataset["@id"]});
      expect(dataset.isPartOf).toBeUndefined();
    }
  });
  it("names the site and its publisher once, linked by @id",()=>{
    const [org,site]=siteGraph()["@graph"] as Node[];
    expect(org["@id"]).toBe(ORG_ID);
    expect(site.publisher).toEqual({"@id":ORG_ID});
    expect(site["@id"]).toBe(WEBSITE_ID);
  });
  it("builds a section node for every listed page, inside the site",()=>{
    for(const page of SITE_PAGES){
      const node=first(sectionGraph(page.path));
      expect(node.name).toBe(page.title);
      expect(node.isPartOf).toEqual({"@id":WEBSITE_ID});
      expect(String(node.url).endsWith(page.path==="/"?"/":page.path)).toBe(true);
    }
  });
  it("breadcrumbs run from Home through listed sections to the page",()=>{
    const trail=breadcrumbs("/horizon-2045/feed") as {itemListElement:Node[]};
    expect(trail.itemListElement.map((i)=>i.name)).toEqual(["Home","Forecast to 2045","The 2045 feed"]);
    expect(trail.itemListElement.map((i)=>i.position)).toEqual([1,2,3]);
    expect(crumbNames(first(termGraph("v2026.1",TAXONOMY_VERSIONS[0].entries[0])))[0]).toBe("Home");
  });
  it("types tracker entities by group and links Wikidata when known",()=>{
    const person=ENTITIES.find((e)=>e.group==="leaders")!;
    const node=first(entityGraph(person,entityProfile(person.slug)));
    const about=node.mainEntity as Node;
    expect(node["@type"]).toBe("ProfilePage");
    expect(about["@type"]).toBe("Person");
    expect(about.name).toBe(person.name);
    if(entityProfile(person.slug)?.wikidata)expect(about.sameAs).toContain(`https://www.wikidata.org/wiki/${entityProfile(person.slug)!.wikidata}`);
    expect(crumbNames(node)).toEqual(["Home","Tracker",person.name]);
  });
  it("lists every taxonomy term and points retired terms at replacements",()=>{
    for(const version of TAXONOMY_VERSIONS){
      const set=first(taxonomyGraph(version)).mainEntity as Node;
      expect((set.hasDefinedTerm as Node[]).length).toBe(version.entries.length);
      for(const entry of version.entries.filter((e)=>e.supersededBy.length)){
        expect(((first(termGraph(version.version,entry)).mainEntity as Node).isReplacedBy as string[]).length).toBe(entry.supersededBy.length);
      }
    }
  });
  it("gives each release file a download with its hash",()=>{
    for(const release of releases()){
      const files=((first(releaseGraph(release)).mainEntity as Node).distribution as Node[]);
      expect(files.length).toBe(release.files.length);
      expect(files.every((f)=>/^[a-f0-9]{64}$/.test(String(f.sha256)))).toBe(true);
    }
  });
  it("never lets a value close the script tag",()=>{
    expect(JSON.stringify(siteGraph()).replace(/</g,"\\u003c")).not.toContain("<");
  });
});
