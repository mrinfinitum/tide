import type {Metadata} from "next";
import {Geist_Mono,Inter_Tight} from "next/font/google";
import {cookies} from "next/headers";
import {SITE_DESCRIPTION,SITE_NAME,SITE_URL} from "@/lib/frontier/site";
import "./globals.css";

// Self-hosted at build time by next/font: visitors' browsers never contact Google.
const display=Inter_Tight({subsets:["latin"],weight:["300","400","500","600"],variable:"--font-display",display:"swap"});
const code=Geist_Mono({subsets:["latin"],weight:["400","500"],variable:"--font-code",display:"swap"});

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
  const savedTheme=(await cookies()).get("tide-theme")?.value;
  const theme=savedTheme==="light"||savedTheme==="dark"?savedTheme:undefined;
  return (
    <html lang="en" data-theme={theme} className={`${display.variable} ${code.variable}`} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
