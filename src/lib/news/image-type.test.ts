import {describe,expect,it} from "vitest";
import {ACCEPTED_LABEL,rasterImageType} from "./image-type";

const bytes=(...parts:(number[]|string)[])=>new Uint8Array(parts.flatMap((part)=>typeof part==="string"?[...part].map((char)=>char.charCodeAt(0)):part));

describe("rasterImageType",()=>{
  it("recognises each raster format by its signature",()=>{
    expect(rasterImageType(bytes([0xff,0xd8,0xff,0xe0]))).toBe("image/jpeg");
    expect(rasterImageType(bytes([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a,0]))).toBe("image/png");
    expect(rasterImageType(bytes("GIF89a",[1,2]))).toBe("image/gif");
    expect(rasterImageType(bytes("RIFF",[0,0,0,0],"WEBPVP8 "))).toBe("image/webp");
    expect(rasterImageType(bytes([0,0,0,0x1c],"ftypavif"))).toBe("image/avif");
  });
  it("refuses SVG, HTML and anything short or unknown",()=>{
    expect(rasterImageType(bytes("<svg xmlns"))).toBeNull();
    expect(rasterImageType(bytes("<!DOCTYPE html>"))).toBeNull();
    expect(rasterImageType(bytes("RIFF",[0,0,0,0],"WAVE"))).toBeNull();
    expect(rasterImageType(new Uint8Array())).toBeNull();
  });
  it("accepts image labels and generic binary ones, nothing else",()=>{
    for(const label of ["image/webp","application/octet-stream","binary/octet-stream",""])expect(ACCEPTED_LABEL.test(label)).toBe(true);
    for(const label of ["image/svg+xml","text/html","application/json"])expect(ACCEPTED_LABEL.test(label)).toBe(false);
  });
});
