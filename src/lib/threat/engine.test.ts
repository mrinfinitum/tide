import {describe,expect,it} from "vitest";
import {computeThreatIndex,saturate,threatLevel,packForIndex,unpackForIndex,THREAT_INDEX_CONFIG,type ClassifiedStory} from "./engine";

const AS_OF="2026-12-22T12:00:00.000Z";
const hoursAgo=(hours:number)=>new Date(new Date(AS_OF).getTime()-hours*3_600_000).toISOString();

function story(overrides:Partial<ClassifiedStory>={}):ClassifiedStory{
  return {
    newsItemId:"item-1",classificationId:"class-1",title:"Story",url:"https://example.com/1",sourceName:"Example",sourceKind:"press",
    publishedAt:AS_OF,availableAt:AS_OF,classifiedAt:AS_OF,model:"claude-opus-5-5",promptVersion:1,
    relevant:true,stage:"reported_incident",signals:[{category:"cyber_systems",severity:3,rationale:"Attack on utilities"}],
    ...overrides,
  };
}

describe("saturate",()=>{
  it("maps zero pressure to zero and approaches but never exceeds 100",()=>{
    expect(saturate(0)).toBe(0);
    expect(saturate(-3)).toBe(0);
    expect(saturate(THREAT_INDEX_CONFIG.saturation)).toBeCloseTo(63.2,1);
    expect(saturate(10_000)).toBeLessThanOrEqual(100);
  });
});

describe("threatLevel",()=>{
  it("uses the documented level boundaries",()=>{
    expect(threatLevel(null)).toBe("Insufficient data");
    expect(threatLevel(0)).toBe("Low");
    expect(threatLevel(19.9)).toBe("Low");
    expect(threatLevel(20)).toBe("Guarded");
    expect(threatLevel(40)).toBe("Elevated");
    expect(threatLevel(60)).toBe("High");
    expect(threatLevel(80)).toBe("Severe");
  });
});

describe("computeThreatIndex",()=>{
  it("refuses to publish a score without classified stories",()=>{
    const result=computeThreatIndex([],{asOf:AS_OF,unclassifiedInWindow:4});
    expect(result.status).toBe("insufficient");
    expect(result.score).toBeNull();
    expect(result.confidence).toBe(0);
  });

  it("computes a reproducible contribution from severity, stage, source, and decay",()=>{
    const result=computeThreatIndex([story()],{asOf:AS_OF});
    const [contribution]=result.contributions;
    // 5 (high) × 1 (reported incident) × 1 (press) × 1 (published at asOf)
    expect(contribution.contribution).toBe(5);
    const cyber=result.components.find((item)=>item.category==="cyber_systems")!;
    expect(cyber.rawPressure).toBe(5);
    expect(cyber.score).toBe(saturate(5));
    const breadth=Math.round(cyber.weight*cyber.score*100)/100;
    expect(result.breadthScore).toBe(breadth);
    expect(result.peakScore).toBe(cyber.score);
    expect(result.score).toBe(Math.round((.7*breadth+.3*cyber.score)*10)/10);
    expect(result.peakCategory).toBe("cyber_systems");
  });

  it("is deterministic for identical inputs",()=>{
    const stories=[story(),story({newsItemId:"item-2",classificationId:"class-2",publishedAt:hoursAgo(30),signals:[{category:"labor_displacement",severity:2,rationale:"Layoffs"}]})];
    expect(computeThreatIndex(stories,{asOf:AS_OF})).toEqual(computeThreatIndex([...stories].reverse(),{asOf:AS_OF}));
  });

  it("halves a story's weight after one half-life",()=>{
    const result=computeThreatIndex([story({publishedAt:hoursAgo(THREAT_INDEX_CONFIG.halfLifeDays*24)})],{asOf:AS_OF});
    expect(result.contributions[0].decay).toBe(.5);
    expect(result.contributions[0].contribution).toBe(2.5);
  });

  it("excludes stories outside the window and data not yet available at asOf",()=>{
    const result=computeThreatIndex([
      story({newsItemId:"old",publishedAt:hoursAgo(THREAT_INDEX_CONFIG.windowDays*24+1)}),
      story({newsItemId:"fetched-later",publishedAt:hoursAgo(2),availableAt:hoursAgo(-1)}),
      story({newsItemId:"classified-later",publishedAt:hoursAgo(2),classifiedAt:hoursAgo(-1)}),
    ],{asOf:AS_OF});
    expect(result.status).toBe("insufficient");
    expect(result.counts.excludedFuture).toBe(2);
  });

  it("ignores irrelevant stories but counts them toward coverage",()=>{
    const result=computeThreatIndex([story({relevant:false}),story({newsItemId:"item-2"})],{asOf:AS_OF,unclassifiedInWindow:2});
    expect(result.counts.storiesInWindow).toBe(2);
    expect(result.counts.relevantStories).toBe(1);
    expect(result.confidence).toBe(.5);
  });

  it("keeps only the strongest signal per category within one story and skips severity zero",()=>{
    const result=computeThreatIndex([story({signals:[
      {category:"cyber_systems",severity:1,rationale:"minor"},
      {category:"cyber_systems",severity:4,rationale:"critical"},
      {category:"misinformation",severity:0,rationale:"none"},
    ]})],{asOf:AS_OF});
    expect(result.contributions).toHaveLength(1);
    expect(result.contributions[0].severity).toBe(4);
  });

  it("clamps out-of-range severities from stored model output",()=>{
    const result=computeThreatIndex([story({signals:[{category:"physical_harm",severity:9,rationale:"x"}]})],{asOf:AS_OF});
    expect(result.contributions[0].severity).toBe(4);
  });

  it("weights official sources above company announcements",()=>{
    const official=computeThreatIndex([story({sourceKind:"official"})],{asOf:AS_OF}).contributions[0].contribution;
    const company=computeThreatIndex([story({sourceKind:"company"})],{asOf:AS_OF}).contributions[0].contribution;
    expect(official).toBeGreaterThan(company);
  });

  it("sums contributions so the score is fully explained by the listed stories",()=>{
    const stories=Array.from({length:12},(_,index)=>story({newsItemId:`item-${index}`,classificationId:`class-${index}`,publishedAt:hoursAgo(index*6),signals:[{category:index%2?"surveillance_tracking":"labor_displacement",severity:1+(index%4),rationale:"r"}]}));
    const result=computeThreatIndex(stories,{asOf:AS_OF});
    for(const component of result.components){
      const sum=result.contributions.filter((item)=>item.category===component.category).reduce((total,item)=>total+item.contribution,0);
      expect(component.rawPressure).toBeCloseTo(sum,3);
    }
    expect(result.score).toBeGreaterThan(0);
    expect(result.score).toBeLessThanOrEqual(100);
  });

  it("rejects an invalid asOf",()=>{
    expect(()=>computeThreatIndex([],{asOf:"not a date"})).toThrow();
  });
});

describe("packForIndex",()=>{
  const stories=[
    story({newsItemId:"a",classificationId:"ca"}),
    story({newsItemId:"b",classificationId:"cb",relevant:false,title:"Unrelated",signals:[{category:"cyber_systems",severity:2,rationale:"x"}]}),
    story({newsItemId:"c",classificationId:"cc",signals:[]}),
    story({newsItemId:"d",classificationId:"cd",publishedAt:hoursAgo(30),sourceKind:"official",signals:[{category:"cyber_systems",severity:5,rationale:"Grid attack"}]}),
    story({newsItemId:"e",classificationId:"ce",availableAt:hoursAgo(-2),relevant:false}),
    story({newsItemId:"f",classificationId:"cf",publishedAt:hoursAgo(24*40),relevant:false}),
    story({newsItemId:"g",classificationId:"cg",classifiedAt:hoursAgo(-1)}),
  ];
  it("gives exactly the threat index computed from the full stories",()=>{
    const packed=unpackForIndex(JSON.parse(JSON.stringify(packForIndex(stories))));
    expect(computeThreatIndex(packed,{asOf:AS_OF,unclassifiedInWindow:3})).toEqual(computeThreatIndex(stories,{asOf:AS_OF,unclassifiedInWindow:3}));
  });
  it("keeps scoring stories whole and only the times of the rest",()=>{
    const pack=packForIndex(stories);
    expect(pack.scoring.map((s)=>s.newsItemId)).toEqual(["a","d","g"]);
    expect(pack.others).toEqual([stories[1],stories[2],stories[4],stories[5]].map((s)=>[s.publishedAt,s.availableAt,s.classifiedAt]));
  });
});
