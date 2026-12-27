import {describe,expect,it} from "vitest";
import {existsSync} from "node:fs";
import {join} from "node:path";
import {COLUMN_WRITERS} from "./writers";
import {photoCredits,writerFaces} from "./photos";

describe("columnist photos",()=>{
  it("gives every writer a face: a sourced, licensed photo or an initial",()=>{
    for(const writer of COLUMN_WRITERS){
      const faces=writerFaces(writer);
      expect(faces.length,writer.key).toBeGreaterThan(0);
      for(const face of faces){
        expect(face.initial).toMatch(/^[A-Z]$/);
        if(face.photo){
          expect(face.photo.sourcePage).toMatch(/^https:\/\/commons\.wikimedia\.org\//);
          expect(face.photo.license.length).toBeGreaterThan(0);
          expect(existsSync(join(process.cwd(),"public",face.photo.src)),face.photo.src).toBe(true);
        }
      }
    }
  });
  it("shows both authors of a shared column, and credits each photo once",()=>{
    const normal=COLUMN_WRITERS.find((writer)=>writer.key==="normaltech")!;
    expect(writerFaces(normal).map((face)=>face.name)).toEqual(["Arvind Narayanan","Sayash Kapoor"]);
    const credits=photoCredits(COLUMN_WRITERS);
    expect(new Set(credits.map((photo)=>photo.wikidata)).size).toBe(credits.length);
  });
});
