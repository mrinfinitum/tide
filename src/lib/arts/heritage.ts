// One public-domain work per medium on the Arts page: what each medium grew from, made long before generative AI.
// Each is a Wikimedia Commons file whose page marks it public domain. The site keeps its own copy (Commons' 1280 px
// thumbnail, resized to 960 px WebP on 2026-12-30), so the page loads nothing from Commons. Nothing here was made
// with the tools the page lists. Pure: no network access.

import type {ArtsKind} from "./tools";

export interface ArtsHeritage{
  kind:ArtsKind;
  /** The work, as its Commons file names it. */
  title:string;
  maker:string;
  /** As the Commons file dates it. */
  date:string;
  /** The site's own copy, in public/: Commons' 1280 px thumbnail as a 960 px WebP. */
  image:string;
  /** The Commons file page: the source for the licence and every detail above. */
  page:string;
  licence:"Public domain";
  /** The institution Commons credits for the scan. */
  via:string;
  /** CSS object-position, to keep the subject inside the frame's shape. */
  focus:string;
}

/** When the Commons pages below were last opened and their licences read. */
export const ARTS_HERITAGE_CHECKED_AT="2026-12-28";

export const ARTS_HERITAGE:readonly ArtsHeritage[]=[
  {kind:"image",title:"The Great Wave off Kanagawa",maker:"Katsushika Hokusai",date:"c. 1830–32",
    image:"/arts/heritage/great-wave.webp",
    page:"https://commons.wikimedia.org/wiki/File:Tsunami_by_hokusai_19th_century.jpg",licence:"Public domain",via:"Metropolitan Museum of Art",focus:"28% 50%"},
  {kind:"video",title:"The Horse in Motion",maker:"Eadweard Muybridge",date:"1878",
    image:"/arts/heritage/horse-in-motion.webp",
    page:"https://commons.wikimedia.org/wiki/File:The_Horse_in_Motion_high_res.jpg",licence:"Public domain",via:"Library of Congress",focus:"50% 45%"},
  {kind:"music",title:"Thomas Edison and his early phonograph",maker:"Levin C. Handy",date:"c. 1878",
    image:"/arts/heritage/edison-phonograph.webp",
    page:"https://commons.wikimedia.org/wiki/File:Edison_and_phonograph_edit1.jpg",licence:"Public domain",via:"Library of Congress",focus:"50% 30%"},
];

export const heritageOf=(kind:ArtsKind)=>ARTS_HERITAGE.find((work)=>work.kind===kind);
