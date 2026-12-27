import type {Metadata} from "next";
import localFont from "next/font/local";
import {cookies,headers} from "next/headers";
import Script from "next/script";
import {ConsentBanner} from "@/components/layout/consent";
import {CONSENT_COOKIE,GTM_INIT,GTM_SRC,parseConsent} from "@/lib/frontier/consent";
import {effectiveConsent,gpcRequested} from "@/lib/frontier/legal";
import {SITE_DESCRIPTION,SITE_NAME,SITE_URL} from "@/lib/frontier/site";
import {JsonLd} from "@/components/frontier/json-ld";
import {siteGraph} from "@/lib/frontier/structured-data";
import "./globals.css";

// Fonts are files in the repository (Latin variable fonts from Fontsource, SIL Open Font License; see
// src/app/fonts/LICENSE-*.txt), so builds never download anything and visitors' browsers never contact Google.
const display=localFont({src:"./fonts/inter-tight-latin.woff2",weight:"100 900",style:"normal",variable:"--font-display",display:"swap"});
const code=localFont({src:"./fonts/geist-mono-latin.woff2",weight:"100 900",style:"normal",variable:"--font-code",display:"swap"});

// Google Tag Manager, loaded on production builds only so local development never sends analytics, and only
// for visitors who accepted it in the consent banner. The security policy in next.config.ts allows exactly
// these Google hosts.
const ANALYTICS=process.env.NODE_ENV==="production";

export const metadata:Metadata={
  metadataBase:new URL(SITE_URL),
  title:{default:`${SITE_NAME} · Technology risk index, 2026–2045`,template:`%s · ${SITE_NAME}`},
  description:SITE_DESCRIPTION,
  applicationName:SITE_NAME,
  openGraph:{title:SITE_NAME,description:SITE_DESCRIPTION,type:"website",siteName:SITE_NAME},
  twitter:{card:"summary_large_image",title:SITE_NAME,description:SITE_DESCRIPTION},
  alternates:{types:{"text/plain":"/llms.txt","text/markdown":"/llms-full.txt","application/json":"/api/v1/releases/latest.json"}},
};

export default async function RootLayout({children,modal}:LayoutProps<"/">){
  const jar=await cookies();
  const savedTheme=jar.get("tide-theme")?.value;
  // A Global Privacy Control signal (Sec-GPC: 1) counts as declining analytics, whatever the cookie says.
  const gpc=gpcRequested((await headers()).get("sec-gpc"));
  const consent=effectiveConsent(parseConsent(jar.get(CONSENT_COOKIE)?.value),gpc);
  const theme=savedTheme==="light"||savedTheme==="dark"?savedTheme:undefined;
  return (
    <html lang="en" data-theme={theme} data-scroll-behavior="smooth" className={`${display.variable} ${code.variable}`} suppressHydrationWarning>
      <body>
        <JsonLd data={siteGraph()}/>
        {children}
        {modal}
        <ConsentBanner initial={consent} analytics={ANALYTICS} gpc={gpc}/>
        {ANALYTICS&&consent==="granted"&&<>
          <Script id="gtm-init" strategy="afterInteractive">{GTM_INIT}</Script>
          <Script id="gtm" strategy="afterInteractive" src={GTM_SRC}/>
        </>}
      </body>
    </html>
  );
}
