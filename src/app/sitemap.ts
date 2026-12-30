import type {MetadataRoute} from "next";
import {allVersions,latestRecords,releases} from "@/lib/frontier/records";
import {absoluteUrl} from "@/lib/frontier/site";
import {TAXONOMY_VERSIONS} from "@/lib/frontier/taxonomy";
import {ENTITIES} from "@/lib/frontier/entities";
import {SITE_PAGES} from "@/lib/frontier/site-pages";
import {spotlightHref} from "@/lib/news/spotlight";
import {SPOTLIGHTS} from "@/lib/news/spotlights";

export default function sitemap():MetadataRoute.Sitemap{
  const pages=SITE_PAGES.map((page)=>({url:absoluteUrl(page.path),changeFrequency:page.changeFrequency}));
  const records=latestRecords().map(({record})=>({url:absoluteUrl(`/records/${record.id}`),lastModified:record.revisions.recorded_at}));
  // Only older versions: the newest version's canonical is the record page itself, and a sitemap lists canonical URLs only.
  const newest=new Map(latestRecords().map(({record})=>[record.id,record.revisions.version]));
  const versions=allVersions().filter(({record})=>newest.get(record.id)!==record.revisions.version)
    .map(({record})=>({url:absoluteUrl(`/records/${record.id}/v${record.revisions.version}`),lastModified:record.revisions.recorded_at}));
  const taxonomy=TAXONOMY_VERSIONS.flatMap((version)=>[{url:absoluteUrl(`/taxonomy/${version.version}`)},...version.entries.map((entry)=>({url:absoluteUrl(`/taxonomy/${version.version}/${entry.slug}`)}))]);
  const frozen=releases().map((release)=>({url:absoluteUrl(`/releases/${release.quarter}`),lastModified:release.frozen_at}));
  const tracked=ENTITIES.map((entity)=>({url:absoluteUrl(`/tracker/${entity.slug}`),changeFrequency:"daily" as const}));
  // The hand-written "In focus" stories are original reporting, so search engines should find them directly.
  const inFocus=SPOTLIGHTS.map((spotlight)=>({url:absoluteUrl(spotlightHref(spotlight.slug)),lastModified:spotlight.checkedAt}));
  return [...pages,...inFocus,...records,...versions,...taxonomy,...frozen,...tracked];
}
