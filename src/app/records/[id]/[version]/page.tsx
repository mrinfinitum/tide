import type {Metadata} from "next";
import {notFound} from "next/navigation";
import {RecordView} from "@/components/frontier/record-view";
import {AppShell} from "@/components/layout/app-shell";
import {getRecord,versionsOf} from "@/lib/frontier/records";
import {pageMetadata} from "@/lib/frontier/seo";

type Params={params:Promise<{id:string;version:string}>};

function resolve(id:string,version:string){
  const match=/^v([1-9]\d{0,3})$/.exec(version);
  return match?getRecord(id,Number(match[1])):undefined;
}

export async function generateMetadata({params}:Params):Promise<Metadata>{
  const {id,version}=await params;
  const item=resolve(id,version);
  if(!item)return {title:"Record version not found"};
  const latest=versionsOf(id).at(-1)?.record.revisions.version===item.record.revisions.version;
  // The newest version shares the record's canonical URL; older versions are their own permanent pages.
  return pageMetadata({
    title:`v${item.record.revisions.version}: ${item.record.title}`,
    description:item.record.summary,
    path:latest?`/records/${id}`:`/records/${id}/${version}`,type:"article",publishedTime:item.record.revisions.recorded_at,
    types:{"application/json":`/api/v1/records/${id}.v${item.record.revisions.version}.json`},
  });
}

export default async function RecordVersionPage({params}:Params){
  const {id,version}=await params;
  const item=resolve(id,version);
  if(!item)notFound();
  return <AppShell active="records"><RecordView item={item} accessed={new Date().toISOString()} pinned/></AppShell>;
}
