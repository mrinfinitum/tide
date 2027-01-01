import {createHash} from "node:crypto";
import {z} from "zod";

// What one version of a social post is: everything the owner approves. The content hash covers all of it, so an
// approval holds for exactly this image, video, text, alt text, AI label, sources, platforms and planned time.
// Pure (no server-only, no path aliases): scripts/social-check.ts imports it to hash a local draft the same way.

export const PLATFORMS=["instagram","x","facebook","youtube"] as const;
export type Platform=typeof PLATFORMS[number];
export const PLATFORM_NAMES:Record<Platform,string>={instagram:"Instagram",x:"X",facebook:"Facebook",youtube:"YouTube Short"};

/** 2045: a gallery still or reel from the 2045 series. news: a sourced news item. other: anything else. */
export const SERIES=["2045","news","other"] as const;
export const PLACEMENTS=["feed","reel","story"] as const;
export const MEDIA_TYPES=["image/jpeg","image/png","video/mp4"] as const;
export type MediaType=typeof MEDIA_TYPES[number];

const SHA256=/^[0-9a-f]{64}$/;
/** Line endings and Unicode form are normalized, so the same words always hash the same. Nothing else is changed. */
const normalizeText=(value:string)=>value.replace(/\r\n?/g,"\n").normalize("NFC");
const text=(max:number)=>z.string().max(max).transform(normalizeText);

const mediaSchema=z.object({
  sha256:z.string().regex(SHA256,"sha256 must be 64 lowercase hex characters"),
  mime:z.enum(MEDIA_TYPES),
  width:z.number().int().positive(),
  height:z.number().int().positive(),
  durationMs:z.number().int().positive().nullable().default(null),
  alt:text(1500),
}).strict();

const dateLike=z.string().regex(/^\d{4}-\d{2}-\d{2}(T[\d:.]+(Z|[+-]\d{2}:\d{2}))?$/,"Use YYYY-MM-DD or an ISO time");

const sourceSchema=z.object({
  title:text(300).pipe(z.string().min(1)),
  publisher:text(120).pipe(z.string().min(1)),
  url:z.url({protocol:/^https?$/}).max(500),
  publishedAt:dateLike,
  accessedAt:dateLike.optional(),
}).strict();

export const contentSchema=z.object({
  series:z.enum(SERIES),
  placement:z.enum(PLACEMENTS),
  platforms:z.array(z.enum(PLATFORMS)).min(1).max(4),
  /** The planned posting time. Any ISO time with an offset, stored as UTC. Shown in US Central. */
  plannedAt:z.iso.datetime({offset:true}).transform((value)=>new Date(value).toISOString()),
  captions:z.object({instagram:text(2200).optional(),x:text(4000).optional(),facebook:text(5000).optional(),youtube:text(5000).optional()}).strict(),
  youtubeTitle:text(100).optional(),
  media:z.array(mediaSchema).min(1).max(10),
  aiLabel:z.boolean(),
  sources:z.array(sourceSchema).max(12).default([]),
}).strict().superRefine((c,ctx)=>{
  const issue=(message:string)=>ctx.addIssue({code:"custom",message});
  if(new Set(c.platforms).size!==c.platforms.length)issue("A platform is listed twice.");
  for(const p of c.platforms)if(c.captions[p]===undefined)issue(`A caption for ${PLATFORM_NAMES[p]} is missing (it may be an empty string).`);
  for(const p of Object.keys(c.captions) as Platform[])if(!c.platforms.includes(p))issue(`There is a caption for ${PLATFORM_NAMES[p]}, which is not a target platform.`);
  const videos=c.media.filter((m)=>m.mime==="video/mp4");
  if(videos.length>0&&c.media.length>1)issue("A post holds one video, or images only.");
  for(const m of videos)if(m.durationMs===null)issue("A video needs its duration.");
  if(c.placement==="reel"&&videos.length!==1)issue("A reel is one video.");
  if(c.platforms.includes("youtube")&&(c.placement!=="reel"||videos.length!==1))issue("A YouTube Short is one reel video.");
  if(c.platforms.includes("youtube")&&!c.youtubeTitle)issue("A YouTube Short needs a title.");
  if(!c.platforms.includes("youtube")&&c.youtubeTitle!==undefined)issue("youtubeTitle is only for YouTube.");
  if(c.placement==="story"&&c.platforms.some((p)=>p==="x"||p==="youtube"))issue("Stories are for Instagram and Facebook only.");
  if(c.placement==="story"&&c.media.length!==1)issue("A story is one image or one video.");
});

export type ContentInput=z.input<typeof contentSchema>;
export type Content=z.output<typeof contentSchema>;

/** Keys sorted at every level, no spaces: the one byte form that is hashed. Platforms keep the canonical order. */
export function canonicalJson(value:unknown):string{
  if(Array.isArray(value))return `[${value.map(canonicalJson).join(",")}]`;
  if(value&&typeof value==="object"){
    const entries=Object.entries(value as Record<string,unknown>).filter(([,v])=>v!==undefined).sort(([a],[b])=>a<b?-1:a>b?1:0);
    return `{${entries.map(([k,v])=>`${JSON.stringify(k)}:${canonicalJson(v)}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

/** The stored form: parsed, with platforms in a fixed order so listing order never changes the hash. */
export function normalizeContent(content:Content):Content{
  return {...content,platforms:PLATFORMS.filter((p)=>content.platforms.includes(p))};
}

/** SHA-256 of the canonical JSON, prefixed with a schema tag so a future change of shape can't collide. */
export function contentHash(content:Content):string{
  return createHash("sha256").update(`frontier-drift-social-v1\n${canonicalJson(normalizeContent(content))}`,"utf8").digest("hex");
}

export function parseContent(input:unknown):{ok:true;content:Content;hash:string}|{ok:false;errors:string[]}{
  const parsed=contentSchema.safeParse(input);
  if(!parsed.success)return {ok:false,errors:parsed.error.issues.map((i)=>i.path.length?`${i.path.join(".")}: ${i.message}`:i.message)};
  const content=normalizeContent(parsed.data);
  return {ok:true,content,hash:contentHash(content)};
}
