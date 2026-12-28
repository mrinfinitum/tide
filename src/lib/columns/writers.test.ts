import {describe, expect, it} from "vitest";
import {COLUMN_STANCES, COLUMN_WRITERS, decodeEntities, EXCERPT_WORDS, excerptOf, interleaveByWriter, openingAfterRule, shownExcerpt, toColumns} from "./writers";

const writer = COLUMN_WRITERS.find((w) => w.key === "marcus")!;
const item = (over: Partial<{title: string; url: string; publishedAt: string; summary: string}> = {}) => ({
  title: "A column", url: "https://garymarcus.substack.com/p/a-column", publishedAt: "2026-12-20T10:00:00.000Z", summary: "A short summary.", ...over,
});

describe("columns", () => {
  it("lists writers with unique keys, https feeds on their own site, and every stance covered", () => {
    expect(new Set(COLUMN_WRITERS.map((w) => w.key)).size).toBe(COLUMN_WRITERS.length);
    for (const w of COLUMN_WRITERS) {
      expect(w.feed.startsWith("https://")).toBe(true);
      expect(new URL(w.feed).hostname).toBe(new URL(w.site).hostname);
    }
    for (const stance of COLUMN_STANCES) expect(COLUMN_WRITERS.some((w) => w.stance === stance)).toBe(true);
  });

  it("decodes named and numeric entities", () => {
    expect(decodeEntities("Glocky &#x2013; Party &amp; I&#x2019;m &#8220;here&#8221;")).toBe("Glocky – Party & I’m “here”");
  });

  it("cuts excerpts to the word limit and marks the cut", () => {
    const long = Array.from({length: 80}, (_, i) => `word${i}`).join(" ");
    const excerpt = excerptOf(long);
    expect(excerpt.endsWith("…")).toBe(true);
    expect(excerpt.slice(0, -1).split(" ")).toHaveLength(EXCERPT_WORDS);
    expect(excerptOf("Short and whole.")).toBe("Short and whole.");
  });

  it("keeps only columns on the writer's own site, without tracking parameters", () => {
    const out = toColumns(writer, [
      item({url: "https://garymarcus.substack.com/p/a-column?utm_source=feed&utm_medium=rss"}),
      item({url: "https://example.com/elsewhere"}),
      item({url: "http://garymarcus.substack.com/p/insecure"}),
    ], "2026-12-25T00:00:00.000Z");
    expect(out.map((c) => c.url)).toEqual(["https://garymarcus.substack.com/p/a-column"]);
    expect(out[0]).toMatchObject({writer: "marcus", title: "A column", retrievedAt: "2026-12-25T00:00:00.000Z"});
  });

  it("drops columns dated after they were retrieved", () => {
    expect(toColumns(writer, [item({publishedAt: "2027-01-01T00:00:00.000Z"})], "2026-12-25T00:00:00.000Z")).toEqual([]);
  });

  it("deals writers out in rounds, newest first in each round, up to a per-writer cap", () => {
    const at = (day: number) => `2026-12-${String(day).padStart(2, "0")}T00:00:00.000Z`;
    const rows = [{writer: "a", publishedAt: at(20)}, {writer: "a", publishedAt: at(19)}, {writer: "a", publishedAt: at(18)}, {writer: "b", publishedAt: at(10)}, {writer: "b", publishedAt: at(9)}, {writer: "c", publishedAt: at(15)}];
    expect(interleaveByWriter(rows, 2, 10).map((r) => `${r.writer}${r.publishedAt.slice(8, 10)}`)).toEqual(["a20", "c15", "b10", "a19", "b09"]);
    expect(interleaveByWriter(rows, 2, 4)).toHaveLength(4);
  });

  it("leaves out paid editions named by the writer's skip pattern", () => {
    const zitron = COLUMN_WRITERS.find((w) => w.key === "zitron")!;
    const out = toColumns(zitron, [item({url: "https://www.wheresyoured.at/a/", title: "The Guide"}), item({url: "https://www.wheresyoured.at/b/", title: "The Guide [Ad-Free]"}), item({url: "https://www.wheresyoured.at/c/", title: "Premium: The Inside Story"})], "2026-12-25T00:00:00.000Z");
    expect(out.map((c) => c.title)).toEqual(["The Guide"]);
  });

  describe("excerpts that start after the writer's notes to readers", () => {
    const zitron = COLUMN_WRITERS.find((w) => w.key === "zitron")!;
    const post = [
      "<p>If you liked this piece, you should subscribe to my premium newsletter: $7 a month.</p>",
      "<p>In return, you get a weekly newsletter.</p>",
      "<hr>",
      "<p>Soundtrack: A Band &#x2013; A Song</p>",
      "<hr>",
      "<h1>The Heading</h1>",
      "<figure><img src=\"https://example.com/x.png\"><figcaption><p>A caption</p></figcaption></figure>",
      "<blockquote><p>Lyrics that must never be shown</p></blockquote>",
      "<p>There&#x2019;s $4 trillion of <a href=\"#\">commitments</a> on the <em>books</em>.</p>",
      "<p>The second paragraph.</p>",
    ].join("");

    it("takes the first paragraph of prose after the first rule, past songs, headings, figures and quotes", () => {
      expect(openingAfterRule(post)).toBe("There’s $4 trillion of commitments on the books.");
    });

    it("reads from the top when there is no rule", () => {
      expect(openingAfterRule("<blockquote><p>Quoted</p></blockquote><p>The opening.</p>")).toBe("The opening.");
    });

    it("gives no excerpt when the first paragraph is still a pitch, or there is no content", () => {
      expect(openingAfterRule("<hr><p>Support my work: subscribe today.</p><p>The essay.</p>")).toBe("");
      expect(openingAfterRule("")).toBe("");
      expect(openingAfterRule("<hr><p>As I covered in my premium last week, the deal fell apart.</p>")).toBe("As I covered in my premium last week, the deal fell apart.");
    });

    it("stores the opening, not the feed summary, for those writers only", () => {
      const at = "2026-12-25T00:00:00.000Z";
      const [column] = toColumns(zitron, [{...item({url: "https://www.wheresyoured.at/a/", summary: "If you liked this piece, you should subscribe…"}), content: post}], at);
      expect(column.excerpt).toBe("There’s $4 trillion of commitments on the books.");
      const [other] = toColumns(writer, [{...item(), content: post}], at);
      expect(other.excerpt).toBe("A short summary.");
    });

    it("hides stored pitch excerpts for those writers only, leaving the stored text alone", () => {
      const pitch = "If you liked this piece, you should subscribe to my premium newsletter…";
      expect(shownExcerpt("zitron", pitch)).toBe("");
      expect(shownExcerpt("zitron", "Soundtrack: A Band – A Song This has been a year…")).toBe("");
      expect(shownExcerpt("zitron", "There’s $4 trillion of commitments on the books.")).toBe("There’s $4 trillion of commitments on the books.");
      expect(shownExcerpt("marcus", pitch)).toBe(pitch);
    });
  });
});
