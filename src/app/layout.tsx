import type {Metadata} from "next";
import {Geist_Mono,Inter_Tight} from "next/font/google";
import {cookies} from "next/headers";
import Script from "next/script";
import {ConsentBanner} from "@/components/layout/consent";
import {CONSENT_COOKIE,GTM_INIT,GTM_SRC,parseConsent} from "@/lib/frontier/consent";
import {SITE_DESCRIPTION,SITE_NAME,SITE_URL} from "@/lib/frontier/site";
import "./globals.css";

// Self-hosted at build time by next/font: visitors' browsers never contact Google.
const display=Inter_Tight({subsets:["latin"],weight:["300","400","500","600"],variable:"--font-display",display:"swap"});
const code=Geist_Mono({subsets:["latin"],weight:["400","500"],variable:"--font-code",display:"swap"});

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
  alternates:{types:{"text/plain":"/llms.txt","application/json":"/api/v1/releases/latest.json"}},
};

export default async function RootLayout({children}:Readonly<{children:React.ReactNode}>){
  const jar=await cookies();
  const savedTheme=jar.get("tide-theme")?.value;
  const consent=parseConsent(jar.get(CONSENT_COOKIE)?.value);
  const theme=savedTheme==="light"||savedTheme==="dark"?savedTheme:undefined;
  return (
    <html lang="en" data-theme={theme} data-scroll-behavior="smooth" className={`${display.variable} ${code.variable}`} suppressHydrationWarning>
      <body>
        {children}
        <ConsentBanner initial={consent} analytics={ANALYTICS}/>
        {ANALYTICS&&consent==="granted"&&<>
          <Script id="gtm-init" strategy="afterInteractive">{GTM_INIT}</Script>
          <Script id="gtm" strategy="afterInteractive" src={GTM_SRC}/>
        </>}
      </body>
    </html>
  );
}
