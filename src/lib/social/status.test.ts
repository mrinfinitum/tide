import {describe,expect,it} from "vitest";
import {currentDecision,decisionAllowed,isApproved,postState,type DecisionRef,type VersionRef} from "./status";

const H1="1".repeat(64),H2="2".repeat(64);
const v1:VersionRef={id:"v1",postId:"p",number:1,contentHash:H1,createdAt:"2027-01-01T10:00:00Z"};
const v2:VersionRef={id:"v2",postId:"p",number:2,contentHash:H2,createdAt:"2027-01-01T12:00:00Z"};
const decide=(version:VersionRef,decision:"accept"|"reject"|"drop",at:string,hash=version.contentHash):DecisionRef=>({versionId:version.id,contentHash:hash,decision,changeRequest:decision==="reject"?"Change it":null,decidedAt:at,decidedBy:"owner"});

describe("approval",()=>{
  it("approves the newest version the owner accepted",()=>{
    expect(isApproved(v1,[v1],[decide(v1,"accept","2027-01-01T11:00:00Z")])).toBe(true);
  });

  it("does not carry an approval over to a new version",()=>{
    const decisions=[decide(v1,"accept","2027-01-01T11:00:00Z")];
    expect(isApproved(v1,[v1,v2],decisions)).toBe(false);
    expect(isApproved(v2,[v1,v2],decisions)).toBe(false);
  });

  it("uses the latest decision, so a later reject ends an approval",()=>{
    const decisions=[decide(v1,"accept","2027-01-01T11:00:00Z"),decide(v1,"reject","2027-01-01T11:30:00Z")];
    expect(isApproved(v1,[v1],decisions)).toBe(false);
    expect(currentDecision(v1,decisions)?.decision).toBe("reject");
  });

  it("ignores a decision recorded for a different hash",()=>{
    expect(isApproved(v1,[v1],[decide(v1,"accept","2027-01-01T11:00:00Z",H2)])).toBe(false);
  });
});

describe("postState",()=>{
  it("walks a post through the queue",()=>{
    expect(postState("p",[v1],[],new Set(),[])).toBe("draft");
    expect(postState("p",[v1],[],new Set(["v1"]),[])).toBe("waiting");
    const rejected=[decide(v1,"reject","2027-01-01T11:00:00Z")];
    expect(postState("p",[v1],rejected,new Set(["v1"]),[])).toBe("changes-requested");
    expect(postState("p",[v1,v2],rejected,new Set(["v1","v2"]),[])).toBe("waiting");
    const accepted=[...rejected,decide(v2,"accept","2027-01-01T13:00:00Z")];
    expect(postState("p",[v1,v2],accepted,new Set(["v1","v2"]),[])).toBe("approved");
    expect(postState("p",[v1,v2],accepted,new Set(["v1","v2"]),[{versionId:"v2",contentHash:H2,platform:"x",url:null,reportedAt:"2027-01-01T18:00:00Z"}])).toBe("published");
  });
});

describe("reject completely",()=>{
  it("marks the post rejected and never approved",()=>{
    const decisions=[decide(v1,"accept","2027-01-01T11:00:00Z"),decide(v1,"drop","2027-01-01T11:30:00Z")];
    expect(isApproved(v1,[v1],decisions)).toBe(false);
    expect(postState("p",[v1],decisions,new Set(["v1"]),[])).toBe("rejected");
  });

  it("lets a newer version start over in the queue",()=>{
    const decisions=[decide(v1,"drop","2027-01-01T11:00:00Z")];
    expect(postState("p",[v1,v2],decisions,new Set(["v1","v2"]),[])).toBe("waiting");
  });
});

describe("decisionAllowed",()=>{
  it("refuses a stale page and a superseded version",()=>{
    expect(decisionAllowed(v2,H2,[v1,v2])).toEqual({ok:true});
    expect(decisionAllowed(v2,H1,[v1,v2]).ok).toBe(false);
    expect(decisionAllowed(v1,H1,[v1,v2]).ok).toBe(false);
  });
});
