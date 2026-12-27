import {describe,expect,it} from "vitest";
import type {MetricDatum} from "@/lib/types/domain";
import {energyChain} from "./chain";

const metric=(id:string,value:string)=>({id,label:id,value,change:"",trend:"",direction:"flat",tone:"neutral",source:"FRED",observedAt:"2026-11-01",freshness:"fresh"}) as unknown as MetricDatum;

describe("energy chain",()=>{
  it("takes each link's first card with an observation and never invents one",()=>{
    const chain=energyChain([
      {group:"AI demand",metrics:[metric("capex-total","$400B"),metric("chip-output","+3%")]},
      {group:"Grid and build-out",metrics:[metric("power-output","+1%")]},
      {group:"Electricity prices",metrics:[]},
    ]);
    expect(chain.map((link)=>link.step)).toEqual(["Money","Compute","Power","Build","Price"]);
    expect(chain[0].metric?.value).toBe("$400B");
    expect(chain[1].metric?.id).toBe("chip-output");
    expect(chain[2].metric?.id).toBe("power-output");
    expect(chain[3].metric).toBeNull();
    expect(chain[4].metric).toBeNull();
    expect(chain[2].anchor).toBe("pillar-grid-and-build-out");
  });
});
