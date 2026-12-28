import {describe,expect,it} from "vitest";
import {entityBySlug} from "./entities";
import {MODEL_FACTS,modelFactsFor,modelFactsStale,releasePace} from "./model-facts";

const day=(iso:string)=>Date.parse(`${iso}T00:00:00Z`);

describe("model facts",()=>{
  it("belongs to a model entity, once each",()=>{
    const slugs=MODEL_FACTS.map((item)=>item.entity);
    expect(new Set(slugs).size).toBe(slugs.length);
    for(const slug of slugs)expect(entityBySlug(slug)?.group,slug).toBe("models");
  });
  it("cites a hashed source for every fact, release, note, outlook item and claim",()=>{
    for(const item of MODEL_FACTS){
      for(const source of item.sources){
        expect(source.content_hash,source.uri).toMatch(/^[0-9a-f]{64}$/);
        expect(source.uri.startsWith("https://")).toBe(true);
        expect(Number.isNaN(Date.parse(source.retrieved_at))).toBe(false);
        expect(Date.parse(source.retrieved_at)).toBeLessThanOrEqual(Date.parse(item.checkedAt));
      }
      const indexes=[...item.facts.map((f)=>f.source),...item.releases.flatMap((r)=>[r.source,...(r.noteSources??[])]),
        ...item.outlook.map((o)=>o.source),...item.claims.flatMap((c)=>c.source===undefined?[]:[c.source])];
      for(const index of indexes)expect(item.sources[index],`${item.entity} source ${index}`).toBeDefined();
      // Every source is used by something on the card.
      item.sources.forEach((source,index)=>expect(indexes,`${item.entity}: ${source.uri} unused`).toContain(index));
    }
  });
  it("dates nothing after it was checked, and names the newest release as the current model",()=>{
    for(const item of MODEL_FACTS){
      const checked=Date.parse(item.checkedAt);
      for(const release of item.releases)expect(day(release.date),release.name).toBeLessThanOrEqual(checked);
      for(const said of item.outlook)expect(day(said.date)).toBeLessThanOrEqual(checked);
      const newest=[...item.releases].sort((a,b)=>b.date.localeCompare(a.date))[0];
      expect(newest.date,item.entity).toBe(item.released);
      expect(newest.name,item.entity).toContain(item.model.replace(/^Claude /,"").split(" and ")[0]);
    }
  });
  it("leaves unconfirmed dates out of the pace",()=>{
    const grok=modelFactsFor("grok")!;
    const pace=releasePace(grok,new Date("2026-12-28T00:00:00Z"))!;
    expect(pace.events).toBe(grok.releases.length-1);
  });
  it("works out each line's pace from its own dates",()=>{
    const now=new Date("2026-12-28T00:00:00Z");
    // GPT: the last six gaps are 84, 50, 76, 56, 75 and 24 days; median 65.5, rounded to 66.
    const gpt=releasePace(modelFactsFor("chatgpt")!,now)!;
    expect(gpt.gaps).toEqual([84,50,76,56,75,24]);
    expect(gpt.expected).toBe("2027-02-15");
    // Claude: Sonnet 5.5 came six days after Opus 5.5, so they count as one event.
    const claude=releasePace(modelFactsFor("claude")!,now)!;
    expect(claude.gaps).toEqual([21,24,39,21,48,42]);
    expect(claude.expected).toBe("2027-01-22");
  });
  it("flags a card as stale after 30 days",()=>{
    const astra=modelFactsFor("chatgpt")!;
    expect(modelFactsStale(astra,new Date("2026-12-30T00:00:00Z"))).toBe(false);
    expect(modelFactsStale(astra,new Date("2027-02-01T00:00:00Z"))).toBe(true);
  });
});
