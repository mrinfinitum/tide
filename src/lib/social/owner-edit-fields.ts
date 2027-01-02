import type {Platform} from "./content";

/** Field names of the owner's edit form, shared by the form (a client component) and the server action. No imports
 *  beyond types, so the browser bundle stays free of server code. */
export const copyField={caption:(p:Platform)=>`caption-${p}`,youtubeTitle:"youtubeTitle",alt:(i:number)=>`alt-${i}`};
