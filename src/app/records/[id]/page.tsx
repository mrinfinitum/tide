import type {Metadata} from "next";
import {notFound} from "next/navigation";
import {RecordView} from "@/components/frontier/record-view";
import {AppShell} from "@/components/layout/app-shell";
import {getRecord} from "@/lib/frontier/records";
import {pageMetadata} from "@/lib/frontier/seo";
import {JsonLd} from "@/components/frontier/json-ld";
import {pageGraph} from "@/lib/frontier/structured-data";
import {recordDatasetId} from "@/lib/frontier/presentation";

type Params={params:Promise<{id:string}>};

export async function generateMetadata({params}:Params):Promise<Metadata>{
  const item=getRecord((await params).id);
  if(!item)return {title:"Record not found"};
  const {record,digests}=item;
  return {
    ...pageMetadata({
      title:record.title,
      description:`${record.status==="scenario-2045"?"2045 scenario, not observed. ":""}${record.summary}`,
      path:`/records/${record.id}`,type:"article",publishedTime:record.revisions.recorded_at,
      types:{"application/json":`/api/v1/records/${record.id}.json`},
    }),
    other:{"citation_title":record.title,"citation_publisher":"Frontier Drift","dc.identifier":digests.ni_uri},
  };
}

export default async function RecordPage({params}:Params){
  const item=getRecord((await params).id);
  if(!item)notFound();
  return <AppShell active="records"><JsonLd data={pageGraph({path:`/records/${item.record.id}`,name:item.record.title,description:item.record.summary,kind:"ItemPage",crumb:item.record.id,mainEntity:{"@id":recordDatasetId(item.record)}})}/><RecordView item={item} accessed={new Date().toISOString()} pinned={false}/></AppShell>;
}
