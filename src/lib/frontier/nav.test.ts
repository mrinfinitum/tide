import {describe,expect,it} from "vitest";
import {FOOTER_GROUPS,FOOTER_OMITTED,PHONE_NAV_COLUMNS,PRIMARY_NAV} from "./nav";
import {SITE_PAGES} from "./site-pages";

describe("primary navigation",()=>{
  it("has eleven items with Economy right after News, Energy right after Economy, Arts right after Energy, Articles of its own and the lounge left to the footer",()=>{
    expect(PRIMARY_NAV).toHaveLength(11);
    const keys=PRIMARY_NAV.map((item)=>item.key);
    expect(keys.indexOf("economy")).toBe(keys.indexOf("news")+1);
    expect(keys.indexOf("energy")).toBe(keys.indexOf("economy")+1);
    expect(keys.indexOf("arts")).toBe(keys.indexOf("energy")+1);
    expect(keys).toContain("articles");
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

describe("footer",()=>{
  const hrefs=FOOTER_GROUPS.flatMap((group)=>group.links.map(([,href])=>href as string));
  it("links every listed page once, except the ones it links elsewhere",()=>{
    for(const page of SITE_PAGES)if(!(FOOTER_OMITTED as readonly string[]).includes(page.path))expect(hrefs,page.path).toContain(page.path);
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });
  it("links only listed pages or machine-readable files",()=>{
    const pages=new Set(SITE_PAGES.map((page)=>page.path));
    for(const href of hrefs)expect(pages.has(href)||/\.(txt|json|xml)$/.test(href),href).toBe(true);
  });
  it("keeps every column short enough to scan",()=>{
    for(const group of FOOTER_GROUPS)expect(group.links.length,group.title).toBeLessThanOrEqual(6);
  });
});

