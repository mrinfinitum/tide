import {describe,expect,it} from "vitest";
import type {FlowDatum} from "../types/domain";
import {interpretCapitalFlows} from "./interpretation";

const flow=(id:string,label:string,direction:FlowDatum["direction"],isLive=true,leader=false):FlowDatum=>({id,label,direction,strength:1,momentum:isLive?direction==="up"?"Inflow":direction==="down"?"Outflow":"Balanced":"Unavailable",confidence:isLive?80:0,tone:direction==="up"?"positive":direction==="down"?"negative":"neutral",isLive,leader});

describe("plain-English capital-flow interpretation",()=>{
  it("explains a narrow risk-on move without turning it into advice",()=>{const result=interpretCapitalFlows([flow("cash","Cash","down"),flow("stocks","Stocks","flat"),flow("crypto","Crypto","up",true,true),flow("gold","Gold","flat",false)],"7D");expect(result.headline).toBe("Crypto is leading, but the move is narrow.");expect(result.economy).toContain("not broad enough");expect(result.investmentLens).toContain("not an automatic buy");expect(result.unavailable).toEqual(["Gold"]);});
  it("identifies broad risk-taking",()=>{const result=interpretCapitalFlows([flow("cash","Cash","down"),flow("stocks","Stocks","up"),flow("bonds","Bonds","up"),flow("crypto","Crypto","up")],"30D");expect(result.headline).toContain("several areas");expect(result.economy).toContain("feel more confident");});
  it("keeps mixed conditions neutral",()=>{const result=interpretCapitalFlows([flow("cash","Cash","flat"),flow("stocks","Stocks","flat")],"1D");expect(result.headline).toContain("clearer direction");expect(result.investmentLens).toContain("No category");});
});
