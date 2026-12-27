// Which summary a story shows, and where it came from, so the page can name its source. Pure: no I/O.
import {decodeEntities} from "@/lib/columns/writers";
import {summaryEchoesHeadline} from "@/lib/headline";

/** Where a shown summary came from: the story classifier's neutral sentence, the publisher's feed, or the
 *  publisher's own description on its article page. */
export type SummarySource="classifier"|"feed"|"page";

export interface StorySummary {text:string;source:SummarySource;readAt?:string}

/** The first summary that says more than the headline: the classifier's, then the feed's, then the article page's.
 *  Null when none does. Text is shown as written, with entities decoded; nothing is generated here. */
export function storySummary(input:{headline:string;neutralSummary?:string|null;feedSummary?:string|null;pageDescription?:{text:string;readAt:string}|null}):StorySummary|null{
  const candidates:{text:string|null|undefined;source:SummarySource;readAt?:string}[]=[
    {text:input.neutralSummary,source:"classifier"},
    {text:input.feedSummary,source:"feed"},
    {text:input.pageDescription?.text,source:"page",readAt:input.pageDescription?.readAt},
  ];
  for(const candidate of candidates){
    if(!candidate.text)continue;
    const text=decodeEntities(candidate.text);
    if(!text||summaryEchoesHeadline(text,input.headline))continue;
    return candidate.readAt?{text,source:candidate.source,readAt:candidate.readAt}:{text,source:candidate.source};
  }
  return null;
}
