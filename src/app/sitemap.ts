import type {MetadataRoute} from "next";
import {allVersions,latestRecords,releases} from "@/lib/frontier/records";
import {absoluteUrl} from "@/lib/frontier/site";
import {TAXONOMY_VERSIONS} from "@/lib/frontier/taxonomy";
import {ENTITIES} from "@/lib/frontier/entities";

export default function sitemap():MetadataRoute.Sitemap{
  const pages=["/","/records","/horizon-2045","/horizon-2045/pages","/gallery","/lounge","/tracker","/taxonomy","/releases","/threat","/news","/ai","/energy","/markets","/economy"]
    .map((path)=>({url:absoluteUrl(path),changeFrequency:path==="/"||path==="/threat"||path==="/news"||path==="/tracker"?"daily" as const:"weekly" as const}));
  const records=latestRecords().map(({record})=>({url:absoluteUrl(`/records/${record.id}`),lastModified:record.revisions.recorded_at}));
  const versions=allVersions().map(({record})=>({url:absoluteUrl(`/records/${record.id}/v${record.revisions.version}`),lastModified:record.revisions.recorded_at}));
  const taxonomy=TAXONOMY_VERSIONS.flatMap((version)=>[{url:absoluteUrl(`/taxonomy/${version.version}`)},...version.entries.map((entry)=>({url:absoluteUrl(`/taxonomy/${version.version}/${entry.slug}`)}))]);
  const frozen=releases().map((release)=>({url:absoluteUrl(`/releases/${release.quarter}`),lastModified:release.frozen_at}));
  const tracked=ENTITIES.map((entity)=>({url:absoluteUrl(`/tracker/${entity.slug}`),changeFrequency:"daily" as const}));
  return [...pages,...records,...versions,...taxonomy,...frozen,...tracked];
}
