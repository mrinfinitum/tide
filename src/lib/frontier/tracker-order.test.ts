import {describe,expect,it} from "vitest";
import {applyOrder,moveBefore,moveBy,parseTrackerOrder,serializeTrackerOrder,withGroupOrder} from "./tracker-order";

const known={leaders:["elon-musk","sam-altman","jensen-huang"],models:["claude","gpt"]};

describe("tracker order",()=>{
  it("parses known groups and slugs only, without duplicates",()=>{
    expect(parseTrackerOrder("leaders:sam-altman.elon-musk.sam-altman.nobody|models:gpt|bogus:x|leaders:jensen-huang",known))
      .toEqual({leaders:["sam-altman","elon-musk"],models:["gpt"]});
    expect(parseTrackerOrder(undefined,known)).toEqual({});
    expect(parseTrackerOrder("leaders:<script>",known)).toEqual({leaders:[]});
  });
  it("round-trips through the cookie format",()=>{
    const order={leaders:["jensen-huang","elon-musk"],models:["gpt","claude"]};
    expect(parseTrackerOrder(serializeTrackerOrder(order),known)).toEqual(order);
    expect(serializeTrackerOrder({leaders:[]})).toBe("");
  });
  it("applies a saved order and keeps unsaved names in their default order after it",()=>{
    const items=["elon-musk","sam-altman","jensen-huang","new-name"];
    expect(applyOrder(items,["jensen-huang","elon-musk"],(s)=>s)).toEqual(["jensen-huang","elon-musk","sam-altman","new-name"]);
    expect(applyOrder(items,undefined,(s)=>s)).toEqual(items);
  });
  it("moves a card to another card's place, or by a step",()=>{
    expect(moveBefore(["a","b","c","d"],"a","c")).toEqual(["b","c","a","d"]);
    expect(moveBefore(["a","b","c","d"],"d","b")).toEqual(["a","d","b","c"]);
    expect(moveBy(["a","b","c"],"a",-1)).toEqual(["a","b","c"]);
    expect(moveBy(["a","b","c"],"a",1)).toEqual(["b","a","c"]);
  });
  it("replaces one group in a raw cookie and can clear it",()=>{
    expect(withGroupOrder("leaders:a.b|models:c","leaders",["b","a"])).toBe("models:c|leaders:b.a");
    expect(withGroupOrder("leaders:a.b|models:c","leaders",null)).toBe("models:c");
    expect(withGroupOrder(undefined,"models",["c"])).toBe("models:c");
  });
});
