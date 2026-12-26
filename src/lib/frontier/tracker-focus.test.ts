import {describe,expect,it} from "vitest";
import {ENTITIES,ENTITY_GROUPS,type EntityActivity} from "./entities";
import {MAX_FOCUS,RING_NAMES,focusRing,focusedActivity,followsEverything,parseTrackerFocus,serializeTrackerFocus} from "./tracker-focus";

const models=ENTITIES.filter((entity)=>entity.group==="models");
const leader=ENTITIES.find((entity)=>entity.group==="leaders")!;
const activity:EntityActivity[]=ENTITIES.map((entity,i)=>({entity,count:(i%4)+1,stories:[]}));

describe("parseTrackerFocus",()=>{
  it("reads groups and names, dropping unknown, repeated and redundant items",()=>{
    const focus=parseTrackerFocus(`@models.@nope.@models.${leader.slug}.${models[0].slug}.not-a-name.${leader.slug}`);
    expect(focus.groups).toEqual(["models"]);
    expect(focus.slugs).toEqual([leader.slug]);
  });
  it("treats a missing or unreadable value as everything",()=>{
    expect(followsEverything(parseTrackerFocus(undefined))).toBe(true);
    expect(followsEverything(parseTrackerFocus("x".repeat(700)))).toBe(true);
    expect(followsEverything(parseTrackerFocus("BAD..!!"))).toBe(true);
  });
  it("keeps at most MAX_FOCUS items and round-trips through the cookie format",()=>{
    const many=ENTITIES.slice(0,MAX_FOCUS+5).map((entity)=>entity.slug).join(".");
    expect(parseTrackerFocus(many).slugs).toHaveLength(MAX_FOCUS);
    const focus={groups:["crypto"],slugs:[leader.slug]};
    expect(parseTrackerFocus(serializeTrackerFocus(focus))).toEqual(focus);
    expect(serializeTrackerFocus({groups:[],slugs:[]})).toBe("");
  });
});

describe("focusedActivity",()=>{
  it("keeps everything by default and only the chosen groups and names otherwise",()=>{
    expect(focusedActivity(activity,{groups:[],slugs:[]})).toHaveLength(activity.length);
    const picked=focusedActivity(activity,{groups:["models"],slugs:[leader.slug]});
    expect(picked.every((item)=>item.entity.group==="models"||item.entity.slug===leader.slug)).toBe(true);
    expect(picked).toHaveLength(models.length+1);
  });
});

describe("focusRing",()=>{
  it("splits by group across groups, leaving out groups with no mentions",()=>{
    const ring=focusRing(activity,{groups:[],slugs:[]});
    expect(ring.by).toBe("group");
    expect(ring.shares.map((share)=>share.key)).toEqual(ENTITY_GROUPS.map((group)=>group.key));
    const two=focusRing(activity,{groups:["models"],slugs:[leader.slug]});
    expect(two.shares.map((share)=>share.key)).toEqual(["leaders","models"]);
    expect(two.shares.reduce((sum,share)=>sum+share.total,0)).toBe(focusedActivity(activity,{groups:["models"],slugs:[leader.slug]}).reduce((sum,item)=>sum+item.count,0));
  });
  it("splits by name inside one group, folding names past RING_NAMES into Other",()=>{
    const ring=focusRing(activity,{groups:["models"],slugs:[]});
    expect(ring.by).toBe("name");
    const total=models.reduce((sum,entity)=>sum+activity.find((item)=>item.entity.slug===entity.slug)!.count,0);
    expect(ring.shares.reduce((sum,share)=>sum+share.total,0)).toBe(total);
    expect(ring.shares.filter((share)=>share.key!=="other").length).toBeLessThanOrEqual(RING_NAMES);
    if(models.length>RING_NAMES)expect(ring.shares.at(-1)!.key).toBe("other");
  });
  it("gives a name the same hue whatever else is chosen",()=>{
    const a=focusRing(activity,{groups:[],slugs:models.slice(0,2).map((entity)=>entity.slug)});
    const b=focusRing(activity,{groups:[],slugs:models.slice(0,3).map((entity)=>entity.slug)});
    expect(a.shares[0].hue).toBe(b.shares.find((share)=>share.key===a.shares[0].key)!.hue);
  });
});
