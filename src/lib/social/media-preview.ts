import {createHash} from "node:crypto";
import type {MediaType} from "./content";
import {probeMedia} from "./media-probe";

// Checks a media upload before it is stored. Files are stored in the database, so each upload is kept small:
//   - exact: the upload IS the file that will be posted (its SHA-256 matches). Stills always fit. The server reads the
//     real type, width, height and duration from the bytes.
//   - preview: a smaller copy of a file too large to send, in practice a reel. The upload is a light clip or one frame,
//     and the draft's sha256 names the full-size file. The server cannot read the full file, so its type, size and
//     duration are as declared, and the preview must match its shape (and, for a clip, its length). The posting check
//     (scripts/social-check.ts) still refuses any file whose SHA-256 differs from the approved one.

/** Largest upload. Vercel refuses request bodies over 4.5 MB, and a still or a preview clip is well under this. */
export const MAX_PREVIEW_BYTES=3*1024*1024;
const ASPECT_TOLERANCE=0.01;
const DURATION_TOLERANCE_MS=500;

export interface Declared{mime?:MediaType;bytes?:number;width?:number;height?:number;durationMs?:number|null}
export interface MediaRecord{
  sha256:string;mime:MediaType;bytes:number;width:number;height:number;durationMs:number|null;
  preview:{mime:MediaType;bytes:number;sha256:string};exact:boolean;
}
export type UploadCheck={ok:true;record:MediaRecord}|{ok:false;error:string};

const sha256Of=(bytes:Uint8Array)=>createHash("sha256").update(bytes).digest("hex");
const positiveInt=(n:unknown):n is number=>typeof n==="number"&&Number.isInteger(n)&&n>0;

export function checkUpload(sha256:string,body:Uint8Array,declared:Declared):UploadCheck{
  if(!/^[0-9a-f]{64}$/.test(sha256))return {ok:false,error:"sha256 must be 64 lowercase hex characters."};
  if(!body.length)return {ok:false,error:"The upload is empty."};
  if(body.length>MAX_PREVIEW_BYTES)return {ok:false,error:`The upload is ${body.length} bytes. The limit is ${MAX_PREVIEW_BYTES}: send a smaller preview copy.`};
  const probe=probeMedia(body);
  if(!probe)return {ok:false,error:"The upload is not a readable JPEG, PNG or MP4."};
  if(probe.mime==="video/mp4"&&!probe.durationMs)return {ok:false,error:"The video's duration could not be read."};
  const previewSha=sha256Of(body);
  const preview={mime:probe.mime,bytes:body.length,sha256:previewSha};

  if(previewSha===sha256){
    const actual={mime:probe.mime,bytes:body.length,width:probe.width,height:probe.height,durationMs:probe.durationMs};
    const wrong=(Object.keys(actual) as (keyof typeof actual)[]).filter((k)=>declared[k]!==undefined&&declared[k]!==actual[k]);
    if(wrong.length)return {ok:false,error:`The file's own ${wrong.join(", ")} differ from what was sent: it is ${describe(actual)}.`};
    return {ok:true,record:{sha256,...actual,preview,exact:true}};
  }

  const {mime,bytes,width,height}=declared;
  const durationMs=declared.durationMs??null;
  if(!mime||!positiveInt(bytes)||!positiveInt(width)||!positiveInt(height))
    return {ok:false,error:"The upload's SHA-256 is not the sha256 sent, so it is treated as a preview. Send the full file's mime, bytes, width and height too (and durationMs for a video), or send the full file itself."};
  if(mime==="video/mp4"&&!positiveInt(durationMs))return {ok:false,error:"Send the full video's durationMs."};
  if(mime!=="video/mp4"&&durationMs!==null)return {ok:false,error:"An image has no duration."};
  if(mime!=="video/mp4"&&probe.mime==="video/mp4")return {ok:false,error:"The preview of an image must be an image."};
  const ratio=width/height,previewRatio=probe.width/probe.height;
  if(Math.abs(previewRatio-ratio)/ratio>ASPECT_TOLERANCE)
    return {ok:false,error:`The preview is ${probe.width}×${probe.height}, a different shape from the full file's ${width}×${height}.`};
  if(probe.mime==="video/mp4"&&Math.abs(probe.durationMs!-durationMs!)>DURATION_TOLERANCE_MS)
    return {ok:false,error:`The preview clip runs ${probe.durationMs} ms, not the full video's ${durationMs} ms.`};
  return {ok:true,record:{sha256,mime,bytes,width,height,durationMs,preview,exact:false}};
}

function describe(m:{mime:string;bytes:number;width:number;height:number;durationMs:number|null}){
  return `${m.mime}, ${m.bytes} bytes, ${m.width}×${m.height}${m.durationMs?`, ${m.durationMs} ms`:""}`;
}
