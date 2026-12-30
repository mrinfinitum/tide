import {decodeEntities} from "@/lib/columns/writers";
// Display helpers for feed headlines. Aggregators such as Google News append the real publisher to
// the title ("Headline - The Guardian") and report themselves as the source. These helpers recover
// the publisher for display; the stored title and source are never changed.

const AGGREGATOR=/\b(google news|bing news|yahoo news|msn)\b/i;
/** Greedy head, so the split is at the last spaced separator; the publisher may contain hyphens ("News-Press NOW"). */
const SUFFIX=/^(.*\S)\s+[-–—|]\s+(\S.{1,79})$/;

const squash=(text:string)=>text.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g,"");

export interface Headline{headline:string;publisher:string;viaAggregator:boolean}

/** Splits "Headline - Publisher" when the suffix names the publisher, and reports the real publisher. */
export function splitHeadline(rawTitle:string,sourceName:string):Headline{
  // Some feeds leave HTML entities in titles (&#039;, &amp;); decode them for display. Stored titles stay as received.
  const title=decodeEntities(rawTitle);
  const viaAggregator=AGGREGATOR.test(sourceName);
  const match=SUFFIX.exec(title.trim());
  if(match){
    const [,headline,suffix]=match;
    const namesSource=squash(suffix).length>0&&(squash(suffix).includes(squash(sourceName))||squash(sourceName).includes(squash(suffix)));
    if(viaAggregator||namesSource)return {headline,publisher:viaAggregator?suffix.trim():sourceName,viaAggregator};
  }
  return {headline:title.trim(),publisher:sourceName,viaAggregator};
}

/** True when a summary only repeats the headline (common in aggregator feeds), so it adds nothing. */
export function summaryEchoesHeadline(summary:string|null|undefined,headline:string):boolean{
  if(!summary)return true;
  const s=squash(summary);
  const h=squash(headline);
  if(!s||!h)return !s;
  return s.startsWith(h)||h.startsWith(s);
}

/** True when a feed's "summary" is only its link fields, as Hacker News sends ("Article URL: … Comments URL: …
 *  Points: 349 # Comments: 176"). It says nothing about the story, so a card should show no summary rather than this. */
export function isFeedLinkBoilerplate(summary:string|null|undefined):boolean{
  return !!summary&&/^\s*(article|comments)\s+url:/i.test(summary);
}
