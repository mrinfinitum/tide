import {describe,expect,it} from "vitest";
import {agentPaymentStories} from "./agents";

const story=(id:string,title:string,publishedAt="2026-12-25T10:00:00Z")=>({id,url:`https://example.org/${id}`,title,sourceName:"Example",publishedAt,summary:null});

describe("agents and payments",()=>{
  it("keeps agent and payment stories and drops price chatter",()=>{
    const stablecoins=[story("a","Coinbase's x402 lets AI agents pay in USDC"),story("b","Tether market cap hits record"),story("c","Visa expands USDC settlement to more banks","2026-12-26T09:00:00Z")];
    const coinbase=[story("a","Coinbase's x402 lets AI agents pay in USDC"),story("d","Stripe's Bridge adds stablecoin accounts","2026-12-24T09:00:00Z")];
    expect(agentPaymentStories([stablecoins,coinbase]).map((s)=>s.id)).toEqual(["c","a","d"]);
  });
  it("does not match words inside other words",()=>{
    expect(agentPaymentStories([[story("e","Visakhapatnam port news"),story("f","Repayments rise")]])).toEqual([]);
  });
});
