import {describe,expect,it} from "vitest";
import {canonicalJson,parseContent,type ContentInput} from "./content";
import {SHA,still} from "./test-fixtures";

describe("parseContent",()=>{
  it("hashes the same content the same way whatever the key or platform order",()=>{
    const a=parseContent(still);
    const b=parseContent({aiLabel:true,media:still.media,captions:{x:still.captions.x,instagram:still.captions.instagram},plannedAt:"2027-01-05T18:00:00Z",platforms:["instagram","x"],placement:"feed",series:"2045"});
    expect(a.ok&&b.ok).toBe(true);
    if(a.ok&&b.ok){expect(a.hash).toBe(b.hash);expect(a.hash).toMatch(/^[0-9a-f]{64}$/);expect(a.content.plannedAt).toBe("2027-01-05T18:00:00.000Z");}
  });

  it("changes the hash when any approved detail changes",()=>{
    const base=parseContent(still);
    const variants:ContentInput[]=[
      {...still,captions:{...still.captions,x:"A quiet street in 2045."}},
      {...still,media:[{...still.media[0],sha256:"b".repeat(64)}]},
      {...still,media:[{...still.media[0],alt:"A street."}]},
      {...still,aiLabel:false},
      {...still,plannedAt:"2027-01-05T12:01:00-06:00"},
      {...still,platforms:["instagram"],captions:{instagram:still.captions.instagram}},
    ];
    for(const v of variants){const r=parseContent(v);expect(r.ok&&base.ok&&r.hash!==base.hash).toBe(true);}
  });

  it("treats Windows line endings as the same text",()=>{
    const a=parseContent({...still,captions:{...still.captions,instagram:"Line one\nLine two"}});
    const b=parseContent({...still,captions:{...still.captions,instagram:"Line one\r\nLine two"}});
    expect(a.ok&&b.ok&&a.hash===b.hash).toBe(true);
  });

  it("refuses structurally wrong drafts",()=>{
    const cases:[ContentInput,RegExp][]=[
      [{...still,captions:{instagram:"only one"}},/caption for X is missing/],
      [{...still,captions:{...still.captions,facebook:"extra"}},/not a target platform/],
      [{...still,platforms:["youtube"],captions:{youtube:""},youtubeTitle:"t"},/YouTube Short is one reel video/],
      [{...still,placement:"story"},/Stories are for Instagram and Facebook only/],
      [{...still,media:[{...still.media[0],sha256:"XYZ"}]},/sha256/],
      [{...still,plannedAt:"next tuesday"},/plannedAt/],
    ];
    for(const [input,message] of cases){const r=parseContent(input);expect(r.ok).toBe(false);if(!r.ok)expect(r.errors.join(" ")).toMatch(message);}
  });

  it("accepts a reel for Instagram, X and YouTube",()=>{
    const r=parseContent({series:"2045",placement:"reel",platforms:["instagram","x","youtube"],plannedAt:"2027-01-05T18:00:00-06:00",
      captions:{instagram:"Rain on a 2045 rooftop farm.",x:"Rain on a 2045 rooftop farm.",youtube:"Rain on a rooftop farm, imagined in 2045."},youtubeTitle:"Rooftop farm in the rain, 2045",
      media:[{sha256:SHA,mime:"video/mp4",width:1080,height:1920,durationMs:5200,alt:""}],aiLabel:true});
    expect(r.ok).toBe(true);
  });
});

describe("canonicalJson",()=>{
  it("sorts keys at every level and drops undefined",()=>{
    expect(canonicalJson({b:1,a:{d:[2,{z:1,y:undefined}],c:"x"}})).toBe('{"a":{"c":"x","d":[2,{"z":1}]},"b":1}');
  });
});
