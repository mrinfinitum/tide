// Economy headlines: the newest news-desk stories the tagger placed in "Jobs & economic disruption".
import type {NewsDeskRow} from "@/lib/data/repositories/news";

export const ECONOMY_CATEGORY="labor_displacement";

/** Classified stories with a jobs-and-economy signal, newest first, at most `limit`. */
export function economyHeadlines(rows:readonly NewsDeskRow[],limit=5):NewsDeskRow[]{
  return rows.filter((row)=>row.classification?.status==="classified"&&row.classification.signals.some((signal)=>signal.category===ECONOMY_CATEGORY))
    .toSorted((a,b)=>b.publishedAt.localeCompare(a.publishedAt)).slice(0,limit);
}
