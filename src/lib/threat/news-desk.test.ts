import {describe,expect,it} from "vitest";
import {LEAD_PHOTO_WINDOW_MS,NEWS_TOPICS,TOPIC_COVERAGE,countTopics,dailyVolume,deskFront,deskQuery,filterDeskRows,groupDeskRows,maxSeverity,parseDeskFilters,sortDeskRows,storyTopics,deskPages,isHeadlineOnly,splitDeskRows} from "./news-desk";

const story=(id:string,publishedAt:string,title:string,sourceName:string,signals:{category:string;severity:number}[],domains:string[]=[],status="classified")=>
  ({id,publishedAt,title,sourceName,classification:{status,relevant:signals.length>0,domains,signals}});
const stories=[
  story("old-cyber","2026-12-20T00:00:00Z","Old breach - Wired","Google News",[{category:"cyber_systems",severity:4}],["security"]),
  story("new-arts","2026-12-25T00:00:00Z","New lawsuit","Ars Technica",[{category:"creative_ip",severity:1}],["arts_creative","government_policy"]),
  story("mid-cyber","2026-12-23T00:00:00Z","Mid breach","Ars Technica",[{category:"cyber_systems",severity:2}]),
  story("no-tag","2026-12-24T00:00:00Z","Chip news","Bloomberg",[],["tech"]),
];
const untagged={id:"raw",publishedAt:"2026-12-26T00:00:00Z",title:"Raw",sourceName:"Reuters",classification:null};
const ids=(rows:{id:string}[])=>rows.map((row)=>row.id);
const base={topic:null,sort:"newest"} as const;

describe("news desk categories",()=>{
  it("maps every threat type and area to exactly one category",()=>{
    for(const threat of TOPIC_COVERAGE.threats)expect(NEWS_TOPICS.filter((topic)=>(topic.threats as readonly string[]).includes(threat)),threat).toHaveLength(1);
    for(const domain of TOPIC_COVERAGE.domains)expect(NEWS_TOPICS.filter((topic)=>(topic.domains as readonly string[]).includes(domain)),domain).toHaveLength(1);
  });
  it("gives a story every category its tags map to, its first threat type's first",()=>{
    expect(storyTopics(stories[1]).map((topic)=>topic.key)).toEqual(["arts","policy"]);
    expect(storyTopics(stories[0]).map((topic)=>topic.key)).toEqual(["security"]);
    expect(storyTopics(stories[3]).map((topic)=>topic.key)).toEqual(["tech"]);
  });
  it("gives untagged or refused stories no category",()=>{
    expect(storyTopics(untagged)).toEqual([]);
    expect(storyTopics(story("x","2026-12-26","x","x",[{category:"cyber_systems",severity:3}],[],"refused"))).toEqual([]);
  });
  it("filters to one category and counts each",()=>{
    expect(ids(filterDeskRows(stories,{...base,topic:"security"}))).toEqual(["old-cyber","mid-cyber"]);
    expect(filterDeskRows([...stories,untagged],base)).toHaveLength(5);
    const counts=countTopics([...stories,untagged]);
    expect(counts.security).toBe(2);
    expect(counts.policy).toBe(1);
    expect(counts["ai-safety"]).toBe(0);
  });
});

describe("news desk URL",()=>{
  it("parses only known values",()=>{
    expect(parseDeskFilters({topic:"arts",sort:"risk"})).toEqual({topic:"arts",sort:"risk"});
    expect(parseDeskFilters({topic:"drop table",sort:["random"]})).toEqual(base);
  });
  it("opens the matching category from older threat-type and area links",()=>{
    expect(parseDeskFilters({category:"surveillance_tracking"}).topic).toBe("security");
    expect(parseDeskFilters({domain:"finance_economy",view:"all"}).topic).toBe("economy");
    expect(parseDeskFilters({view:"threats"})).toEqual(base);
  });
  it("builds stable query strings, leaving out the defaults",()=>{
    expect(deskQuery(base,{topic:"arts"})).toBe("?topic=arts");
    expect(deskQuery({topic:"arts",sort:"risk"},{topic:null})).toBe("?sort=risk");
    expect(deskQuery({topic:"arts",sort:"risk"},{topic:null,sort:"newest"})).toBe("");
  });
});

describe("news desk sorting",()=>{
  it("puts the newest first by default, whatever order the rows arrive in",()=>{
    expect(ids(sortDeskRows(stories,"newest"))).toEqual(["new-arts","no-tag","mid-cyber","old-cyber"]);
  });
  it("sorts by highest severity, newest first within a level",()=>{
    expect(maxSeverity(stories[0])).toBe(4);
    expect(ids(sortDeskRows(stories,"risk"))).toEqual(["old-cyber","mid-cyber","new-arts","no-tag"]);
  });
  it("groups by each story's first category in list order, with untagged stories last",()=>{
    const groups=groupDeskRows(sortDeskRows([...stories,untagged],"category"),"category");
    expect(groups.map((group)=>group.key)).toEqual(["tech","security","arts","untagged"]);
    expect(ids(groups[1].stories)).toEqual(["mid-cyber","old-cyber"]);
    expect(groups.flatMap((group)=>group.stories)).toHaveLength(5);
  });
  it("groups by the real publisher, not the aggregator that carried the story",()=>{
    expect(groupDeskRows(sortDeskRows(stories,"publisher"),"publisher").map((group)=>group.label)).toEqual(["Ars Technica","Bloomberg","Wired"]);
  });
  it("keeps newest and highest risk as one unheaded list",()=>{
    expect(groupDeskRows(stories,"risk")).toEqual([{key:"all",label:null,stories}]);
    expect(groupDeskRows([],"newest")).toEqual([]);
  });
});

describe("dailyVolume",()=>{
  const now=new Date("2026-12-26T15:00:00Z");
  it("counts stories per UTC day, oldest first, with today marked partial",()=>{
    const volume=dailyVolume([...stories,untagged],now,7);
    expect(volume.map((day)=>day.day)).toEqual(["2026-12-20","2026-12-21","2026-12-22","2026-12-23","2026-12-24","2026-12-25","2026-12-26"]);
    expect(volume.map((day)=>day.total)).toEqual([1,0,0,1,1,1,1]);
    expect(volume.map((day)=>day.partial)).toEqual([false,false,false,false,false,false,true]);
  });
  it("counts high-severity stories (3 or above) separately",()=>{
    expect(dailyVolume(stories,now,7).map((day)=>day.severe)).toEqual([1,0,0,0,0,0,0]);
  });
  it("leaves out stories outside the range",()=>{
    expect(dailyVolume(stories,now,3).reduce((sum,day)=>sum+day.total,0)).toBe(2);
  });
});

describe("deskFront",()=>{
  const at=(hoursAgo:number)=>new Date(Date.parse("2026-12-28T12:00:00Z")-hoursAgo*3_600_000).toISOString();
  const row=(id:string,hoursAgo:number,photo=false)=>({id,publishedAt:at(hoursAgo),classification:null,photo});
  const hasPhoto=(r:{photo:boolean})=>r.photo;
  const newest=[row("a",0),row("b",2,true),row("c",3),row("d",5,true),row("e",6),row("f",7),row("g",8)];
  it("leads with the newest photo story and features the next one",()=>{
    const front=deskFront(newest,hasPhoto,3);
    expect(front.lead?.id).toBe("b");
    expect(front.leadIsNewest).toBe(false);
    expect(front.feature?.id).toBe("d");
    expect(ids(front.next)).toEqual(["a","c","e"]);
    expect(ids(front.rest)).toEqual(["f","g"]);
  });
  it("places every story exactly once",()=>{
    const front=deskFront(newest,hasPhoto,3);
    const all=[front.lead,front.feature,...front.next,...front.rest].filter((r)=>r!==null).map((r)=>r.id).sort();
    expect(all).toEqual(ids(newest).sort());
  });
  it("never lets a photo older than the window jump ahead",()=>{
    const hours=LEAD_PHOTO_WINDOW_MS/3_600_000;
    const front=deskFront([row("a",0),row("b",1),row("old",hours+1,true)],hasPhoto,3);
    expect(front.lead?.id).toBe("a");
    expect(front.leadIsNewest).toBe(true);
    expect(front.feature).toBeNull();
    expect(ids(front.next)).toEqual(["b","old"]);
  });
  it("handles an empty desk",()=>{
    expect(deskFront([],hasPhoto)).toEqual({lead:null,leadIsNewest:true,feature:null,next:[],rest:[]});
  });
  it("can keep the newest story as the lead, featuring the newest photo story after it",()=>{
    const newest=[row("a",0),row("b",1,true),row("c",2),row("d",3,true),row("e",4)];
    const front=deskFront(newest,hasPhoto,2,false);
    expect(front.lead?.id).toBe("a");
    expect(front.leadIsNewest).toBe(true);
    expect(front.feature?.id).toBe("b");
    expect(front.next.map((r)=>r.id)).toEqual(["c","d"]);
    expect(front.rest.map((r)=>r.id)).toEqual(["e"]);
    expect(deskFront([row("a",0,true),row("b",1,true)],hasPhoto,3,false).feature?.id).toBe("b");
  });
});

describe("splitDeskRows",()=>{
  it("keeps publisher links as cards and moves aggregator links to the headline list, in order",()=>{
    const rows=[{id:"a",url:"https://www.scmp.com/x"},{id:"b",url:"https://news.google.com/rss/articles/CBMi?oc=5"},{id:"c",url:"https://www.bleepingcomputer.com/y"},{id:"d",url:"https://news.google.com/rss/articles/CBMj"}];
    const {full,headlines}=splitDeskRows(rows);
    expect(full.map((row)=>row.id)).toEqual(["a","c"]);
    expect(headlines.map((row)=>row.id)).toEqual(["b","d"]);
  });
  it("treats unreadable links as publisher links",()=>{
    expect(isHeadlineOnly({url:"not a url"})).toBe(false);
    expect(isHeadlineOnly({url:"https://www.msn.com/en-us/news/a"})).toBe(true);
    expect(isHeadlineOnly({url:"https://googlenews.example.com/a"})).toBe(false);
  });
});

describe("deskPages",()=>{
  it("counts pages for whichever part needs more, and at least one",()=>{
    expect(deskPages(0,45,0,40)).toBe(1);
    expect(deskPages(90,45,10,40)).toBe(2);
    expect(deskPages(10,45,130,40)).toBe(4);
  });
});
