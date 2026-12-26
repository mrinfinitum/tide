import {describe,expect,it} from "vitest";
import {agencyLabel,documentHash,isStablecoinRule,parseDocuments,ruleStage} from "./federal-register";

const raw=(over:Record<string,unknown>={})=>({document_number:"2026-1",title:"GENIUS Act Regulations on Payment Stablecoin Issuance",type:"Proposed Rule",action:"Notice of proposed rulemaking (NPRM).",agencies:[{name:"Treasury Department",id:497,parent_id:null}],publication_date:"2026-08-18",effective_on:null,comments_close_on:"2026-10-17",html_url:"https://www.federalregister.gov/documents/2026/08/18/2026-1/x",abstract:"A",...over});

describe("Federal Register stablecoin rules",()=>{
  it("keeps only documents whose title is about stablecoins",()=>{
    expect(isStablecoinRule({title:"Implementing the Guiding and Establishing National Innovation for U.S. Stablecoins Act"})).toBe(true);
    expect(isStablecoinRule({title:"Regulation Crypto Assets"})).toBe(false);
    const docs=parseDocuments({results:[raw(),raw({document_number:"2026-2",title:"Transfer Agent Rules"})]});
    expect(docs.map((d)=>d.documentNumber)).toEqual(["2026-1"]);
  });
  it("rejects a malformed response instead of guessing",()=>{
    expect(()=>parseDocuments({results:[{title:"Stablecoin"}]})).toThrow();
  });
  it("reads the stage from type, action and effective date",()=>{
    expect(ruleStage({type:"Proposed Rule",action:"Advance notice of proposed rulemaking.",effectiveOn:null},"2026-12-26")).toBe("Advance notice");
    expect(ruleStage({type:"Proposed Rule",action:"Notice of proposed rulemaking.",effectiveOn:null},"2026-12-26")).toBe("Proposed");
    expect(ruleStage({type:"Rule",action:"Interim final rule; request for comments.",effectiveOn:"2026-09-30"},"2026-12-26")).toBe("Interim final");
    expect(ruleStage({type:"Rule",action:"Final rule.",effectiveOn:"2027-01-18"},"2026-12-26")).toBe("Final");
    expect(ruleStage({type:"Rule",action:"Final rule.",effectiveOn:"2027-01-18"},"2027-01-18")).toBe("In force");
  });
  it("names the agency, not its parent department",()=>{
    expect(agencyLabel([{name:"Treasury Department",id:497,parentId:null},{name:"Comptroller of the Currency",id:80,parentId:497}])).toBe("Comptroller of the Currency");
    expect(agencyLabel([{name:"Comptroller of the Currency",id:80,parentId:497},{name:"Federal Deposit Insurance Corporation",id:164,parentId:null}])).toBe("Comptroller of the Currency · Federal Deposit Insurance Corporation");
  });
  it("hashes the same document the same way and a changed one differently",()=>{
    const [doc]=parseDocuments({results:[raw()]});
    expect(documentHash(doc)).toMatch(/^[0-9a-f]{64}$/);
    expect(documentHash(doc)).toBe(documentHash({...doc}));
    expect(documentHash({...doc,effectiveOn:"2027-01-18"})).not.toBe(documentHash(doc));
  });
});
