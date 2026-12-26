// Which incoming observations to store, given what is already stored. Pure, so a job's idempotency is testable:
//  - a value already stored for that date (under any revision) is not written again;
//  - a changed value for a stored date becomes the next revision, never an overwrite (history is preserved);
//  - a new date starts at revision 0.
import type {NormalizedObservation} from "./types";

export interface StoredVersion{observationDate:string;value:number;revisionNumber:number}
export interface PlannedWrite{observationDate:string;releaseDate:string|null;availableAt:string;value:number;revisionNumber:number;sourceTimestamp:string|null}

export function planObservationWrites(incoming:readonly NormalizedObservation[],stored:readonly StoredVersion[]):PlannedWrite[]{
  const byDate=new Map<string,StoredVersion[]>();
  for(const row of stored){const list=byDate.get(row.observationDate)??[];list.push(row);byDate.set(row.observationDate,list);}
  const out:PlannedWrite[]=[];
  for(const o of incoming){
    const versions=byDate.get(o.observationDate)??[];
    if(versions.some((v)=>v.value===o.value))continue;
    const revisionNumber=versions.length?Math.max(...versions.map((v)=>v.revisionNumber))+1:0;
    const write={observationDate:o.observationDate,releaseDate:o.releaseDate,availableAt:o.availableAt,value:o.value,revisionNumber,sourceTimestamp:o.sourceTimestamp};
    out.push(write);
    // A second incoming value for the same date in one batch is planned against the first.
    byDate.set(o.observationDate,[...versions,{observationDate:o.observationDate,value:o.value,revisionNumber}]);
  }
  return out;
}
