import {describe,expect,it} from "vitest";
import {apa,bibtex,cslJson} from "./citation";
import {getRecord} from "./records";

const record=getRecord("REC-2025-0003")!.record;
const ctx={url:"https://frontierdrift.org/records/REC-2025-0003/v1",accessed:"2026-12-24T10:00:00Z",publisher:"Frontier Drift",contentUri:"ni:///sha-256;abc"};

describe("citations",()=>{
  it("formats APA with version, record type and retrieval date",()=>{
    expect(apa(record,ctx)).toBe(`Frontier Drift. (${record.revisions.recorded_at.slice(0,4)}). ${record.title} (REC-2025-0003, Version 1) [Data set record]. Frontier Drift. Retrieved December 24, 2026, from https://frontierdrift.org/records/REC-2025-0003/v1`);
  });
  it("labels scenarios as scenarios in every format",()=>{
    const scenario=getRecord("REC-2045-0001")!.record;
    expect(apa(scenario,ctx)).toContain("[Scenario record]");
    expect(bibtex(scenario,ctx)).toContain("2045 scenario, not an observed event");
    expect(cslJson(scenario,ctx).note).toContain("2045 scenario");
  });
  it("produces a stable BibTeX key and escapes special characters",()=>{
    const out=bibtex({...record,title:"A & B_50% {x}"},ctx);
    expect(out).toMatch(/^@misc\{frontierdrift_rec_2025_0003_v1,/);
    expect(out).toContain("title = {A \\& B\\_50\\% \\{x\\}}");
    expect(out).toContain("urldate = {2026-12-24}");
  });
  it("emits CSL-JSON dataset items with accessed date parts",()=>{
    const item=cslJson(record,ctx);
    expect(item).toMatchObject({id:"REC-2025-0003/v1",type:"dataset",number:"REC-2025-0003",URL:ctx.url,accessed:{"date-parts":[[2026,12,24]]}});
    expect(item.DOI).toBeUndefined();
  });
});
