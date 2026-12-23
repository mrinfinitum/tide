import {describe,expect,it} from "vitest";
import {calculateDirectionalFlow,markFlowLeader,type FlowSignalInput} from "./engine";

const input=(indicator:string,change:number|null,positiveDirection:1|-1=1):FlowSignalInput=>({indicator,change,formattedChange:String(change),scale:10,positiveDirection,source:"Test",observedAt:"2026-08-27",explanation:"Test input."});
const definition={id:"test",label:"Test",minimumCoverage:.5};

describe("directional capital-flow proxies",()=>{
  it("classifies inflow from agreeing positive proxies",()=>{const result=calculateDirectionalFlow(definition,[input("A",8),input("B",10)],"30D");expect(result.flow.direction).toBe("up");expect(result.flow.strength).toBe(2);expect(result.flow.confidence).toBe(100);});
  it("reverses indicators where falling values support inflow",()=>{expect(calculateDirectionalFlow(definition,[input("Yield",-5,-1)],"30D").flow.direction).toBe("up");});
  it("makes inadequate coverage unavailable",()=>{const result=calculateDirectionalFlow({...definition,minimumCoverage:.75},[input("A",5),input("B",null)],"7D");expect(result.flow.isLive).toBe(false);expect(result.flow.momentum).toBe("Unavailable");});
  it("selects the strongest live inflow as leader",()=>{const weak=calculateDirectionalFlow({id:"weak",label:"Weak",minimumCoverage:1},[input("A",2)],"30D");const strong=calculateDirectionalFlow({id:"strong",label:"Strong",minimumCoverage:1},[input("B",9)],"30D");expect(markFlowLeader([weak,strong]).find((item)=>item.leader)?.id).toBe("strong");});
  it("reduces confidence when only one supporting proxy exists",()=>{expect(calculateDirectionalFlow(definition,[input("A",8)],"30D").flow.confidence).toBe(75);});
});
