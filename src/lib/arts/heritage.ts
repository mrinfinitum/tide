// One public-domain work per medium on the Arts page: what each medium grew from, made long before generative AI.
// Each is a Wikimedia Commons file whose page marks it public domain, shown through the site's image optimizer
// from Commons' own thumbnail. Nothing here was made with the tools the page lists. Pure: no network access.

import type {ArtsKind} from "./tools";

export interface ArtsHeritage{
  kind:ArtsKind;
  /** The work, as its Commons file names it. */
  title:string;
  maker:string;
  /** As the Commons file dates it. */
  date:string;
  /** Commons' 1280 px thumbnail. */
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
    image:"https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a5/Tsunami_by_hokusai_19th_century.jpg/1280px-Tsunami_by_hokusai_19th_century.jpg",
    page:"https://commons.wikimedia.org/wiki/File:Tsunami_by_hokusai_19th_century.jpg",licence:"Public domain",via:"Metropolitan Museum of Art",focus:"28% 50%"},
  {kind:"video",title:"The Horse in Motion",maker:"Eadweard Muybridge",date:"1878",
    image:"https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d2/The_Horse_in_Motion_high_res.jpg/1280px-The_Horse_in_Motion_high_res.jpg",
    page:"https://commons.wikimedia.org/wiki/File:The_Horse_in_Motion_high_res.jpg",licence:"Public domain",via:"Library of Congress",focus:"50% 45%"},
  {kind:"music",title:"Thomas Edison and his early phonograph",maker:"Levin C. Handy",date:"c. 1878",
    image:"https://thumb.wikimedia.org/wikipedia/commons/thumb/0/03/Edison_and_phonograph_edit1.jpg/1280px-Edison_and_phonograph_edit1.jpg",
    page:"https://commons.wikimedia.org/wiki/File:Edison_and_phonograph_edit1.jpg",licence:"Public domain",via:"Library of Congress",focus:"50% 30%"},
];

export const heritageOf=(kind:ArtsKind)=>ARTS_HERITAGE.find((work)=>work.kind===kind);
