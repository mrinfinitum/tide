import {describe,expect,it} from "vitest";
import {moverFor,weeklyMovers,yoyHistory,type MoverPoint,type MoverSpec} from "./movers";

const NOW=new Date("2026-12-26T12:00:00Z");
const pct=(v:number)=>`${v.toFixed(2)}%`;
const ten:MoverSpec={id:"dgs10",label:"10-year Treasury yield",frequency:"daily",unit:"bp",format:pct,source:"FRED DGS10"};
const jobs:MoverSpec={id:"unrate",label:"unemployment rate",frequency:"monthly",unit:"pp",format:(v)=>`${v.toFixed(1)}%`,source:"FRED UNRATE"};

/** Daily points, newest first; value(i) with i=0 the newest. Business days are not modelled: one point per day. */
function daily(count:number,value:(i:number)=>number,newest="2026-12-24",availableAt="2026-12-25T11:00:00Z"):MoverPoint[]{
  const end=Date.parse(`${newest}T00:00:00Z`);
  return Array.from({length:count},(_,i)=>({observationDate:new Date(end-i*86_400_000).toISOString().slice(0,10),value:value(i),availableAt:i===0?availableAt:"2026-01-01T00:00:00Z"}));
}
function monthly(count:number,value:(i:number)=>number,newest="2026-11",availableAt="2026-12-24T13:00:00Z"):MoverPoint[]{
  const [y,m]=newest.split("-").map(Number);
  return Array.from({length:count},(_,i)=>{const total=y*12+(m-1)-i;return {observationDate:`${Math.floor(total/12)}-${String(total%12+1).padStart(2,"0")}-01`,value:value(i),availableAt:i===0?availableAt:"2026-01-01T00:00:00Z"};});
}

describe("weekly movers",()=>{
  it("writes the move as a sentence and scores it against the series' usual move",()=>{
    // Zig-zags 5 bp a month for a year, then rises 10 bp in the latest month: twice its usual move.
    const history=daily(300,(i)=>i<21?4.5+0.1*(21-i)/21:4.5+(Math.floor(i/21)%2?0:0.05));
    const mover=moverFor(ten,history,NOW)!;
    expect(mover.sentence).toBe("10-year Treasury yield +10 bp in a month, now 4.60%");
    expect(mover.ratio).toBeCloseTo(2,1);
    expect(mover.observedAt).toBe("2026-12-24");
  });
  it("skips series with no new reading this week",()=>{
    const history=daily(300,(i)=>4+i*0.001,"2026-12-10","2026-12-11T11:00:00Z");
    expect(moverFor(ten,history,NOW)).toBeNull();
  });
  it("needs at least four earlier moves",()=>{
    expect(moverFor(jobs,monthly(4,(i)=>4+i*0.1),NOW)).toBeNull();
    expect(moverFor(jobs,monthly(14,(i)=>4+(i%2)*0.1),NOW)).not.toBeNull();
  });
  it("ranks by how unusual the move is and caps the list",()=>{
    const calm=monthly(14,(i)=>i===0?4.2:4+(i%2)*0.1);          // +0.2 pp against a usual 0.1 pp: ratio 2
    const jumpy=monthly(14,(i)=>i===0?5:4+(i%2)*0.5);            // +1.0 pp against a usual 0.5 pp: ratio 2… then tie-break
    const quiet=monthly(14,(i)=>4+(i%2)*0.1);                    // −0.1 pp against 0.1: ratio 1
    const list=weeklyMovers([{spec:{...jobs,id:"b"},history:jumpy},{spec:{...jobs,id:"a"},history:calm},{spec:{...jobs,id:"c"},history:quiet}],NOW,2);
    expect(list.map((m)=>m.id)).toEqual(["a","b"]);
  });
  it("is reproducible: the same observations give the same list",()=>{
    const entries=[{spec:jobs,history:monthly(14,(i)=>4+(i%3)*0.1)}];
    expect(weeklyMovers(entries,NOW)).toEqual(weeklyMovers(entries,NOW));
  });
  it("turns an index into a year-over-year history",()=>{
    const yoy=yoyHistory(monthly(25,(i)=>100*1.02**(24-i)),"monthly");
    expect(yoy).toHaveLength(13);
    expect(yoy[0].value).toBeCloseTo((1.02**12-1)*100,6);
    expect(yoy[0].availableAt).toBe("2026-12-24T13:00:00Z");
  });
});
