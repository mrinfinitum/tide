import type {Platform} from "./content";

/** Field names of the owner's edit form, shared by the form (a client component) and the server action. No imports
 *  beyond types, so the browser bundle stays free of server code. */
export const copyField={caption:(p:Platform)=>`caption-${p}`,youtubeTitle:"youtubeTitle",alt:(i:number)=>`alt-${i}`};

/** The id of a review card's Accept form. The captions, YouTube title and alt text in the card's previews carry it in
 *  their form attribute, so the owner edits the words where they are shown and Accept sends them. */
export const decisionFormId=(versionId:string)=>`review-${versionId}`;
