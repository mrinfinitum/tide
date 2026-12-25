import {describe,expect,it} from "vitest";
import {MAX_WATCH,STARTER_WATCHLIST,parseWatchlist,serializeWatchlist} from "./watchlist";

const known=new Set(["openai","anthropic","nvidia","elon-musk","bitcoin",...Array.from({length:20},(_,i)=>`n${i}`)]);

describe("watchlist cookie",()=>{
  it("keeps known slugs in order, without duplicates",()=>{
    expect(parseWatchlist("bitcoin.openai.bitcoin.unknown.BAD..nvidia",known)).toEqual({slugs:["bitcoin","openai","nvidia"],starter:false});
  });
  it("gives the starter list when there is no usable cookie, and an empty chosen list for none",()=>{
    expect(parseWatchlist(undefined,known)).toEqual({slugs:[...STARTER_WATCHLIST],starter:true});
    expect(parseWatchlist("unknown.also-unknown",known).starter).toBe(true);
    expect(parseWatchlist("none",known)).toEqual({slugs:[],starter:false});
  });
  it("caps the list and round-trips through serialize",()=>{
    const many=Array.from({length:20},(_,i)=>`n${i}`);
    const parsed=parseWatchlist(serializeWatchlist(many),known);
    expect(parsed.slugs).toHaveLength(MAX_WATCH);
    expect(serializeWatchlist([])).toBe("none");
    expect(serializeWatchlist(["openai","openai","nvidia"])).toBe("openai.nvidia");
  });
});
