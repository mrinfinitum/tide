// Covers for stories whose publisher supplied no image. They are abstract drawings, never pictures of the
// story, and the page labels them "Illustration". Each is fully determined by its key, which follows from the
// story's id, so the same story always gets the same cover and anyone can reproduce it.

const HUES=["#338ced","#e76624","#9887ef","#0aac23","#e24d8b"] as const;
const MOTIFS=["waves","rings","dots","bars","orbit"] as const;
export type CoverMotif=(typeof MOTIFS)[number];

/** A stable 32-bit hash of a string (FNV-1a). */
export function hash32(text:string):number{
  let hash=0x811c9dc5;
  for(let index=0;index<text.length;index++){hash^=text.charCodeAt(index);hash=Math.imul(hash,0x01000193)>>>0;}
  return hash>>>0;
}

/** The cover key for a story: pattern, color and the details of the drawing all follow from its id. */
export function coverKey(id:string):string{
  const seed=hash32(id);
  return `${seed%MOTIFS.length}${(Math.floor(seed/MOTIFS.length))%HUES.length}-${seed.toString(16).padStart(8,"0")}`;
}

export function parseCoverKey(key:string):{motif:CoverMotif;hue:string;seed:number}|null{
  const match=/^([0-4])([0-4])-([0-9a-f]{8})$/.exec(key);
  if(!match)return null;
  return {motif:MOTIFS[Number(match[1])],hue:HUES[Number(match[2])],seed:parseInt(match[3],16)};
}

/** A small seeded generator (mulberry32), so a key always draws the same picture. */
function random(seed:number){
  let state=seed>>>0;
  return ()=>{state=(state+0x6d2b79f5)>>>0;let t=state;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
}

const W=800,H=450;
const f=(value:number)=>Math.round(value*10)/10;

function motifShapes(motif:CoverMotif,hue:string,next:()=>number):string{
  const parts:string[]=[];
  switch(motif){
    case "waves":{
      const count=7+Math.floor(next()*5);
      for(let line=0;line<count;line++){
        const y=60+line*(H-100)/count,amp=12+next()*38,freq=1+next()*2.5,phase=next()*Math.PI*2;
        const points=Array.from({length:41},(_,i)=>{const x=i*W/40;return `${i?"L":"M"}${f(x)} ${f(y+Math.sin(phase+i/40*Math.PI*2*freq)*amp)}`;}).join(" ");
        parts.push(`<path d="${points}" fill="none" stroke="${hue}" stroke-width="${f(1.5+next()*2.5)}" stroke-opacity="${f(.25+next()*.6)}"/>`);
      }
      break;
    }
    case "rings":{
      const cx=W*(.25+next()*.5),cy=H*(.3+next()*.4);
      for(let ring=1;ring<=12;ring++)parts.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(ring*26+next()*10)}" fill="none" stroke="${hue}" stroke-width="${f(1+next()*3)}" stroke-opacity="${f(.15+(12-ring)/14)}" stroke-dasharray="${next()<.4?`${f(4+next()*20)} ${f(4+next()*14)}`:"none"}"/>`);
      break;
    }
    case "dots":{
      const step=34;
      for(let x=step/2;x<W;x+=step)for(let y=step/2;y<H;y+=step){
        const r=next()*next()*11;
        if(r>1.2)parts.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${hue}" fill-opacity="${f(.25+next()*.7)}"/>`);
      }
      break;
    }
    case "bars":{
      const count=16+Math.floor(next()*10),width=W/count;
      for(let bar=0;bar<count;bar++){
        const height=H*(.15+next()*.7);
        parts.push(`<rect x="${f(bar*width+3)}" y="${f(H-height)}" width="${f(width-6)}" height="${f(height)}" rx="4" fill="${hue}" fill-opacity="${f(.2+next()*.65)}"/>`);
      }
      break;
    }
    case "orbit":{
      const cx=W*(.35+next()*.3),cy=H*(.35+next()*.3);
      for(let path=0;path<6;path++){
        const rx=80+path*55+next()*20,ry=rx*(.35+next()*.2),angle=next()*180;
        parts.push(`<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}" transform="rotate(${f(angle)} ${f(cx)} ${f(cy)})" fill="none" stroke="${hue}" stroke-width="1.5" stroke-opacity="${f(.25+next()*.5)}"/>`);
        const t=next()*Math.PI*2;
        const px=cx+rx*Math.cos(t),py=cy+ry*Math.sin(t),rad=angle*Math.PI/180;
        const x=cx+(px-cx)*Math.cos(rad)-(py-cy)*Math.sin(rad),y=cy+(px-cx)*Math.sin(rad)+(py-cy)*Math.cos(rad);
        parts.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(4+next()*7)}" fill="${hue}"/>`);
      }
      parts.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(18+next()*16)}" fill="${hue}" fill-opacity=".9"/>`);
      break;
    }
  }
  return parts.join("");
}

/** The cover as an SVG document, or null for an invalid key. */
export function coverSvg(key:string):string|null{
  const parsed=parseCoverKey(key);
  if(!parsed)return null;
  const next=random(parsed.seed);
  const gx=f(next()*100),gy=f(next()*100);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Abstract illustration">`
    +`<defs><radialGradient id="g" cx="${gx}%" cy="${gy}%" r="85%"><stop offset="0" stop-color="${parsed.hue}" stop-opacity=".38"/><stop offset="1" stop-color="${parsed.hue}" stop-opacity="0"/></radialGradient></defs>`
    +`<rect width="${W}" height="${H}" fill="#101012"/><rect width="${W}" height="${H}" fill="url(#g)"/>`
    +motifShapes(parsed.motif,parsed.hue,next)
    +`</svg>`;
}
