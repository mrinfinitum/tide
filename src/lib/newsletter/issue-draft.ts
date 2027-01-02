import "server-only";
import {listThreatSnapshots,loadNewsDesk} from "@/lib/data/repositories/news";
import {FORECASTS,SIGNALS} from "@/lib/frontier/forecasts";
import {latestRecords} from "@/lib/frontier/records";
import {splitHeadline} from "@/lib/headline";
import {storySummary} from "@/lib/news/story-summary";
import {THREAT_INDEX_CONFIG} from "@/lib/threat/engine";
import {isHeadlineOnly,maxSeverity,storyTopics} from "@/lib/threat/news-desk";
import {activeTagger} from "@/lib/threat/tagger-config";
import {buildIssue,ISSUE_DAYS,issueDate,issueHash,longDate,type IssueContent} from "./issue";
import {insertDraft} from "./issue-store";
import {NEWSLETTER_HEADING} from "./messages";

const MAX_STORIES=2000;

/** Gathers the week ending now from the site's own records, news desk, forecasts and threat index. */
export async function gatherIssue(now:Date):Promise<IssueContent>{
  const since=new Date(now.getTime()-ISSUE_DAYS*86_400_000).toISOString();
  const tagger=activeTagger();
  const [rows,readings]=await Promise.all([loadNewsDesk(tagger.version,since,MAX_STORIES,true),listThreatSnapshots(THREAT_INDEX_CONFIG.version,tagger.version,since)]);
  return buildIssue({
    to:now,
    records:latestRecords().map(({record:r})=>({id:r.id,title:r.title,occurredAt:r.occurred_at,version:r.revisions.version,recordedAt:r.revisions.recorded_at,sources:r.evidence.length,scenario:r.status==="scenario-2045"})),
    // Only stories linked straight to their publisher: an aggregator's link is not a source.
    stories:rows.filter((row)=>!isHeadlineOnly(row)).map((row)=>{
      const {headline,publisher}=splitHeadline(row.title,row.sourceName);
      return {id:row.id,headline,publisher,publishedAt:row.publishedAt,url:row.url,severity:maxSeverity(row),topic:storyTopics(row)[0]?.key??null,
        excerpt:storySummary({headline,neutralSummary:row.classification?.neutralSummary,feedSummary:row.summary,pageDescription:row.pageDescription})?.text??null};
    }),
    coverage:rows.map((row)=>splitHeadline(row.title,row.sourceName)),
    signals:SIGNALS.map((s)=>({key:s.key,title:s.title,publisher:s.publisher,uri:s.uri,shows:s.shows,retrievedAt:s.retrieved_at})),
    forecasts:FORECASTS,readings,
  });
}

/** Makes this week's draft if there isn't one. Returns whether a new one was stored. */
export async function makeDraft(now:Date):Promise<boolean>{
  const content=JSON.stringify(await gatherIssue(now));
  const subject=`${NEWSLETTER_HEADING}: ${longDate(now.toISOString())}`;
  return insertDraft({weekEnd:issueDate(now),subject,content,hash:issueHash({subject,intro:"",content})});
}
