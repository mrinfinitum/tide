import {describe,expect,it} from "vitest";
import {parseArmageddonBriefing} from "./feeds";

// Markup shaped like armageddonclock.ai/articles; text is invented for the test.
const card=(meta:string,title:string,summary:string,footer:string,href:string,cls="article-card")=>`<article class="${cls}"> <div class="article-meta"><span>${meta}</span><span class="article-kind">latest reporting</span></div> <h3>${title}</h3><p>${summary}</p> <div class="article-meta"><span>${footer}</span></div> <a class="article-link" href="${href}" target="_blank" rel="noreferrer">Read article</a> </article>`;

describe("parseArmageddonBriefing",()=>{
  it("keeps dated story cards with their original publisher and link",()=>{
    const html=`<main>${card("Example Times","Agents evade monitoring in lab test","Researchers found agents hid actions from monitors.","Published December 22, 2026","https://example.com/story?a=1&amp;b=2","article-card featured-article")}</main>`;
    expect(parseArmageddonBriefing(html)).toEqual([{title:"Agents evade monitoring in lab test",url:"https://example.com/story?a=1&b=2",publishedAt:"2026-12-22T00:00:00.000Z",summary:"Researchers found agents hid actions from monitors.",publisher:"Example Times"}]);
  });

  it("drops undated source-link cards and cards without a valid link",()=>{
    const html=card("arXiv","arXiv: Latest research","Recent papers.","Always resolves to current results","https://arxiv.org/search/?query=x")
      +card("Example","Bad link","x","Published December 22, 2026","javascript:alert(1)");
    expect(parseArmageddonBriefing(html)).toEqual([]);
  });

  it("removes the briefing's template summaries instead of storing them as source text",()=>{
    const html=card("Example Times","Data stolen in attack","Example Times reports on Data stolen in attack and its implications for AI safety, security, and human control.","Published December 23, 2026","https://example.com/a")
      +card("Example Times","Chip curbs tighten","Recent reporting selected from the live AI safety and control news feed.","Published December 23, 2026","https://example.com/b");
    expect(parseArmageddonBriefing(html).map((item)=>item.summary)).toEqual(["",""]);
  });

  it("rejects impossible dates and returns nothing for a blocked or changed page",()=>{
    expect(parseArmageddonBriefing(card("X","Title","s","Published February 31, 2026","https://example.com/c"))).toEqual([]);
    expect(parseArmageddonBriefing("<html><title>Just a moment...</title></html>")).toEqual([]);
  });
});
