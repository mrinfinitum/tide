import {describe,expect,it} from "vitest";
import {deskQuery,filterDeskRows,maxSeverity,parseDeskFilters} from "./news-desk";

const rows=[
  {id:"a",publishedAt:"2026-12-22T00:00:00Z",classification:{status:"classified",relevant:true,domains:["arts_creative"],signals:[{category:"creative_ip",severity:2}]}},
  {id:"b",publishedAt:"2026-12-22T00:00:00Z",classification:{status:"classified",relevant:false,domains:["tech"],signals:[]}},
  {id:"c",publishedAt:"2026-12-22T00:00:00Z",classification:null},
  {id:"d",publishedAt:"2026-12-22T00:00:00Z",classification:{status:"classified",relevant:true,domains:["security"],signals:[{category:"cyber_systems",severity:4},{category:"safety_control",severity:1}]}},
];

describe("news desk filters",()=>{
  it("parses only known filter values",()=>{
    expect(parseDeskFilters({view:"all",category:"cyber_systems",domain:"security"})).toEqual({view:"all",category:"cyber_systems",domain:"security"});
    expect(parseDeskFilters({category:"drop table",domain:["nope"]})).toEqual({view:"threats",category:null,domain:null});
  });

  it("shows only threat-relevant stories by default and everything in the all view",()=>{
    expect(filterDeskRows(rows,{view:"threats",category:null,domain:null}).map((row)=>row.id)).toEqual(["a","d"]);
    expect(filterDeskRows(rows,{view:"all",category:null,domain:null})).toHaveLength(4);
  });

  it("filters by category and domain",()=>{
    expect(filterDeskRows(rows,{view:"all",category:"cyber_systems",domain:null}).map((row)=>row.id)).toEqual(["d"]);
    expect(filterDeskRows(rows,{view:"all",category:null,domain:"arts_creative"}).map((row)=>row.id)).toEqual(["a"]);
  });

  it("reports the highest severity and builds stable query strings",()=>{
    expect(maxSeverity(rows[3])).toBe(4);
    expect(maxSeverity(rows[2])).toBe(0);
    expect(deskQuery({view:"threats",category:null,domain:null},{category:"misinformation"})).toBe("?category=misinformation");
    expect(deskQuery({view:"all",category:"misinformation",domain:null},{category:null,view:"threats"})).toBe("");
  });
});
