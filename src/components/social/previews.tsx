import type {Content,Platform} from "@/lib/social/content";

// Approximate previews of how one version will look on each platform: the real file at its real shape, with the
// caption and labels each platform shows. They are plain frames, not copies of the apps, and say so on the page.

const HANDLES:Record<Platform,string>={instagram:"frontier.drift",x:"@frontier_drift",facebook:"Frontier Drift",youtube:"@FrontierDrift"};
export const mediaSrc=(sha256:string)=>`/api/social/media/${sha256}`;

function Media({content,index=0,className=""}:{content:Content;index?:number;className?:string}){
  const m=content.media[index];
  const ratio=`${m.width} / ${m.height}`;
  if(m.mime==="video/mp4")return <video src={mediaSrc(m.sha256)} controls playsInline muted loop preload="metadata" className={`block w-full bg-black object-cover ${className}`} style={{aspectRatio:ratio}}/>;
  // eslint-disable-next-line @next/next/no-img-element -- private draft file behind a signed redirect, shown at its true size
  return <img src={mediaSrc(m.sha256)} alt={m.alt} width={m.width} height={m.height} className={`block h-auto w-full bg-[var(--line)] ${className}`} style={{aspectRatio:ratio}}/>;
}

function Slides({content}:{content:Content}){
  if(content.media.length===1)return <Media content={content}/>;
  return <div className="flex snap-x snap-mandatory gap-1 overflow-x-auto" aria-label={`${content.media.length} slides`}>
    {content.media.map((m,i)=><div key={`${m.sha256}-${i}`} className="w-full shrink-0 snap-start"><Media content={content} index={i}/><p className="meta mt-1 text-center">Slide {i+1} of {content.media.length}</p></div>)}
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

const Caption=({text}:{text:string})=><p className="whitespace-pre-wrap px-3 py-2.5 text-[14px] leading-6">{text||<span className="text-muted">(no caption)</span>}</p>;
const AiTag=({text}:{text:string})=><p className="px-3 pt-2 text-[12px] text-muted">{text}</p>;

export function PlatformPreview({platform,content}:{platform:Platform;content:Content}){
  const caption=content.captions[platform]??"";
  const story=content.placement==="story";
  if(platform==="instagram")return <Frame platform="instagram" label={story?"Instagram story":content.placement==="reel"?"Instagram reel":"Instagram post"}>
    {content.aiLabel&&<AiTag text="AI info (label set by hand)"/>}
    <Slides content={content}/>{!story&&<Caption text={caption}/>}
  </Frame>;
  if(platform==="facebook")return <Frame platform="facebook" label={story?"Facebook story":"Facebook post"}>
    {!story&&<Caption text={caption}/>}<Slides content={content}/>
    {content.aiLabel&&<AiTag text="AI label: Business Suite has no option for one"/>}
  </Frame>;
  if(platform==="x")return <Frame platform="x" label="X post">
    <Caption text={caption}/>
    <div className={content.media.length>1?"grid grid-cols-2 gap-0.5":""}>{content.media.slice(0,4).map((m,i)=><Media key={`${m.sha256}-${i}`} content={content} index={i}/>)}</div>
    {content.media.length>4&&<p className="meta px-3 pt-2">Slides 5 to {content.media.length} go in a reply.</p>}
    <p className="meta px-3 pb-2.5 pt-1">{[...caption].length}/280 characters{content.aiLabel?" · Made with AI (set by hand)":""}</p>
  </Frame>;
  return <Frame platform="youtube" label="YouTube Short">
    <Media content={content}/>
    <p className="px-3 pt-2.5 text-[15px] font-medium">{content.youtubeTitle}</p>
    <Caption text={caption}/>
    {content.aiLabel&&<AiTag text="Altered or synthetic content: yes (set in YouTube Studio)"/>}
  </Frame>;
}
