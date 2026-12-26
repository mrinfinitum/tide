import {describe,expect,it} from "vitest";
import {buildStablecoinBrief} from "./brief";
import type {StablecoinView} from "./view";

const view=(over:Partial<StablecoinView>={}):StablecoinView=>({total:{value:250e9,date:"2026-12-25"},changes:[{days:7,percent:0.4,absolute:1e9},{days:30,percent:2.04,absolute:5e9},{days:365,percent:20,absolute:41.7e9}],history:[],coins:[],chains:[],otherChains:null,peg:{band:0.01,off:[],checked:3,priceDate:"2026-12-25"},stale:false,...over});

describe("stablecoin brief",()=>{
  it("describes growth in dollars and percent",()=>{
    const brief=buildStablecoinBrief(view());
    expect(brief.state).toBe("SUPPLY GROWING");
    expect(brief.summary).toBe("+$5.0B in 30 days (+2.0%), to $250B across USDT, USDC, DAI on 2026-12-25.");
  });
  it("reads a small move as flat and a fall as shrinking",()=>{
    expect(buildStablecoinBrief(view({changes:[{days:30,percent:0.5,absolute:1.2e9}]})).state).toBe("SUPPLY FLAT");
    expect(buildStablecoinBrief(view({changes:[{days:30,percent:-3,absolute:-7.7e9}]})).summary).toMatch(/^−\$7\.7B in 30 days \(−3\.0%\)/);
  });
  it("says so when data is missing or stale instead of reading it",()=>{
    expect(buildStablecoinBrief(view({total:null})).state).toBe("NO DATA YET");
    expect(buildStablecoinBrief(view({stale:true})).state).toBe("DATA STALE");
  });
  it("puts a coin off its peg first in what to watch",()=>{
    const brief=buildStablecoinBrief(view({peg:{band:0.01,off:[{key:"USDC",name:"USD Coin",issuer:"Circle",supply:1,share:1,price:{value:0.98,date:"2026-12-25",stale:false},offPeg:true}],checked:3,priceDate:"2026-12-25"}}));
    expect(brief.watch[0]).toBe("USDC off its peg at the latest daily price");
  });
});
