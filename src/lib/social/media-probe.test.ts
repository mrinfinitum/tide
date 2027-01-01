import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {describe,expect,it} from "vitest";
import {probeMedia} from "./media-probe";

// Fixtures are tiny black frames made with ffmpeg (1 Jan 2027): a 1080×1350 JPEG and PNG, a 2.5-second 1080×1920
// H.264 MP4, and the same MP4 with a 90° display rotation.
const fixture=(name:string)=>new Uint8Array(readFileSync(fileURLToPath(new URL(`./fixtures/${name}`,import.meta.url))));

describe("probeMedia",()=>{
  it("reads JPEG size",()=>{
    expect(probeMedia(fixture("still-1080x1350.jpg"))).toEqual({mime:"image/jpeg",width:1080,height:1350,durationMs:null});
  });
  it("reads PNG size",()=>{
    expect(probeMedia(fixture("still-1080x1350.png"))).toEqual({mime:"image/png",width:1080,height:1350,durationMs:null});
  });
  it("reads MP4 size and duration",()=>{
    expect(probeMedia(fixture("reel-1080x1920.mp4"))).toEqual({mime:"video/mp4",width:1080,height:1920,durationMs:2500});
  });
  it("reports a rotated MP4 at its shown size",()=>{
    expect(probeMedia(fixture("reel-rotated.mp4"))).toEqual({mime:"video/mp4",width:1920,height:1080,durationMs:2500});
  });
  it("refuses other files",()=>{
    expect(probeMedia(new TextEncoder().encode("GIF89a not supported"))).toBeNull();
    expect(probeMedia(new Uint8Array([0xff,0xd8,0xff]))).toBeNull();
  });
});
