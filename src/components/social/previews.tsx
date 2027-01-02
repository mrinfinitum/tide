import type {Content,Platform} from "@/lib/social/content";
import type {StoredMedia} from "@/lib/social/store";
import {copyField} from "@/lib/social/owner-edit-fields";
import {THUMB_WIDTH} from "@/lib/social/media-range";
import {LENGTH_LIMITS,characters} from "@/lib/social/rules";
import {EditableText} from "./editable-text";

// Approximate previews of how one version will look on each platform: the stored file at its real shape, with the
// caption and labels each platform shows. They are plain frames, not copies of the apps, and say so on the page.
// A still is the exact file. A reel may be a lighter preview clip or a single frame, marked as such.
// With editForm (the id of the card's Accept form), each caption and the YouTube title are edited in place.

const HANDLES:Record<Platform,string>={instagram:"frontier.drift",x:"@frontier_drift",facebook:"Frontier Drift",youtube:"@FrontierDrift"};
export const CAPTION_MAX:Record<Platform,number>={instagram:2200,x:4000,facebook:5000,youtube:5000};
export const mediaSrc=(sha256:string)=>`/api/social/media/${sha256}`;
/** A small copy for a thumbnail. Only for pictures: a clip is sent as it is. */
export const thumbSrc=(sha256:string)=>`${mediaSrc(sha256)}?w=${THUMB_WIDTH}`;

type MediaMap=Record<string,StoredMedia>;

function Media({content,media,index=0,className=""}:{content:Content;media:MediaMap;index?:number;className?:string}){
  const m=content.media[index];
  const stored=media[m.sha256];
  const ratio=`${m.width} / ${m.height}`;
  if(!stored)return <div className={`grid place-items-center bg-[var(--line)] text-sm text-muted ${className}`} style={{aspectRatio:ratio}}>File not uploaded</div>;
  const frameOnly=m.mime==="video/mp4"&&stored.preview.mime!=="video/mp4";
  const badge=stored.exact?null:frameOnly?"Still frame from the reel":"Preview copy";
  const shown=stored.preview.mime==="video/mp4"
    ?<video src={mediaSrc(m.sha256)} controls playsInline muted loop preload="metadata" className={`block w-full bg-black object-cover ${className}`} style={{aspectRatio:ratio}}/>
    // eslint-disable-next-line @next/next/no-img-element -- private draft file served from the database, shown at its true shape
    :<img src={mediaSrc(m.sha256)} alt={m.alt||"Frame from the video"} width={m.width} height={m.height} className={`block h-auto w-full bg-[var(--line)] object-cover ${className}`} style={{aspectRatio:ratio}}/>;
  if(!badge)return shown;
  return <div className="relative">{shown}<span className="mono pointer-events-none absolute left-2 top-2 rounded bg-black/70 px-1.5 py-0.5 text-[11px] text-white">{badge}</span></div>;
}

function Slides({content,media}:{content:Content;media:MediaMap}){
  if(content.media.length===1)return <Media content={content} media={media}/>;
  return <div className="flex snap-x snap-mandatory gap-1 overflow-x-auto" aria-label={`${content.media.length} slides`}>
    {content.media.map((m,i)=><div key={`${m.sha256}-${i}`} className="w-full shrink-0 snap-start"><Media content={content} media={media} index={i}/><p className="meta mt-1 text-center">Slide {i+1} of {content.media.length}</p></div>)}
  </div>;
}

function Frame({platform,children,label}:{platform:Platform;children:React.ReactNode;label:string}){
  return <figure className="overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--paper,transparent)]">
    <figcaption className="flex items-center justify-between gap-2 border-b border-[var(--line)] px-3 py-2">
      <span className="text-[13px] font-medium">{label}</span><span className="meta">{HANDLES[platform]}</span>
    </figcaption>
    {children}
  </figure>;
}

/** The best-practice length for a caption or the YouTube title (owner rule, 2 Jan 2027). */
const best=(field:Platform|"youtubeTitle")=>LENGTH_LIMITS.find((l)=>l.field===field)!.max;

const CAPTION_TEXT="px-3 py-2.5 text-[14px] leading-6";
function Caption({text,platform,editForm,countNote}:{text:string;platform:Platform;editForm?:string;countNote?:string}){
  const count=best(platform);
  if(editForm)return <div className="p-1"><EditableText form={editForm} name={copyField.caption(platform)} defaultValue={text} maxLength={CAPTION_MAX[platform]} label={`${platform==="x"?"X":platform[0].toUpperCase()+platform.slice(1)} caption`} className={CAPTION_TEXT} count={count} countNote={countNote}/></div>;
  return <><p className={`whitespace-pre-wrap ${CAPTION_TEXT}`}>{text||<span className="text-muted">(no caption)</span>}</p>
    <p className={`meta px-3 pb-2.5 pt-1 ${characters(text)>count?"!text-rust":""}`}>{characters(text)}/{count} characters{characters(text)>count?" (too long)":""}{countNote}</p></>;
}
const AiTag=({text}:{text:string})=><p className="px-3 pt-2 text-[12px] text-muted">{text}</p>;

export function PlatformPreview({platform,content,media,editForm}:{platform:Platform;content:Content;media:MediaMap;editForm?:string}){
  const caption=content.captions[platform]??"";
  const story=content.placement==="story";
  if(platform==="instagram")return <Frame platform="instagram" label={story?"Instagram story":content.placement==="reel"?"Instagram reel":"Instagram post"}>
    {content.aiLabel&&<AiTag text="AI info (label set by hand)"/>}
    <Slides content={content} media={media}/>{!story&&<Caption text={caption} platform="instagram" editForm={editForm}/>}
  </Frame>;
  if(platform==="facebook")return <Frame platform="facebook" label={story?"Facebook story":"Facebook post"}>
    {!story&&<Caption text={caption} platform="facebook" editForm={editForm}/>}<Slides content={content} media={media}/>
    {content.aiLabel&&<AiTag text="AI label: Business Suite has no option for one"/>}
  </Frame>;
  if(platform==="x")return <Frame platform="x" label="X post">
    <Caption text={caption} platform="x" editForm={editForm} countNote={content.aiLabel?" · Made with AI (set by hand)":""}/>
    <div className={content.media.length>1?"grid grid-cols-2 gap-0.5":""}>{content.media.slice(0,4).map((m,i)=><Media key={`${m.sha256}-${i}`} content={content} media={media} index={i}/>)}</div>
    {content.media.length>4&&<p className="meta px-3 py-2">Slides 5 to {content.media.length} go in a reply.</p>}
  </Frame>;
  return <Frame platform="youtube" label="YouTube Short">
    <Media content={content} media={media}/>
    {editForm?<div className="px-1 pt-1.5"><EditableText form={editForm} name={copyField.youtubeTitle} defaultValue={content.youtubeTitle??""} maxLength={100} label="YouTube title" single className="px-2 py-1 text-[15px] font-medium" count={best("youtubeTitle")}/></div>
      :<><p className="px-3 pt-2.5 text-[15px] font-medium">{content.youtubeTitle}</p><p className="meta px-3 pt-0.5">{characters(content.youtubeTitle??"")}/{best("youtubeTitle")} characters</p></>}
    <Caption text={caption} platform="youtube" editForm={editForm}/>
    {content.aiLabel&&<AiTag text="Altered or synthetic content: yes (set in YouTube Studio)"/>}
  </Frame>;
}
