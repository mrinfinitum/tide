import {describe,expect,it} from "vitest";
import {PHONE_NAV_COLUMNS,PRIMARY_NAV} from "./nav";
import {SITE_PAGES} from "./site-pages";

describe("primary navigation",()=>{
  it("has eleven items with Economy right after News, Energy right after Economy, Arts right after Energy, Columns of its own and the lounge left to the footer",()=>{
    expect(PRIMARY_NAV).toHaveLength(11);
    const keys=PRIMARY_NAV.map((item)=>item.key);
    expect(keys.indexOf("economy")).toBe(keys.indexOf("news")+1);
    expect(keys.indexOf("energy")).toBe(keys.indexOf("economy")+1);
    expect(keys.indexOf("arts")).toBe(keys.indexOf("energy")+1);
    expect(keys).toContain("columns");
    expect(keys).not.toContain("lounge");
  });
  it("fills the phone grid in whole rows, with at most one item left to span the last row",()=>{
    expect(PHONE_NAV_COLUMNS).toBe(2);
    expect(PRIMARY_NAV.length%PHONE_NAV_COLUMNS).toBeLessThanOrEqual(1);
  });
  it("links only to listed pages",()=>{
    const listed=new Set(SITE_PAGES.map((page)=>page.path));
    for(const item of PRIMARY_NAV)expect(listed.has(item.href)).toBe(true);
  });
});
