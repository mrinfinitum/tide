import {describe,expect,it} from "vitest";
import {isFeedLinkBoilerplate,splitHeadline,summaryEchoesHeadline} from "./headline";

describe("splitHeadline", () => {
  it("decodes HTML entities a feed left in the title", () => {
    expect(splitHeadline("Alibaba&#039;s model copies a singer&#039;s voice &amp; accent","The Decoder").headline).toBe("Alibaba's model copies a singer's voice & accent");
  });
  it("recovers the publisher from an aggregator title", () => {
    expect(splitHeadline("'AI can't pray for me': Faith leaders take up AI safety effort - USA Today","Google News")).toEqual({headline:"'AI can't pray for me': Faith leaders take up AI safety effort",publisher:"USA Today",viaAggregator:true});
  });
  it("splits at the last separator when the publisher has a hyphen", () => {
    expect(splitHeadline("OpenAI's Altman warns AI has reached a turning point - News-Press NOW","Google News · Big tech AI")).toMatchObject({headline:"OpenAI's Altman warns AI has reached a turning point",publisher:"News-Press NOW"});
  });
  it("strips a suffix that repeats a direct source's name", () => {
    expect(splitHeadline("Nvidia unveils a new chip | The Verge","The Verge").headline).toBe("Nvidia unveils a new chip");
  });
  it("leaves a direct source's dash alone when it is part of the headline", () => {
    expect(splitHeadline("AI agents - the next platform shift","The Guardian")).toEqual({headline:"AI agents - the next platform shift",publisher:"The Guardian",viaAggregator:false});
  });
  it("keeps titles without a suffix", () => {
    expect(splitHeadline("Machines aren't out of control right now, humans are","The Guardian").headline).toBe("Machines aren't out of control right now, humans are");
  });
});

describe("summaryEchoesHeadline", () => {
  it("detects a summary that repeats the headline plus publisher", () => {
    expect(summaryEchoesHeadline("'AI can't pray for me': Faith leaders take up AI safety effort USA Today","'AI can't pray for me': Faith leaders take up AI safety effort")).toBe(true);
  });
  it("keeps a real summary", () => {
    expect(summaryEchoesHeadline("Calls to the response unit rose 3,000% in December.","Cloudflare reports a surge")).toBe(false);
    expect(summaryEchoesHeadline(null,"x")).toBe(true);
  });
});

describe("isFeedLinkBoilerplate", () => {
  it("spots a Hacker News link block", () => {
    expect(isFeedLinkBoilerplate("Article URL: https://example.org/a Comments URL: https://news.ycombinator.com/item?id=1 Points: 349 # Comments: 176")).toBe(true);
    expect(isFeedLinkBoilerplate("  comments url: https://news.ycombinator.com/item?id=2")).toBe(true);
  });
  it("leaves real summaries and empty values alone", () => {
    expect(isFeedLinkBoilerplate("Mistral says an attacker reached a support system; the article URL: is in the post.")).toBe(false);
    expect(isFeedLinkBoilerplate(null)).toBe(false);
    expect(isFeedLinkBoilerplate("")).toBe(false);
  });
});
