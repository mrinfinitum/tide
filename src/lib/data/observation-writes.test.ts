import {describe,expect,it} from "vitest";
import {planObservationWrites} from "./observation-writes";
import type {NormalizedObservation} from "./types";

const obs=(date:string,value:number):NormalizedObservation=>({symbol:"X",observationDate:date,releaseDate:null,availableAt:"2026-12-26T12:00:00Z",value,revisionNumber:0,sourceTimestamp:`${date}T00:00:00Z`});

describe("planned observation writes",()=>{
  it("writes new dates at revision 0",()=>{
    expect(planObservationWrites([obs("2026-12-25",1)],[]).map((w)=>w.revisionNumber)).toEqual([0]);
  });
  it("is idempotent: running the same batch twice writes nothing the second time",()=>{
    const batch=[obs("2026-12-24",1),obs("2026-12-25",2)];
    const first=planObservationWrites(batch,[]);
    const stored=first.map((w)=>({observationDate:w.observationDate,value:w.value,revisionNumber:w.revisionNumber}));
    expect(planObservationWrites(batch,stored)).toEqual([]);
  });
  it("stores a changed value as the next revision, keeping the old one",()=>{
    const writes=planObservationWrites([obs("2026-12-25",3)],[{observationDate:"2026-12-25",value:2,revisionNumber:0},{observationDate:"2026-12-25",value:2.5,revisionNumber:1}]);
    expect(writes).toEqual([expect.objectContaining({value:3,revisionNumber:2})]);
  });
  it("does not rewrite a value that matches an older revision",()=>{
    expect(planObservationWrites([obs("2026-12-25",2)],[{observationDate:"2026-12-25",value:2,revisionNumber:0},{observationDate:"2026-12-25",value:3,revisionNumber:1}])).toEqual([]);
  });
  it("plans duplicates within one batch once",()=>{
    expect(planObservationWrites([obs("2026-12-25",2),obs("2026-12-25",2)],[])).toHaveLength(1);
  });
});
