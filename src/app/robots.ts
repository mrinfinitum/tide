import type {MetadataRoute} from "next";
import {absoluteUrl} from "@/lib/frontier/site";

export default function robots():MetadataRoute.Robots{
  return {
    rules:[{userAgent:"*",allow:"/",disallow:["/api/jobs/","/api/guide/","/api/account/","/account"]}],
    sitemap:absoluteUrl("/sitemap.xml"),
  };
}
