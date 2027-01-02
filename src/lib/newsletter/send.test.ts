import {afterEach,beforeEach,describe,expect,it,vi} from "vitest";

vi.mock("server-only",()=>({}));
const deliver=vi.hoisted(()=>vi.fn());
const store=vi.hoisted(()=>({nextApproved:vi.fn(),claimRecipient:vi.fn(),deliveriesToday:vi.fn(),finishDelivery:vi.fn(),releaseClaim:vi.fn(),closeIssueIfDone:vi.fn(),tablesMissing:()=>false}));
const makeDraft=vi.hoisted(()=>vi.fn());
vi.mock("@/lib/account/email",()=>({deliver}));
vi.mock("./issue-store",()=>store);
vi.mock("./issue-draft",()=>({makeDraft}));

import {GET} from "@/app/api/jobs/newsletter/route";
import {sealEmail} from "./crypto";
import {buildIssue,issueHash} from "./issue";
import {sendApprovedIssue,sendTest} from "./send";
import {emailHash} from "@/lib/account/tokens";

const KEY="k".repeat(64);
const ID="00000000-0000-4000-8000-000000000001";
const NOW=new Date("2027-01-08T13:20:00Z");
const content=JSON.stringify(buildIssue({to:NOW,records:[],stories:[],signals:[],forecasts:[],readings:[]}));
const words={subject:"The Frontier Brief",intro:"Hello",content};
const issue={id:ID,weekEnd:"2027-01-08",status:"approved",...words,contentHash:issueHash(words),approvedHash:issueHash(words),approvedAt:null,sentAt:null,delivered:0,problems:0} as const;
const people=(n:number)=>Array.from({length:n},(_,i)=>({id:`00000000-0000-4000-8000-00000000010${i}`,emailSealed:sealEmail(`reader${i}@example.com`,KEY)}));
const queue=(list:ReturnType<typeof people>)=>{const left=[...list];store.claimRecipient.mockImplementation(async()=>left.shift()??null);};
const send=()=>sendApprovedIssue(NOW,0);

beforeEach(()=>{
  vi.clearAllMocks();
  const on={NEWSLETTER_ENABLED:"1",DATABASE_URL:"postgres://test",EMAIL_HASH_KEY:KEY,ACCOUNT_RATE_KEY:KEY,RESEND_API_KEY:"test",EMAIL_FROM:"brief@example.com",NEWSLETTER_POSTAL_ADDRESS:"PO Box 1, Example",NEWSLETTER_DAILY_CAP:"60",CRON_SECRET:"s".repeat(40)};
  for(const [name,value] of Object.entries(on))vi.stubEnv(name,value);
  store.nextApproved.mockResolvedValue(issue);store.deliveriesToday.mockResolvedValue(0);store.closeIssueIfDone.mockResolvedValue(true);
  deliver.mockResolvedValue({ok:true});
  queue(people(2));
});
afterEach(()=>vi.unstubAllEnvs());

describe("sending an approved issue",()=>{
  it("sends one message to each subscriber, then closes the issue",async()=>{
    expect(await send()).toMatchObject({status:"sent",sent:2,failed:0,unknown:0});
    expect(deliver.mock.calls.map((call)=>call[0])).toEqual(["reader0@example.com","reader1@example.com"]);
    expect(store.finishDelivery.mock.calls.map((call)=>call[2])).toEqual(["sent","sent"]);
  });
  it("gives each message its own one-click unsubscribe headers and repeat-proof key",async()=>{
    await send();
    const [first,second]=deliver.mock.calls.map((call)=>call[3]);
    expect(first.headers["List-Unsubscribe-Post"]).toBe("List-Unsubscribe=One-Click");
    expect(first.headers["List-Unsubscribe"]).toMatch(/^<https?:\/\/[^>]+\/api\/newsletter\/unsubscribe\?t=[^>]+>$/);
    expect(first.headers["List-Unsubscribe"]).not.toBe(second.headers["List-Unsubscribe"]);
    expect(first.idempotencyKey).not.toBe(second.idempotencyKey);
    expect(deliver.mock.calls[0][2]).toContain("PO Box 1, Example");
  });
  it.each(["NEWSLETTER_ENABLED","NEWSLETTER_POSTAL_ADDRESS","RESEND_API_KEY","EMAIL_HASH_KEY"])("sends nothing without %s",async(name)=>{
    vi.stubEnv(name,"");
    expect((await send()).status).toBe("blocked");
    expect(store.claimRecipient).not.toHaveBeenCalled();
    expect(deliver).not.toHaveBeenCalled();
  });
  it("sends nothing when no issue is approved",async()=>{
    store.nextApproved.mockResolvedValue(null);
    expect((await send()).status).toBe("nothing-approved");
    expect(deliver).not.toHaveBeenCalled();
  });
  it("refuses an issue that is not exactly what was approved",async()=>{
    store.nextApproved.mockResolvedValue({...issue,intro:"Changed after approval"});
    expect((await send()).status).toBe("refused");
    expect(store.claimRecipient).not.toHaveBeenCalled();
    expect(deliver).not.toHaveBeenCalled();
  });
  it("stops at the daily cap, counting what already went out today",async()=>{
    vi.stubEnv("NEWSLETTER_DAILY_CAP","3");store.deliveriesToday.mockResolvedValue(2);store.closeIssueIfDone.mockResolvedValue(false);
    expect(await send()).toMatchObject({status:"sending",sent:1});
    expect(deliver).toHaveBeenCalledTimes(1);
  });
  it.each([429,500,401])("gives the claim back and stops when Resend answers %i",async(status)=>{
    deliver.mockResolvedValue({ok:false,error:`Resend answered ${status}`,status});
    expect((await send()).status).toBe("stopped");
    expect(deliver).toHaveBeenCalledTimes(1);
    expect(store.releaseClaim).toHaveBeenCalledTimes(1);
    expect(store.finishDelivery).not.toHaveBeenCalled();
  });
  it("marks a timeout unknown, keeps the claim so it is never retried, and carries on",async()=>{
    deliver.mockResolvedValueOnce({ok:false,error:"No answer"});
    expect(await send()).toMatchObject({sent:1,unknown:1});
    expect(store.releaseClaim).not.toHaveBeenCalled();
    expect(store.finishDelivery.mock.calls.map((call)=>call[2])).toEqual(["unknown","sent"]);
  });
  it("marks one refused address failed and carries on",async()=>{
    deliver.mockResolvedValueOnce({ok:false,error:"Resend answered 422",status:422});
    expect(await send()).toMatchObject({sent:1,failed:1});
  });
});

describe("the editor's test message",()=>{
  it("goes only to the signed-in editor's own address",async()=>{
    vi.stubEnv("ADMIN_EMAILS","one@example.com, two@example.com");
    expect((await sendTest(issue,emailHash("two@example.com",KEY))).ok).toBe(true);
    expect(deliver.mock.calls.map((call)=>call[0])).toEqual(["two@example.com"]);
    expect((await sendTest(issue,emailHash("stranger@example.com",KEY))).ok).toBe(false);
    expect(deliver).toHaveBeenCalledTimes(1);
  });
});

describe("the morning job",()=>{
  const call=(secret:string|null)=>GET(new Request("http://localhost/api/jobs/newsletter",{headers:secret?{authorization:`Bearer ${secret}`}:{}}));
  it("refuses a caller without the job secret",async()=>{
    expect((await call(null)).status).toBe(401);
    expect((await call("wrong")).status).toBe(401);
    expect(store.nextApproved).not.toHaveBeenCalled();
  });
  it("does nothing at all while the newsletter is switched off",async()=>{
    vi.stubEnv("NEWSLETTER_ENABLED","");
    expect(await (await call("s".repeat(40))).json()).toEqual({status:"off"});
    expect(store.nextApproved).not.toHaveBeenCalled();
    expect(makeDraft).not.toHaveBeenCalled();
    expect(deliver).not.toHaveBeenCalled();
  });
});
