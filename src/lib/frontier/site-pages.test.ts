import {readdirSync,statSync} from "node:fs";
import {join} from "node:path";
import {describe,expect,it} from "vitest";
import {SITE_PAGES,UNLISTED_PAGES} from "./site-pages";

// Every static page route under src/app (dynamic [segments] are listed from their data instead).
function staticRoutes(dir:string,base=""):string[]{
  const routes:string[]=[];
  for(const name of readdirSync(dir)){
    const full=join(dir,name);
    if(!statSync(full).isDirectory()){ if(name==="page.tsx")routes.push(base||"/"); continue; }
    if(name.startsWith("[")||name.startsWith("_")||name==="api")continue;
    const segment=name.startsWith("(")?"":`/${name}`;
    routes.push(...staticRoutes(full,base+segment));
  }
  return routes;
}

describe("site page list",()=>{
  const routes=staticRoutes(join(process.cwd(),"src/app"));
  it("lists every page route or says why it is unlisted",()=>{
    const known=new Set([...SITE_PAGES.map((page)=>page.path),...Object.keys(UNLISTED_PAGES)]);
    expect(routes.filter((route)=>!known.has(route))).toEqual([]);
  });
  it("lists only routes that exist, once each",()=>{
    const paths=SITE_PAGES.map((page)=>page.path);
    expect(paths.filter((path)=>!routes.includes(path))).toEqual([]);
    expect(new Set(paths).size).toBe(paths.length);
    expect(Object.keys(UNLISTED_PAGES).filter((path)=>paths.includes(path))).toEqual([]);
  });
});
