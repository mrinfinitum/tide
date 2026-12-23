import type { Metadata } from "next";
import {Inter_Tight} from "next/font/google";
import {cookies} from "next/headers";
import "./globals.css";

// Self-hosted at build time by next/font: visitors' browsers never contact Google.
const display=Inter_Tight({subsets:["latin"],weight:["300","400","500","600"],variable:"--font-display",display:"swap"});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "TIDE — AI Threat Intelligence", template: "%s — TIDE" },
  description: "A private dashboard tracking AI threats to people and systems, and the economics behind them.",
  openGraph: {
    title: "TIDE — AI Threat Intelligence",
    description: "Track AI threats to people, work, and critical systems.",
    type: "website",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "TIDE AI Threat Intelligence" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "TIDE — AI Threat Intelligence",
    description: "Track AI threats to people, work, and critical systems.",
    images: ["/og.png"],
  },
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const savedTheme=(await cookies()).get("tide-theme")?.value;
  const theme=savedTheme==="light"||savedTheme==="dark"?savedTheme:undefined;
  return (
    <html lang="en" data-theme={theme} className={display.variable} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
