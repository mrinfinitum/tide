import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {expect,it,vi} from "vitest";
import {parseContent} from "@/lib/social/content";
import {still} from "@/lib/social/test-fixtures";
import type {PostBundle,StoredVersion} from "@/lib/social/store";
vi.mock("server-only",()=>({}));
vi.mock("next/navigation",()=>({useRouter:()=>({push:vi.fn()})}));
vi.mock("@/app/social/actions",()=>({acceptWithEdits:vi.fn(),dropVersion:vi.fn(),rejectVersion:vi.fn()}));
import {PostReview} from "./post-review";

const parsed=parseContent(still);
if(!parsed.ok)throw new Error(parsed.errors.join("; "));
const content=parsed.content;
const version=(number:number):StoredVersion=>({id:`v${number}`,postId:"p",number,content,contentHash:String(number).repeat(64),flags:[],
  note:number>1?"The sky is brighter now.":null,createdAt:"2027-01-02T12:00:00Z"});
const reject={versionId:"v1",contentHash:"1".repeat(64),decision:"reject" as const,changeRequest:"Make the sky brighter",decidedAt:"2027-01-02T18:00:00Z",decidedBy:"owner"};
const show=(versions:StoredVersion[],decisions:PostBundle["decisions"])=>{
  const latest=versions.at(-1)!;
  const bundle={id:"p",label:"Sky tower",createdAt:latest.createdAt,versions,latest,sentVersionIds:new Set<string>(),media:{},decisions,publications:[],withdrawals:[],state:"waiting"} as unknown as PostBundle;
  return renderToStaticMarkup(createElement(PostReview,{bundle,version:latest}));
};

it("warns on a post that was sent back and hasn't changed, and offers no plain Accept",()=>{
  const html=show([version(1)],[reject]);
  expect(html).toContain("Not changed yet");
  expect(html).toContain("Make the sky brighter");
  expect(html).toContain("Accept it anyway");
  expect(html).not.toContain("Accept v1");
});
it("says a new version has changed, with what was asked for and the note, and offers Accept",()=>{
  const html=show([version(1),version(2)],[reject]);
  expect(html).toContain("Changed since you sent it back");
  expect(html).toContain("Make the sky brighter");
  expect(html).toContain("The sky is brighter now.");
  expect(html).toContain("Accept v2");
  expect(html).not.toContain("Accept it anyway");
});
it("shows neither on a post that was never sent back",()=>{
  const html=show([version(1)],[]);
  expect(html).not.toMatch(/Not changed yet|Changed since/);
  expect(html).toContain("Accept v1");
});
