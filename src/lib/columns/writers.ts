// Columns: essays and newsletters about technology from writers with a public feed. The site shows each
// column's headline, a short excerpt of at most EXCERPT_WORDS words, the writer and the date, and links out to
// the writer's own site. It never republishes full text, and nothing behind a paywall. Writers are picked by
// hand to cover several views, not because the site agrees with them.
import type {ParsedFeedItem} from "../news/feeds";

export const COLUMN_STANCES = ["leaders", "skeptic", "builder", "policy", "analysis"] as const;
export type ColumnStance = (typeof COLUMN_STANCES)[number];

export const STANCE_LABELS: Record<ColumnStance, string> = {
  leaders: "Leaders and pioneers",
  skeptic: "Skeptics",
  builder: "Builders",
  policy: "Safety and policy",
  analysis: "Analysis",
};

export const STANCE_NOTES: Record<ColumnStance, string> = {
  leaders: "People who run AI companies or helped invent the field, writing in their own words on their own sites.",
  skeptic: "Writers who doubt the claims, the economics or the timelines.",
  builder: "People who build with AI and write about what it can do today.",
  policy: "Writers tracking safety research, regulation and the labs.",
  analysis: "Analysts of the technology business and its effects on work.",
};

export interface ColumnWriter {
  key: string;
  /** Titles that mark a paid or duplicate edition of a free column, which are left out. */
  skipTitle?: RegExp;
  name: string;
  publication: string;
  /** The writer's own site, where every column must link. */
  site: string;
  feed: string;
  stance: ColumnStance;
  /**
   * Where the excerpt comes from when the feed's own summary is not the column's opening. "after-rule": the writer
   * opens each post with notes for readers (subscription offers, a song to listen to) above a horizontal rule, so
   * the excerpt is the post's first paragraph of prose after it. Without one, the card shows the headline only.
   */
  excerptFrom?: "after-rule";
  /** The people who write it, with their Wikidata item where one exists, for a Commons portrait
   *  (scripts/fetch-columnist-photos.ts). Someone with no item or no openly licensed photo gets an initial. */
  people: readonly {name: string; wikidata?: string; /** CSS object-position for a photo whose face is off center. */ focus?: string}[];
}

export const COLUMN_WRITERS: readonly ColumnWriter[] = [
  {key: "nadella", name: "Satya Nadella", publication: "sn scratchpad", site: "https://snscratchpad.com", feed: "https://snscratchpad.com/index.xml", stance: "leaders", people: [{name: "Satya Nadella", wikidata: "Q7426870"}]},
  // His feed also carries short untitled personal notes; only titled posts are columns.
  {key: "altman", name: "Sam Altman", publication: "Sam Altman's blog", site: "https://blog.samaltman.com", feed: "https://blog.samaltman.com/posts.atom", stance: "leaders", skipTitle: /^\W*$/, people: [{name: "Sam Altman", wikidata: "Q7407093"}]},
  {key: "brockman", name: "Greg Brockman", publication: "Greg Brockman's blog", site: "https://blog.gregbrockman.com", feed: "https://blog.gregbrockman.com/feed", stance: "leaders", people: [{name: "Greg Brockman", wikidata: "Q100604534"}]},
  {key: "karpathy", name: "Andrej Karpathy", publication: "Andrej Karpathy's blog", site: "https://karpathy.bearblog.dev", feed: "https://karpathy.bearblog.dev/feed/", stance: "leaders", people: [{name: "Andrej Karpathy", wikidata: "Q56037405"}]},
  {key: "feifei", name: "Fei-Fei Li", publication: "Fei-Fei Li", site: "https://drfeifei.substack.com", feed: "https://drfeifei.substack.com/feed", stance: "leaders", people: [{name: "Fei-Fei Li", wikidata: "Q18686107"}]},
  {key: "bengio", name: "Yoshua Bengio", publication: "Yoshua Bengio", site: "https://yoshuabengio.substack.com", feed: "https://yoshuabengio.substack.com/feed", stance: "leaders", people: [{name: "Yoshua Bengio", wikidata: "Q3572699"}]},
  {key: "marcus", name: "Gary Marcus", publication: "Marcus on AI", site: "https://garymarcus.substack.com", feed: "https://garymarcus.substack.com/feed", stance: "skeptic", people: [{name: "Gary Marcus", wikidata: "Q3348133"}]},
  {key: "zitron", name: "Ed Zitron", publication: "Where's Your Ed At", site: "https://www.wheresyoured.at", feed: "https://www.wheresyoured.at/rss/", stance: "skeptic", skipTitle: /\[ad-free\]|^premium\b/i, excerptFrom: "after-rule", people: [{name: "Ed Zitron", wikidata: "Q57747258"}]},
  {key: "normaltech", name: "Arvind Narayanan and Sayash Kapoor", publication: "AI as Normal Technology", site: "https://www.normaltech.ai", feed: "https://www.normaltech.ai/feed", stance: "skeptic", people: [{name: "Arvind Narayanan", wikidata: "Q16442100"}, {name: "Sayash Kapoor", wikidata: "Q133824454"}]},
  {key: "willison", name: "Simon Willison", publication: "Simon Willison's Weblog", site: "https://simonwillison.net", feed: "https://simonwillison.net/atom/entries/", stance: "builder", people: [{name: "Simon Willison", wikidata: "Q7520062"}]},
  {key: "mollick", name: "Ethan Mollick", publication: "One Useful Thing", site: "https://www.oneusefulthing.org", feed: "https://www.oneusefulthing.org/feed", stance: "builder", people: [{name: "Ethan Mollick", wikidata: "Q109621287"}]},
  {key: "lambert", name: "Nathan Lambert", publication: "Interconnects", site: "https://www.interconnects.ai", feed: "https://www.interconnects.ai/feed", stance: "builder", people: [{name: "Nathan Lambert", wikidata: "Q130369864"}]},
  {key: "clark", name: "Jack Clark", publication: "Import AI", site: "https://importai.substack.com", feed: "https://importai.substack.com/feed", stance: "policy", people: [{name: "Jack Clark", wikidata: "Q135111322"}]},
  {key: "zvi", name: "Zvi Mowshowitz", publication: "Don't Worry About the Vase", site: "https://thezvi.substack.com", feed: "https://thezvi.substack.com/feed", stance: "policy", people: [{name: "Zvi Mowshowitz", wikidata: "Q8075542"}]},
  {key: "evans", name: "Benedict Evans", publication: "Benedict Evans", site: "https://www.ben-evans.com", feed: "https://www.ben-evans.com/benedictevans?format=rss", stance: "analysis", people: [{name: "Benedict Evans", wikidata: "Q105138120", focus: "30% 40%"}]},
];

export const columnWriter = (key: string) => COLUMN_WRITERS.find((writer) => writer.key === key);

export const EXCERPT_WORDS = 40;
const MAX_TITLE = 200;

export interface ColumnWrite {
  writer: string;
  url: string;
  title: string;
  excerpt: string;
  publishedAt: string;
  retrievedAt: string;
}

const NAMED: Record<string, string> = {amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", hellip: "…", mdash: "—", ndash: "–", rsquo: "'", lsquo: "'", rdquo: '"', ldquo: '"'};

/** Decodes the HTML entities feeds leave in titles and summaries, numeric ones included. */
export function decodeEntities(value: string): string {
  return value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
    if (code[0] === "#") {
      const point = code[1] === "x" || code[1] === "X" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(point) && point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : match;
    }
    return NAMED[code.toLowerCase()] ?? match;
  }).replace(/\s+/g, " ").trim();
}

/** The first `words` words of a summary, ending with an ellipsis when cut. Never more than that. */
export function excerptOf(summary: string, words = EXCERPT_WORDS): string {
  const all = decodeEntities(summary).split(" ").filter(Boolean);
  if (all.length <= words) return all.join(" ");
  return `${all.slice(0, words).join(" ").replace(/[,;:.\-–—]+$/, "")}…`;
}

// A writer's notes to readers rather than the column itself: a subscription pitch, or a "Soundtrack:" line.
// Pitch wording only: prose that merely mentions the writer's premium edition is still the column.
const READER_PITCH = /\bsubscri(?:be|bed|bing|ption)s?\b|\bsupport(?:ing)? my work\b|\$\d+(?:\.\d+)? (?:a|per) (?:month|quarter|year)\b/i;
const SOUNDTRACK = /^soundtrack\s*:/i;
const isReaderNote = (text: string) => READER_PITCH.test(text) || SOUNDTRACK.test(text.trim());

/**
 * The first paragraph of prose after a post's first horizontal rule (or from the top when it has none). Headings,
 * figures, lists and block quotes are passed over, so quoted lyrics or a pulled quote are never taken. Returns ""
 * when that paragraph is itself a note to readers, so the card shows no excerpt rather than a sales pitch.
 */
export function openingAfterRule(html: string): string {
  const rule = html.search(/<hr\b[^>]*>/i);
  const body = rule >= 0 ? html.slice(rule) : html;
  for (const [, tag, inner] of body.matchAll(/<(p|h[1-6]|blockquote|figure|ul|ol|pre|table|aside)\b[^>]*>([\s\S]*?)<\/\1\s*>/gi)) {
    if (tag.toLowerCase() !== "p") continue;
    const text = decodeEntities(inner.replace(/<[^>]+>/g, " ")).replace(/\s+([,.;:!?)’”])/g, "$1");
    if (!text || SOUNDTRACK.test(text)) continue;
    return READER_PITCH.test(text) ? "" : text;
  }
  return "";
}

/**
 * The excerpt to show for a stored column. Columns stored before a writer's excerptFrom was set kept the feed's
 * summary, which for those writers is their note to readers; those show no excerpt. The stored row is unchanged.
 */
export function shownExcerpt(writerKey: string, excerpt: string): string {
  return columnWriter(writerKey)?.excerptFrom && isReaderNote(excerpt) ? "" : excerpt;
}

function sameSite(url: string, site: string): string | null {
  try {
    const parsed = new URL(url), home = new URL(site);
    if (parsed.protocol !== "https:" || parsed.hostname !== home.hostname) return null;
    parsed.hash = "";
    // Feed links carry tracking parameters; the column is the same page without them.
    for (const key of [...parsed.searchParams.keys()]) if (/^utm_|^ref$|^source$/i.test(key)) parsed.searchParams.delete(key);
    return parsed.toString();
  } catch { return null; }
}

/** A writer's parsed feed as columns to store. Items that link off the writer's own site are dropped. */
export function toColumns(writer: ColumnWriter, items: readonly ParsedFeedItem[], retrievedAt: string): ColumnWrite[] {
  return items.flatMap((item) => {
    const url = sameSite(item.url, writer.site);
    const title = decodeEntities(item.title).slice(0, MAX_TITLE);
    if (!url || !title || item.publishedAt > retrievedAt || writer.skipTitle?.test(title)) return [];
    const summary = writer.excerptFrom === "after-rule" ? openingAfterRule(item.content ?? "") : item.summary;
    return [{writer: writer.key, url, title, excerpt: excerptOf(summary).slice(0, 400), publishedAt: item.publishedAt, retrievedAt}];
  });
}

/**
 * Deals columns out in rounds so writers alternate: each round takes every writer's next-newest column,
 * newest first within the round, and a writer appears in at most `perWriter` rounds. A writer who posts every
 * day therefore cannot fill the top of the page.
 */
export function interleaveByWriter<T extends {writer: string; publishedAt: string}>(items: readonly T[], perWriter: number, limit: number): T[] {
  const queues = new Map<string, T[]>();
  for (const item of [...items].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))) {
    const queue = queues.get(item.writer) ?? [];
    queue.push(item);
    queues.set(item.writer, queue);
  }
  const out: T[] = [];
  for (let round = 0; round < perWriter && out.length < limit; round++) {
    const picks = [...queues.values()].map((queue) => queue[round]).filter((item): item is T => item !== undefined);
    if (picks.length === 0) break;
    out.push(...picks.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, limit - out.length));
  }
  return out;
}
