/** The one width stored pictures are also sent at: twice the widest tile in the queue, for sharp screens. */
export const THUMB_WIDTH=480;

/** The most of a clip sent for a request that names no end ("bytes=0-"). Browsers open every video that way, then ask
 *  for more as they need it, so a tile that only shows the first frame doesn't cost the whole clip. */
export const CLIP_CHUNK=256*1024;

/** The bytes to send for a Range header, both ends included. null: no usable range, send everything. */
export function byteRange(header:string|null,total:number,clip:boolean):{start:number;end:number}|"unsatisfiable"|null{
  const m=/^bytes=(\d*)-(\d*)$/.exec(header?.trim()??"");
  if(!m||(!m[1]&&!m[2]))return null;
  const start=m[1]?Number(m[1]):Math.max(0,total-Number(m[2]));
  const asked=m[1]&&m[2]?Number(m[2]):total-1;
  const end=Math.min(asked,total-1,clip&&m[1]&&!m[2]?start+CLIP_CHUNK-1:Infinity);
  return start>end||start>=total?"unsatisfiable":{start,end};
}
