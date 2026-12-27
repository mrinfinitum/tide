import {describe,expect,it} from "vitest";
import data from "@/lib/frontier/entity-profiles.json";
import {galleryImageAllowed,isSexualizedContent} from "./sexual-content";
import {passesBlocklist} from "@/lib/future-feed/sources";

describe("sexualized content check",()=>{
  it("catches cosplay, lingerie, nudity and Grok's companion Ani",()=>{
    expect(isSexualizedContent("Japanese cosplayer Moe Iori dressed as the Grok companion 'Ani'")).toBe(true);
    expect(isSexualizedContent("Grok's Ani gets a new outfit")).toBe(true);
    expect(isSexualizedContent("Lolita-style AI girlfriend apps spread")).toBe(true);
    expect(isSexualizedContent(null,"Model in LINGERIE")).toBe(true);
    expect(isSexualizedContent("App can nudify photos")).toBe(true);
  });
  it("leaves ordinary stories alone",()=>{
    expect(isSexualizedContent("xAI releases Grok 4.8 with better coding scores")).toBe(false);
    expect(isSexualizedContent("Ani Petrosyan joins the board")).toBe(false);
    expect(isSexualizedContent("Visible to the naked eye: a comet in 2045")).toBe(false);
    expect(isSexualizedContent("Analysts expect companion robots by 2030")).toBe(false);
    expect(isSexualizedContent(null,undefined,"")).toBe(false);
  });
  it("lets Grok's gallery show only Grok itself",()=>{
    expect(galleryImageAllowed("grok",{caption:"Screenshot of Grok 3 output",file:"Grok chatbot example screenshot.webp"})).toBe(true);
    expect(galleryImageAllowed("grok",{caption:"An example of Grok's DeepSearch feature",file:"Grok-3 DeepSearch example.png"})).toBe(true);
    expect(galleryImageAllowed("grok",{caption:"A synthograph of a man using laptop created in Grok",file:"Man using laptop during sunset (Grok Aurora 2025).webp"})).toBe(false);
    expect(galleryImageAllowed("grok",{caption:"Japanese cosplayer dressed as the Grok companion 'Ani'",file:"伊織もえ202508.jpg"})).toBe(false);
    expect(galleryImageAllowed("elon-musk",{caption:"Musk at a conference",file:"Musk 2024.jpg"})).toBe(true);
  });
  it("passes every picture now stored in the galleries",()=>{
    const profiles=(data as unknown as {profiles:Record<string,{images:{caption:string;file:string}[]}>}).profiles;
    for(const [slug,profile] of Object.entries(profiles))for(const image of profile.images)expect(galleryImageAllowed(slug,image),`${slug}: ${image.file}`).toBe(true);
  });
  it("keeps such posts out of the 2045 feed",()=>{
    expect(passesBlocklist("Cosplay of a 2045 android")).toBe(false);
    expect(passesBlocklist("A city of 2045")).toBe(true);
  });
});
