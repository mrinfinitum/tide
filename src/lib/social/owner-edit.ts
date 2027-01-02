import {PLATFORM_NAMES,parseContent,type Content,type Platform} from "./content";
import {copyField} from "./owner-edit-fields";

export {copyField};

// The owner's own edits to a post's copy, made in the review app before accepting it. Only the words can change:
// each platform's caption, the YouTube title and image alt text. Media, platforms, planned time, AI label and sources
// stay exactly as submitted. The edited copy becomes a new version with its own content hash, and that version is the
// one accepted. Pure, so it is tested without a database.

/** Starts every note on a version the owner wrote, so the posting session can tell an owner edit from its own. */
export const OWNER_EDIT_NOTE="Edited by the owner in the review app";

export interface CopyEdits{captions:Partial<Record<Platform,string>>;youtubeTitle?:string;alts:(string|undefined)[]}


/**
 * Reads the edit form. A field that is missing keeps the submitted text (video alt text is not shown for editing).
 * Line endings are normalized by the content schema.
 */
export function copyEditsFromForm(form:FormData,content:Content):CopyEdits{
  const read=(name:string)=>{const v=form.get(name);return typeof v==="string"?v:undefined;};
  const captions:CopyEdits["captions"]={};
  for(const p of content.platforms){const v=read(copyField.caption(p));if(v!==undefined)captions[p]=v;}
  return {captions,youtubeTitle:read(copyField.youtubeTitle),alts:content.media.map((_,i)=>read(copyField.alt(i)))};
}

export type EditResult={ok:true;content:Content;hash:string;changed:string[]}|{ok:false;errors:string[]};

/** Applies the edits to a copy of the content and checks it again. changed names each field whose words differ. */
export function applyCopyEdits(content:Content,edits:CopyEdits):EditResult{
  const captions={...content.captions};
  for(const p of content.platforms){const v=edits.captions[p];if(v!==undefined)captions[p]=v;}
  const youtubeTitle=content.platforms.includes("youtube")&&edits.youtubeTitle!==undefined?edits.youtubeTitle.trim():content.youtubeTitle;
  const media=content.media.map((m,i)=>({...m,alt:edits.alts[i]??m.alt}));
  const parsed=parseContent({...content,captions,youtubeTitle,media});
  if(!parsed.ok)return parsed;
  const next=parsed.content;
  const changed=[
    ...content.platforms.filter((p)=>next.captions[p]!==content.captions[p]).map((p)=>`${PLATFORM_NAMES[p]} caption`),
    ...(next.youtubeTitle!==content.youtubeTitle?["YouTube title"]:[]),
    ...next.media.flatMap((m,i)=>m.alt!==content.media[i].alt?[content.media.length>1?`alt text, slide ${i+1}`:"alt text"]:[]),
  ];
  return {ok:true,content:next,hash:parsed.hash,changed};
}

export const ownerEditNote=(changed:string[],fromNumber:number)=>`${OWNER_EDIT_NOTE} from v${fromNumber}: ${changed.join(", ")}.`;
export const isOwnerEdit=(note:string|null)=>Boolean(note?.startsWith(OWNER_EDIT_NOTE));
