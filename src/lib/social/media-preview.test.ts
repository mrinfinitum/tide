import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {describe,expect,it} from "vitest";
import {MAX_PREVIEW_BYTES,checkUpload} from "./media-preview";

// Fixtures (ffmpeg, 1 Jan 2027): a 1080×1350 JPEG, a 2.5-second 1080×1920 MP4, and from that MP4 a 540×960 preview
// clip and a 540×960 JPEG frame.
const fixture=(name:string)=>new Uint8Array(readFileSync(fileURLToPath(new URL(`./fixtures/${name}`,import.meta.url))));
const sha=(b:Uint8Array)=>createHash("sha256").update(b).digest("hex");
const still=fixture("still-1080x1350.jpg");
const reel=fixture("reel-1080x1920.mp4");
const clip=fixture("reel-preview-540x960.mp4");
const frame=fixture("reel-frame-540x960.jpg");
const FULL_REEL="b".repeat(64);
const reelInfo={mime:"video/mp4" as const,bytes:12_000_000,width:1080,height:1920,durationMs:2500};

describe("checkUpload: the exact file",()=>{
  it("reads a still's real type and size",()=>{
    const r=checkUpload(sha(still),still,{});
    expect(r).toEqual({ok:true,record:{sha256:sha(still),mime:"image/jpeg",bytes:still.length,width:1080,height:1350,durationMs:null,
      preview:{mime:"image/jpeg",bytes:still.length,sha256:sha(still)},exact:true}});
  });
  it("reads a small reel's duration",()=>{
    const r=checkUpload(sha(reel),reel,{});
    expect(r.ok&&r.record).toMatchObject({mime:"video/mp4",width:1080,height:1920,durationMs:2500,exact:true});
  });
  it("refuses declared values that differ from the file",()=>{
    const r=checkUpload(sha(still),still,{width:1080,height:1080});
    expect(r).toMatchObject({ok:false});
    expect(!r.ok&&r.error).toContain("height");
  });
});

describe("checkUpload: a preview of a larger file",()=>{
  it("accepts a clip with the full reel's shape and length, keeping the declared full-file values",()=>{
    const r=checkUpload(FULL_REEL,clip,reelInfo);
    expect(r).toEqual({ok:true,record:{sha256:FULL_REEL,...reelInfo,preview:{mime:"video/mp4",bytes:clip.length,sha256:sha(clip)},exact:false}});
  });
  it("accepts one frame as a reel's preview",()=>{
    const r=checkUpload(FULL_REEL,frame,reelInfo);
    expect(r.ok&&r.record).toMatchObject({exact:false,durationMs:2500,preview:{mime:"image/jpeg"}});
  });
  it("needs the full file's details",()=>{
    expect(checkUpload(FULL_REEL,clip,{})).toMatchObject({ok:false});
    expect(checkUpload(FULL_REEL,clip,{...reelInfo,durationMs:undefined})).toMatchObject({ok:false});
  });
  it("refuses a preview of a different shape",()=>{
    const r=checkUpload(FULL_REEL,clip,{...reelInfo,width:1080,height:1350});
    expect(!r.ok&&r.error).toContain("different shape");
  });
  it("refuses a clip of a different length",()=>{
    const r=checkUpload(FULL_REEL,clip,{...reelInfo,durationMs:8000});
    expect(!r.ok&&r.error).toContain("runs");
  });
  it("refuses a video as the preview of an image",()=>{
    const r=checkUpload(FULL_REEL,clip,{mime:"image/jpeg",bytes:5_000_000,width:1080,height:1920});
    expect(!r.ok&&r.error).toContain("must be an image");
  });
});

describe("checkUpload: bad uploads",()=>{
  it("refuses empty, unreadable, oversized uploads and a malformed hash",()=>{
    expect(checkUpload(FULL_REEL,new Uint8Array(),{})).toMatchObject({ok:false});
    expect(checkUpload(FULL_REEL,new TextEncoder().encode("not an image"),reelInfo)).toMatchObject({ok:false});
    expect(checkUpload(FULL_REEL,new Uint8Array(MAX_PREVIEW_BYTES+1),reelInfo)).toMatchObject({ok:false});
    expect(checkUpload("ABC",still,{})).toMatchObject({ok:false});
  });
});
