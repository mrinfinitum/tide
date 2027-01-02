import {describe,expect,it} from "vitest";
import {applyIssueEdits,buildIssue,clip,isDraftDay,issueDate,issueHash,parseIssueContent,pickStories,sameStory,type RecordInput,type StoryInput} from "./issue";
import {indexSentence,issueHtml,issueText} from "./issue-render";

const TO=new Date("2027-01-08T13:20:00Z");
const record=(over:Partial<RecordInput>={}):RecordInput=>({id:"REC-2026-0001",title:"A record",occurredAt:"2026-12",version:1,recordedAt:"2027-01-05T00:00:00Z",sources:2,scenario:false,...over});
const story=(id:string,over:Partial<StoryInput>={}):StoryInput=>({id,headline:`Headline ${id}`,publisher:`Publisher ${id}`,publishedAt:"2027-01-05T00:00:00Z",url:`https://example.com/${id}`,excerpt:null,severity:1,topic:null,...over});
const empty={to:TO,records:[],stories:[],signals:[],forecasts:[],readings:[]};

describe("building an issue",()=>{
  it("takes only what was recorded or published in the seven days before it",()=>{
    const content=buildIssue({...empty,
      records:[record({id:"in"}),record({id:"first-moment",recordedAt:"2027-01-01T13:20:00Z"}),record({id:"old",recordedAt:"2027-01-01T13:19:59Z"}),record({id:"later",recordedAt:"2027-01-08T13:20:00Z"})],
      stories:[story("a"),story("b",{publishedAt:"2026-12-31T00:00:00Z"})]});
    expect(content.records.map((r)=>r.id).sort()).toEqual(["first-moment","in"]);
    expect(content.stories.map((s)=>s.id)).toEqual(["a"]);
  });
  it("never lists a 2045 scenario as a verified record, and marks updated ones",()=>{
    const content=buildIssue({...empty,records:[record({id:"scenario",scenario:true}),record({id:"updated",version:2}),record({id:"new"})]});
    expect(content.records.map((r)=>[r.id,r.change])).toEqual([["new","new"],["updated","updated"]]);
    expect(content.recordsTotal).toBe(2);
  });
  it("leaves a part empty when nothing happened",()=>{
    const content=buildIssue({...empty,readings:[{asOf:"2027-01-05T00:00:00Z",score:null,level:"Low"}]});
    expect(content).toMatchObject({index:null,records:[],stories:[],signals:[],recordsTotal:0,signalsTotal:0});
  });
  it("names the forecasts new evidence bears on",()=>{
    const signal={key:"k",title:"T",publisher:"P",uri:"https://example.com/k",shows:"S",retrievedAt:"2027-01-05T00:00:00Z"};
    const content=buildIssue({...empty,signals:[signal,{...signal,key:"old",retrievedAt:"2026-12-01T00:00:00Z"}],forecasts:[{claim:"Yes",signals:["k"]},{claim:"No",signals:["old"]}]});
    expect(content.signals).toEqual([{key:"k",title:"T",publisher:"P",uri:"https://example.com/k",shows:"S",claims:["Yes"]}]);
  });
  it("survives storage unchanged, and refuses anything else",()=>{
    const content=buildIssue({...empty,stories:[story("a")]});
    expect(parseIssueContent(JSON.stringify(content))).toEqual(content);
    expect(parseIssueContent("{}")).toBeNull();
    expect(parseIssueContent("not json")).toBeNull();
  });
});

describe("choosing stories",()=>{
  it("puts the highest risk first, then the newest, when coverage is equal, and ticks the first six",()=>{
    const picked=pickStories([story("low"),story("old",{severity:3,publishedAt:"2027-01-02T00:00:00Z"}),story("new",{severity:3}),...["c","d","e","f","g"].map((id)=>story(id))]);
    expect(picked.slice(0,2).map((s)=>s.id)).toEqual(["new","old"]);
    expect(picked.filter((s)=>s.include)).toHaveLength(6);
  });
  it("takes one entry per piece of news, two per publisher, and only https links",()=>{
    const picked=pickStories([
      story("1",{headline:"Regulator fines Acme over chatbot privacy breach",severity:4}),
      story("2",{headline:"Acme chatbot privacy breach: regulator issues fines",severity:3}),
      story("3",{publisher:"Same"}),story("4",{publisher:"Same"}),story("5",{publisher:"Same"}),
      story("6",{url:"http://example.com/6"}),
    ]);
    expect(picked.map((s)=>s.id)).toEqual(["1","3","4"]);
  });
  it("does not treat short or unrelated headlines as the same news",()=>{
    expect(sameStory("AI fraud","AI fraud")).toBe(false);
    expect(sameStory("Court rules against facial recognition vendor","New chip factory opens in Arizona desert")).toBe(false);
  });
  it("puts the most widely reported news first, counting each publisher once",()=>{
    const headline="Regulator fines Acme over chatbot privacy breach";
    const picked=pickStories([story("risky",{severity:4}),story("wide",{headline})],
      [{headline:"Acme's chatbot privacy breaches: regulator acts",publisher:"B"},{headline,publisher:"B"},{headline,publisher:"C"},{headline:"Something else entirely happened here",publisher:"D"}]);
    expect(picked.map((s)=>[s.id,s.publishers])).toEqual([["wide",3],["risky",1]]);
  });
  it("leaves out roundups and holds each category to two",()=>{
    const picked=pickStories([story("r1",{headline:"In Other News: Acme, Starlink, Linux"}),story("r2",{headline:"ThreatsDay: a breach and 17 More Stories"}),
      ...["1","2","3"].map((id)=>story(id,{topic:"security"})),story("4",{topic:"policy"}),story("5"),story("6"),story("7")]);
    expect(picked.map((s)=>s.id)).toEqual(["1","2","4","5","6","7"]);
  });
  it("drops feed boilerplate from summaries",()=>{
    expect(clip("Acme was hit. [...]")).toBe("Acme was hit.");
    expect(clip("Acme was hit. The post Acme hit appeared first on Example.")).toBe("Acme was hit.");
  });
  it("cuts long summaries at a word",()=>{
    expect(clip(null)).toBeNull();
    expect(clip("  ")).toBeNull();
    expect(clip("one  two")).toBe("one two");
    expect(clip("alpha beta, gamma",12)).toBe("alpha beta…");
  });
});

describe("the owner's edits and approval",()=>{
  const content=buildIssue({...empty,stories:[story("a"),story("b")]});
  it("keeps ticked stories and trims notes",()=>{
    const form=new FormData();
    form.set("include-a","on");form.set("note-a","  It   matters.\n");
    expect(applyIssueEdits(content,form).stories.map((s)=>[s.id,s.include,s.note])).toEqual([["a",true,"It matters."],["b",false,""]]);
  });
  it("gives any change a different hash, including text moved between fields",()=>{
    const base=issueHash({subject:"ab",intro:"c",content:"{}"});
    expect(base).toMatch(/^[0-9a-f]{64}$/);
    expect(issueHash({subject:"a",intro:"bc",content:"{}"})).not.toBe(base);
    expect(issueHash({subject:"ab",intro:"c",content:"{ }"})).not.toBe(base);
  });
});

describe("dates",()=>{
  it("uses US Central days",()=>{
    expect(issueDate(new Date("2027-01-09T03:00:00Z"))).toBe("2027-01-08");
    expect(isDraftDay(new Date("2027-01-08T13:20:00Z"))).toBe(true);
    expect(isDraftDay(new Date("2027-01-09T13:20:00Z"))).toBe(false);
  });
});

describe("the threat index sentence",()=>{
  const at=(score:number,day:string)=>({asOf:`2027-01-0${day}T12:00:00Z`,score,level:"Guarded"});
  it("gives a change that matches the two rounded figures",()=>{
    expect(indexSentence({start:at(30.4,"2"),end:at(32.6,"8")})).toBe("The threat index stood at 33 out of 100 (Guarded) on Jan 8, up 3 from 30 on Jan 2.");
    expect(indexSentence({start:at(32,"2"),end:at(30,"8")})).toContain("down 2 from 32");
    expect(indexSentence({start:at(30.1,"2"),end:at(30.4,"8")})).toContain("unchanged since Jan 2");
  });
  it("claims no change from a single reading, and says nothing without one",()=>{
    expect(indexSentence({start:null,end:at(30,"8")})).toBe("The threat index stood at 30 out of 100 (Guarded) on Jan 8.");
    expect(indexSentence(null)).toBeNull();
  });
});

describe("the email",()=>{
  const nasty=`<script>alert("x")</script> & 'co'`;
  const content=buildIssue({...empty,stories:[story("a",{headline:nasty,excerpt:nasty}),story("b",{headline:"Left out of this one"})],records:[record({title:nasty})]});
  content.stories.forEach((s)=>{s.include=s.id==="a";s.note=s.id==="a"?nasty:"";});
  const input={subject:nasty,intro:`${nasty}\n\nSecond`,content,unsubscribeUrl:"https://frontierdrift.org/newsletter/unsubscribe?t=abc&x=1",postalAddress:"PO Box 1, Example"};
  const html=issueHtml(input),text=issueText(input);
  it("escapes everything that came from outside",()=>{
    expect(html).not.toContain("<script");
    expect(html).toContain("&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;co&#39;");
  });
  it("carries the unsubscribe link and mailing address in both versions",()=>{
    expect(html).toContain('href="https://frontierdrift.org/newsletter/unsubscribe?t=abc&amp;x=1"');
    expect(text).toContain(`Unsubscribe: ${input.unsubscribeUrl}`);
    for(const body of [html,text])expect(body).toContain("PO Box 1, Example");
  });
  it("sends only ticked stories, links each to its source, and has no images or scripts",()=>{
    for(const body of [html,text]){expect(body).toContain("https://example.com/a");expect(body).not.toContain("Left out of this one");}
    expect(html).not.toMatch(/<img|<script|<link/i);
  });
  it("never links an address that is not a web address",()=>{
    const bad={...content,signals:[{key:"k",title:"T",publisher:"P",uri:"javascript:alert(1)",shows:"S",claims:[]}]};
    expect(issueHtml({...input,content:bad})).not.toContain("javascript:");
  });
  it("says so when a part is empty",()=>{
    const blank={...input,content:buildIssue(empty)};
    for(const body of [issueHtml(blank),issueText(blank)])for(const line of ["No stories this week.","No new or updated records this week.","No forecast evidence changed this week."])expect(body).toContain(line);
  });
});
