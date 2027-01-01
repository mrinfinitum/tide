import type {MediaType} from "./content";

// Reads a file's real type, width, height and (for video) duration from its bytes, so the size the review page shows
// and the rules check is the file's own, not what the uploader claimed. JPEG, PNG and MP4 (ISO base media) only.

export interface Probe{mime:MediaType;width:number;height:number;durationMs:number|null}

export function probeMedia(bytes:Uint8Array):Probe|null{
  if(bytes.length>=3&&bytes[0]===0xff&&bytes[1]===0xd8&&bytes[2]===0xff)return probeJpeg(bytes);
  if(bytes.length>=24&&[0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a].every((b,i)=>bytes[i]===b))return probePng(bytes);
  if(bytes.length>=12&&ascii(bytes,4,4)==="ftyp")return probeMp4(bytes);
  return null;
}

const view=(bytes:Uint8Array)=>new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
const ascii=(bytes:Uint8Array,at:number,length:number)=>String.fromCharCode(...bytes.subarray(at,at+length));

function probePng(bytes:Uint8Array):Probe|null{
  if(ascii(bytes,12,4)!=="IHDR")return null;
  const v=view(bytes);
  return {mime:"image/png",width:v.getUint32(16),height:v.getUint32(20),durationMs:null};
}

const SOF=new Set([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf]);
function probeJpeg(bytes:Uint8Array):Probe|null{
  const v=view(bytes);
  let at=2;
  while(at+4<=bytes.length){
    if(bytes[at]!==0xff){at++;continue;}
    const marker=bytes[at+1];
    if(marker===0xff){at++;continue;}
    if(marker===0xd8||marker===0x01||(marker>=0xd0&&marker<=0xd7)){at+=2;continue;}
    if(marker===0xd9||marker===0xda)return null;
    const length=v.getUint16(at+2);
    if(SOF.has(marker)){
      if(at+9>bytes.length)return null;
      return {mime:"image/jpeg",height:v.getUint16(at+5),width:v.getUint16(at+7),durationMs:null};
    }
    at+=2+length;
  }
  return null;
}

interface Box{type:string;start:number;end:number}
function boxes(bytes:Uint8Array,start:number,end:number):Box[]{
  const v=view(bytes);
  const found:Box[]=[];
  let at=start;
  while(at+8<=end){
    let size=v.getUint32(at),header=8;
    const type=ascii(bytes,at+4,4);
    if(size===1){
      if(at+16>end)break;
      size=Number(v.getBigUint64(at+8));header=16;
    }else if(size===0)size=end-at;
    if(size<header||at+size>end)break;
    found.push({type,start:at+header,end:at+size});
    at+=size;
  }
  return found;
}
const child=(bytes:Uint8Array,box:Box,type:string)=>boxes(bytes,box.start,box.end).find((b)=>b.type===type);

function probeMp4(bytes:Uint8Array):Probe|null{
  const v=view(bytes);
  const moov=boxes(bytes,0,bytes.length).find((b)=>b.type==="moov");
  if(!moov)return null;
  const mvhd=child(bytes,moov,"mvhd");
  let durationMs:number|null=null;
  if(mvhd){
    const version=bytes[mvhd.start];
    const timescale=v.getUint32(mvhd.start+(version===1?20:12));
    const duration=version===1?Number(v.getBigUint64(mvhd.start+24)):v.getUint32(mvhd.start+16);
    if(timescale>0&&duration>0)durationMs=Math.round(duration*1000/timescale);
  }
  for(const trak of boxes(bytes,moov.start,moov.end).filter((b)=>b.type==="trak")){
    const mdia=child(bytes,trak,"mdia");
    const hdlr=mdia&&child(bytes,mdia,"hdlr");
    if(!hdlr||ascii(bytes,hdlr.start+8,4)!=="vide")continue;
    const tkhd=child(bytes,trak,"tkhd");
    if(!tkhd)continue;
    const version=bytes[tkhd.start];
    const matrixAt=tkhd.start+(version===1?52:40);
    const width=Math.round(v.getUint32(matrixAt+36)/65536),height=Math.round(v.getUint32(matrixAt+40)/65536);
    // A 90° or 270° rotation in the track matrix means players show it turned: report the shown size.
    const turned=v.getInt32(matrixAt)===0&&v.getInt32(matrixAt+4)!==0;
    if(!width||!height)continue;
    return {mime:"video/mp4",width:turned?height:width,height:turned?width:height,durationMs};
  }
  return null;
}
