import {describe,expect,it} from "vitest";
import {parseContent,type Content,type ContentInput} from "./content";
import {centralParts,checkContent,xLink} from "./rules";
import {SHA,still} from "./test-fixtures";

const BEFORE=new Date("2027-01-01T00:00:00Z");
function parsed(input:ContentInput):Content{
  const r=parseContent(input);
  if(!r.ok)throw new Error(r.errors.join("; "));
  return r.content;
}
const rules=(input:ContentInput,now=BEFORE)=>checkContent(parsed(input),now).map((f)=>f.rule);

describe("checkContent",()=>{
  it("passes a clean 2045 still planned for noon Central",()=>{
    expect(checkContent(parsed(still),BEFORE)).toEqual([]);
  });

  it("flags hashtags but not ampersands or URL fragments",()=>{
    expect(rules({...still,captions:{...still.captions,x:"Cities in 2045 #AI"}})).toContain("no-hashtags");
    expect(rules({...still,captions:{...still.captions,x:"Rooftop rain #2045"}})).toContain("no-hashtags");
    expect(rules({...still,captions:{...still.captions,x:"Q&A # and a.b#c"}})).not.toContain("no-hashtags");
  });

  it("flags URLs in Instagram captions only",()=>{
    expect(rules({...still,captions:{...still.captions,instagram:"Read more at frontierdrift.org/news"}})).toContain("no-instagram-urls");
    expect(rules({...still,captions:{...still.captions,x:"Read more at https://frontierdrift.org/news"}})).not.toContain("no-instagram-urls");
    expect(rules({...still,captions:{...still.captions,instagram:"It grew 3.5 times. Link in bio."}})).not.toContain("no-instagram-urls");
  });

  it("flags British spelling and names the American form",()=>{
    const flags=checkContent(parsed({...still,captions:{...still.captions,x:"The colour of the city centre."}}),BEFORE);
    const flag=flags.find((f)=>f.rule==="american-spelling");
    expect(flag?.message).toContain('"colour" (use "color")');
    expect(flag?.message).toContain('"centre" (use "center")');
  });

  it("flags AI wording in captions and alt text",()=>{
    expect(rules({...still,captions:{...still.captions,x:"An AI-generated street."}})).toContain("no-ai-wording");
    expect(rules({...still,media:[{...still.media[0],alt:"Midjourney render of a street."}]})).toContain("no-ai-wording");
  });

  it("flags non-vertical and wrong-ratio images",()=>{
    expect(rules({...still,media:[{...still.media[0],width:1080,height:1080}]})).toContain("vertical-only");
    expect(rules({...still,media:[{...still.media[0],width:1080,height:1920}]})).toContain("aspect");
    expect(rules({...still,media:[{...still.media[0],width:2160,height:2700}]})).toEqual(["size"]);
  });

  it("flags 2045 photos and video on Facebook",()=>{
    const fb={...still,platforms:[...still.platforms,"facebook"] as ContentInput["platforms"],captions:{...still.captions,facebook:still.captions.instagram}};
    expect(rules(fb)).toContain("facebook-2045");
    expect(rules({...fb,series:"news",sources:[{title:"t",publisher:"p",url:"https://example.com/a",publishedAt:"2027-01-01"}]})).not.toContain("facebook-2045");
  });

  it("flags a missing AI label on 2045 images",()=>{
    expect(rules({...still,aiLabel:false})).toContain("ai-label");
  });

  it("needs sources on news",()=>{
    expect(rules({...still,series:"news",aiLabel:false,plannedAt:"2027-01-05T09:00:00-06:00"})).toEqual(["sources"]);
  });

  it("checks cadence in Central time across daylight saving",()=>{
    expect(rules({...still,plannedAt:"2027-07-06T12:00:00-05:00"})).not.toContain("cadence");
    expect(rules({...still,plannedAt:"2027-07-06T12:00:00-06:00"})).toContain("cadence");
  });

  it("asks for sources when the text has figures, but not for a bare year",()=>{
    expect(rules({...still,captions:{...still.captions,x:"By 2045, 40% of trips are driverless."}})).toContain("sources");
    expect(rules({...still,captions:{...still.captions,x:"Rush hour in 2045."}})).not.toContain("sources");
  });

  it("flags a planned time that has passed",()=>{
    expect(rules(still,new Date("2027-02-01T00:00:00Z"))).toContain("planned-time");
  });

  it("flags X posts over 280 characters",()=>{
    expect(rules({...still,captions:{...still.captions,x:"a ".repeat(141)}})).toContain("x-length");
    expect(rules({...still,captions:{...still.captions,x:"a".repeat(280)}})).not.toContain("x-length");
  });

  it("keeps each caption within its platform's best-practice length, counting spaces and line breaks",()=>{
    const at=(n:number)=>"a b\n".repeat(Math.ceil(n/4)).slice(0,n);
    expect(at(126)).toHaveLength(126);
    const fb:ContentInput={...still,series:"news",platforms:["instagram","facebook"],captions:{instagram:at(125),facebook:at(125)},
      sources:[{title:"t",publisher:"p",url:"https://example.com/a",publishedAt:"2027-01-01"}]};
    expect(rules(fb)).not.toContain("instagram-length");
    expect(rules(fb)).not.toContain("facebook-length");
    const over=rules({...fb,captions:{instagram:at(126),facebook:at(126)}});
    expect(over).toContain("instagram-length");
    expect(over).toContain("facebook-length");
    const flag=checkContent(parsed({...fb,captions:{instagram:at(354),facebook:at(12)}})).find((f)=>f.rule==="instagram-length");
    expect(flag).toEqual({level:"problem",rule:"instagram-length",message:"The Instagram caption is 354 characters. Keep it within 125 (Meta's primary-text spec)."});
  });

  it("counts an emoji as one character",()=>{
    expect(rules({...still,captions:{...still.captions,instagram:"\u{1F30A}".repeat(125)}})).not.toContain("instagram-length");
  });

  it("caps the YouTube description at 280",()=>{
    const short:ContentInput={series:"2045",placement:"reel",platforms:["youtube"],plannedAt:"2027-01-05T18:00:00-06:00",youtubeTitle:"Tidal wall, 2045",
      captions:{youtube:"a".repeat(280)},aiLabel:true,media:[{sha256:"a".repeat(64),mime:"video/mp4",width:1080,height:1920,durationMs:8000,alt:""}]};
    expect(rules(short)).not.toContain("youtube-description-length");
    expect(rules({...short,captions:{youtube:"a".repeat(281)}})).toContain("youtube-description-length");
  });

  it("flags links and bare web addresses in X posts, and nothing that only looks like one",()=>{
    for(const text of ["Source: Nippon.com, Jul 2026.","See https://a.example/x","frontierdrift.org/2045 now","Read www.nasa.gov.","Built with x.ai","Bitly: bit.ly/3x"])expect(xLink(text),text).not.toBeNull();
    for(const text of ["Made in the U.S. at 9 a.m. Central.","A 1.3 GWh battery for $4.75 billion, up 2.5%.","Node.js runs it.","Done.Then more","Washington, D.C. in 2045","Write to us, e.g. today."])expect(xLink(text),text).toBeNull();
    expect(rules({...still,captions:{...still.captions,x:"Source: Nippon.com, Jul 2026."}})).toContain("no-x-links");
    expect(rules(still)).not.toContain("no-x-links");
  });

  it("checks reels are 9:16 and labeled",()=>{
    const reel:ContentInput={series:"2045",placement:"reel",platforms:["instagram"],plannedAt:"2027-01-05T18:00:00-06:00",captions:{instagram:"Rain on a rooftop farm."},
      media:[{sha256:SHA,mime:"video/mp4",width:1080,height:1920,durationMs:5000,alt:""}],aiLabel:true};
    expect(rules(reel)).toEqual([]);
    expect(rules({...reel,media:[{...reel.media[0],width:1080,height:1350}]})).toContain("aspect");
    expect(rules({...reel,aiLabel:false})).toContain("ai-label");
  });

  it("lists problems before checks",()=>{
    const flags=checkContent(parsed({...still,aiLabel:false,plannedAt:"2027-01-05T13:00:00-06:00"}),BEFORE);
    expect(flags.map((f)=>f.level)).toEqual(["problem","check"]);
  });
});

describe("centralParts",()=>{
  it("reads the weekday and time in Chicago",()=>{
    expect(centralParts("2027-01-05T15:00:00Z")).toEqual({weekday:2,hour:9,minute:0});
  });
});
