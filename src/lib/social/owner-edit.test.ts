import {describe,expect,it} from "vitest";
import {parseContent,type Content} from "./content";
import {applyCopyEdits,copyEditsFromForm,copyField,isOwnerEdit,ownerEditNote} from "./owner-edit";
import {SHA,still} from "./test-fixtures";

function base():{content:Content;hash:string}{
  const parsed=parseContent(still);
  if(!parsed.ok)throw new Error(parsed.errors.join("; "));
  return parsed;
}

const reel={series:"2045" as const,placement:"reel" as const,platforms:["instagram" as const,"youtube" as const],plannedAt:"2027-01-05T18:00:00-06:00",
  captions:{instagram:"Tide in.",youtube:"Tide in."},youtubeTitle:"Tidal wall, 2045",aiLabel:true,
  media:[{sha256:SHA,mime:"video/mp4" as const,width:1080,height:1920,durationMs:8000,alt:""}]};

describe("owner copy edits",()=>{
  it("changes only the words, and the new copy gets a new hash",()=>{
    const {content,hash}=base();
    const result=applyCopyEdits(content,{captions:{instagram:"A quiet street, imagined in 2045."},alts:[undefined]});
    expect(result.ok).toBe(true);
    if(!result.ok)return;
    expect(result.hash).not.toBe(hash);
    expect(result.changed).toEqual(["Instagram caption"]);
    expect(result.content.captions.x).toBe(content.captions.x);
    expect(result.content.media).toEqual(content.media);
    expect(result.content.plannedAt).toBe(content.plannedAt);
    expect(result.content.platforms).toEqual(content.platforms);
  });

  it("leaves the hash alone when nothing changed",()=>{
    const {content,hash}=base();
    const result=applyCopyEdits(content,{captions:{...content.captions},alts:content.media.map((m)=>m.alt)});
    expect(result).toMatchObject({ok:true,hash,changed:[]});
  });

  it("treats Windows line endings as the same words",()=>{
    const {content,hash}=base();
    const result=applyCopyEdits({...content,captions:{...content.captions,x:"Line one\nLine two"}},{captions:{x:"Line one\r\nLine two"},alts:[]});
    expect(result.ok&&result.changed).toEqual([]);
    expect(result.ok&&result.hash).not.toBe(hash);
  });

  it("edits alt text and the YouTube title, and names each change",()=>{
    const parsed=parseContent(reel);
    if(!parsed.ok)throw new Error(parsed.errors.join("; "));
    const result=applyCopyEdits(parsed.content,{captions:{},youtubeTitle:" The tidal wall, 2045 ",alts:[undefined]});
    expect(result.ok&&result.content.youtubeTitle).toBe("The tidal wall, 2045");
    expect(result.ok&&result.changed).toEqual(["YouTube title"]);
    const {content}=base();
    const alt=applyCopyEdits(content,{captions:{},alts:["A street with a robot."]});
    expect(alt.ok&&alt.changed).toEqual(["alt text"]);
  });

  it("refuses copy the schema refuses",()=>{
    const {content}=base();
    const tooLong=applyCopyEdits(content,{captions:{instagram:"x".repeat(2201)},alts:[]});
    expect(tooLong.ok).toBe(false);
    const parsed=parseContent(reel);
    if(!parsed.ok)throw new Error("fixture");
    expect(applyCopyEdits(parsed.content,{captions:{},youtubeTitle:"   ",alts:[]}).ok).toBe(false);
  });

  it("ignores captions for platforms the post is not on",()=>{
    const {content}=base();
    const result=applyCopyEdits(content,{captions:{facebook:"Sneaked in"},alts:[]});
    expect(result.ok&&result.content.captions).toEqual(content.captions);
  });

  it("reads the form, keeping any field it does not find",()=>{
    const {content}=base();
    const form=new FormData();
    form.set(copyField.caption("x"),"New X copy");
    form.set(copyField.caption("facebook"),"Not a target");
    const edits=copyEditsFromForm(form,content);
    expect(edits.captions).toEqual({x:"New X copy"});
    expect(edits.alts).toEqual([undefined]);
    expect(edits.youtubeTitle).toBeUndefined();
  });

  it("marks the owner's versions by their note",()=>{
    const note=ownerEditNote(["Instagram caption","alt text"],2);
    expect(note).toBe("Edited by the owner in the review app from v2: Instagram caption, alt text.");
    expect(isOwnerEdit(note)).toBe(true);
    expect(isOwnerEdit("Shortened the caption")).toBe(false);
    expect(isOwnerEdit(null)).toBe(false);
  });
});
