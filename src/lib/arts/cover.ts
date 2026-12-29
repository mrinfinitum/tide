// Cover patterns for the Arts page's tool cards: abstract art drawn by this site from each tool's key, so a card has a
// picture without showing anything made with the tool. The same key always draws the same cover. Pure: no network.

import type {ArtsKind} from "./tools";

/** A small seeded generator (mulberry32) so a tool's cover never changes between renders or between server and browser. */
export function seeded(key:string):()=>number{
  let h=2166136261;
  for(const char of key){h^=char.charCodeAt(0);h=Math.imul(h,16777619);}
  let a=h>>>0;
  return ()=>{a=(a+0x6d2b79f5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
}

const r1=(n:number)=>Math.round(n*10)/10;
/** Hues kept between blue and magenta: clear of the site's teal (verified), amber (scenario) and rust (risk). */
const hueIn=(rand:()=>number)=>Math.round(200+rand()*140);
const clampHue=(hue:number)=>Math.min(340,Math.max(200,hue));

export interface Orb{x:number;y:number;r:number;hue:number;opacity:number}
export interface Frame{hue:number;shift:number}
export interface Cover{
  kind:ArtsKind;
  /** The cover's base hue, 200–340. */
  hue:number;
  orbs:Orb[];
  frames:Frame[];
  /** Waveform bar heights, 0–1. */
  bars:number[];
  /** A timecode for the video strip, as mm:ss:ff. */
  timecode:string;
}

/** The cover for a tool, in a 320×180 frame. Image tools get light orbs, video tools a film strip, music and voice a waveform. */
export function toolCover(key:string,kind:ArtsKind):Cover{
  const rand=seeded(key);
  const hue=hueIn(rand);
  const orbs=Array.from({length:4},(_,i)=>({x:r1(30+rand()*260),y:r1(20+rand()*140),r:r1(50+rand()*(i===0?90:60)),hue:clampHue(hue+Math.round((rand()-.5)*80)),opacity:r1(.35+rand()*.45)}));
  const frames=Array.from({length:5},(_,i)=>({hue:clampHue(hue+(hue>270?-1:1)*i*Math.round(6+rand()*10)),shift:r1(i*(12+rand()*10))}));
  let level=.4;
  const bars=Array.from({length:44},()=>{level=Math.min(1,Math.max(.08,level+(rand()-.5)*.45));return r1(level);});
  const timecode=`0${Math.floor(rand()*6)}:${String(Math.floor(rand()*60)).padStart(2,"0")}:${String(Math.floor(rand()*24)).padStart(2,"0")}`;
  return {kind,hue,orbs,frames,bars,timecode};
}
