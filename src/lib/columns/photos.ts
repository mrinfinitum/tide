// Faces for the Columns page: each writer's Commons portrait where one exists (writer-photos.json, made by
// scripts/fetch-columnist-photos.ts), otherwise an initial. Never a stand-in picture.
import manifest from "./writer-photos.json";
import type {ColumnWriter} from "./writers";

export interface WriterPhoto {src:string;width:number;height:number;name:string;wikidata:string;file:string;sourcePage:string;license:string;licenseUrl:string|null;artist:string;retrievedAt:string}
export interface WriterFace {name:string;initial:string;photo:WriterPhoto|null;focus:string}

const PHOTOS=(manifest as {photos:Record<string,WriterPhoto>}).photos;

export function writerFaces(writer:ColumnWriter):WriterFace[]{
  return writer.people.map((person)=>({
    name:person.name,
    initial:person.name.trim().charAt(0).toUpperCase(),
    photo:person.wikidata?PHOTOS[person.wikidata]??null:null,
    focus:person.focus??"50% 30%",
  }));
}

/** Every photo the page can show, for its credits line. */
export function photoCredits(writers:readonly ColumnWriter[]):WriterPhoto[]{
  return writers.flatMap(writerFaces).flatMap((face)=>face.photo?[face.photo]:[]);
}
