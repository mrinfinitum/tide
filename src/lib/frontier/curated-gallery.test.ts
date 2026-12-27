import {describe,expect,it} from "vitest";
import {existsSync} from "node:fs";
import {join} from "node:path";
import profiles from "./entity-profiles.json";
import {CURATED_GALLERY} from "./curated-gallery";
import {galleryImageAllowed} from "@/lib/content/sexual-content";

type Image={file:string;caption?:string;src:string};
const stored=(profiles as unknown as {profiles:Record<string,{images?:Image[]}>}).profiles;

describe("curated gallery",()=>{
  it("only names images stored for that entity, each once, with its file on disk",()=>{
    for(const [slug,files] of Object.entries(CURATED_GALLERY)){
      const images=stored[slug]?.images??[];
      expect(new Set(files).size).toBe(files.length);
      for(const file of files){
        const image=images.find((item)=>item.src.endsWith(`/${file}`));
        expect(image,`${slug}: ${file}`).toBeDefined();
        expect(existsSync(join(process.cwd(),"public/entities/gallery",file))).toBe(true);
        expect(galleryImageAllowed(slug,{caption:image!.caption??"",file:image!.file})).toBe(true);
      }
    }
  });
});
