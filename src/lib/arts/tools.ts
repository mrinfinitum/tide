// The Arts page's directory of image, video, music and voice generators. Each tool links to its maker's own public
// page of examples, so readers see the work where it is published; nothing made with these tools is copied onto the
// site. A parent company that trades publicly shows its ticker, cited to its own filing. Pure: no network access.

import type {Citation} from "@/lib/sources/citations";

export type ArtsKind="image"|"video"|"music";

export const ARTS_KINDS:readonly {key:ArtsKind;title:string;summary:string}[]=[
  {key:"image",title:"Image",summary:"Text-to-image and image editing models."},
  {key:"video",title:"Video",summary:"Text-to-video and image-to-video models."},
  {key:"music",title:"Music and voice",summary:"Songs, soundtracks, speech and cloned voices."},
];

export interface ArtsListing{company:string;ticker:string;exchange:string;source:Citation}

export interface ArtsTool{
  key:string;
  name:string;
  maker:string;
  kind:ArtsKind;
  /** The tracker entity whose stories and profile cover this tool. */
  entity:string;
  /** What it makes, in plain words. */
  makes:string;
  /** The maker's own public page of examples. Absent when the tool has been shut down. */
  examples?:{url:string;label:string};
  /** Set when the parent company trades on a public exchange. */
  listing?:ArtsListing;
  /** Set when the maker has shut the tool down, with its own notice. */
  discontinued?:{text:string;source:Citation};
}

/** When the links, listings and notices below were last opened and checked. */
export const ARTS_CHECKED_AT="2026-12-26";

const ADOBE_10K:Citation={name:"Adobe 10-K, fiscal 2025",url:"https://www.sec.gov/Archives/edgar/data/796343/000079634326000003/adbe-20251128.htm",publishedAt:"2026-01-15",primary:true};
const ALPHABET_10K:Citation={name:"Alphabet 10-K, 2025",url:"https://www.sec.gov/Archives/edgar/data/1652044/000165204426000018/goog-20251231.htm",publishedAt:"2026-02-05",primary:true};
const KUAISHOU_Q1:Citation={name:"Kuaishou Technology, first-quarter 2026 results",url:"https://kuaishou.gcs-web.com/news-releases/news-release-details/kuaishou-technology-announces-first-quarter-2026-unaudited",publishedAt:"2026-05-27",primary:true};
const SORA_NOTICE:Citation={name:"OpenAI Help Center",url:"https://help.openai.com/en/articles/20001152-what-to-know-about-the-sora-discontinuation",publishedAt:"2026-12-04",primary:true};

export const ARTS_TOOLS:readonly ArtsTool[]=[
  {key:"midjourney",name:"Midjourney",maker:"Midjourney",kind:"image",entity:"midjourney",makes:"Images and short videos from text prompts.",
    examples:{url:"https://www.midjourney.com/explore",label:"Midjourney Explore"}},
  {key:"firefly",name:"Adobe Firefly",maker:"Adobe",kind:"image",entity:"adobe-firefly",makes:"Images, video, speech and sound effects, inside Adobe's creative apps.",
    examples:{url:"https://firefly.adobe.com/",label:"Firefly gallery"},
    listing:{company:"Adobe",ticker:"ADBE",exchange:"Nasdaq",source:ADOBE_10K}},
  {key:"flux",name:"Flux",maker:"Black Forest Labs",kind:"image",entity:"black-forest-labs",makes:"Image generation and editing models, some with open weights.",
    examples:{url:"https://bfl.ai/",label:"bfl.ai"}},
  {key:"stable-diffusion",name:"Stable Diffusion",maker:"Stability AI",kind:"image",entity:"stability-ai",makes:"Open-weight image models that people run on their own machines.",
    examples:{url:"https://stability.ai/",label:"stability.ai"}},

  {key:"runway",name:"Runway",maker:"Runway",kind:"video",entity:"runway",makes:"Video generation and editing for studios, agencies and brands.",
    examples:{url:"https://runway.com/",label:"runway.com"}},
  {key:"kling",name:"Kling AI",maker:"Kuaishou Technology",kind:"video",entity:"kling",makes:"Video from text and images; over RMB650 million in revenue in the first quarter of 2026.",
    examples:{url:"https://kling.ai/",label:"kling.ai"},
    listing:{company:"Kuaishou Technology",ticker:"01024",exchange:"Hong Kong",source:KUAISHOU_Q1}},
  {key:"veo",name:"Veo",maker:"Google DeepMind",kind:"video",entity:"google",makes:"Video with sound from text and images.",
    examples:{url:"https://deepmind.google/models/veo/",label:"Veo on Google DeepMind"},
    listing:{company:"Alphabet",ticker:"GOOGL",exchange:"Nasdaq",source:ALPHABET_10K}},
  {key:"sora",name:"Sora",maker:"OpenAI",kind:"video",entity:"openai",makes:"Video from text prompts.",
    discontinued:{text:"The Sora app and website closed on 26 April 2026 and its API on 24 September 2026.",source:SORA_NOTICE}},

  {key:"suno",name:"Suno",maker:"Suno",kind:"music",entity:"suno",makes:"Complete songs, with vocals, from a text prompt.",
    examples:{url:"https://suno.com/explore",label:"Suno Explore"}},
  {key:"udio",name:"Udio",maker:"Udio",kind:"music",entity:"udio",makes:"Songs and instrumentals from text prompts.",
    examples:{url:"https://www.udio.com/",label:"udio.com"}},
  {key:"elevenlabs",name:"ElevenLabs",maker:"ElevenLabs",kind:"music",entity:"elevenlabs",makes:"Synthetic speech, cloned voices, dubbing and music.",
    examples:{url:"https://elevenlabs.io/music",label:"ElevenLabs Music"}},
];

export const toolsOfKind=(kind:ArtsKind)=>ARTS_TOOLS.filter((tool)=>tool.kind===kind);

/** Tracker entities the Arts page's headlines are drawn from: the tools' own entities, without the big labs, whose
 *  stories are mostly about other things. Veo and Sora stories are found by name instead (see ARTS_HEADLINE). */
export const ARTS_ENTITIES:readonly string[]=[...new Set(ARTS_TOOLS.map((tool)=>tool.entity).filter((slug)=>slug!=="google"&&slug!=="openai"))];
