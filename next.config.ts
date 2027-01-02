import type {NextConfig} from "next";
import {FEED_IMAGE_HOSTS} from "./src/lib/future-feed/image-hosts";
import {NEWS_IMAGE_ROUTE} from "./src/lib/news/image-hosts";

const isDev=process.env.NODE_ENV==="development";
// The one host search engines should index. Every other host (the vercel.app alias, previews) sends noindex.
const PRODUCTION_HOST="frontierdrift.org";
// The post-approval app (src/app/social) is served on its own host, social.frontierdrift.org, from this same project.
const SOCIAL_HOST=process.env.SOCIAL_HOST||"social.frontierdrift.org";
const onSocialHost=[{type:"host" as const,value:SOCIAL_HOST}];

// Assets are first-party: fonts are self-hosted by next/font, and client code only calls this site's API.
// Exceptions: Google Tag Manager and Google Analytics, for visitor analytics (see app/layout.tsx); and
// tracker pages stream public-domain and freely licensed videos from Wikimedia Commons, only
// when a visitor presses play (they are too large to self-host). Their posters are self-hosted.
const csp=[
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://challenges.cloudflare.com${isDev?" 'unsafe-eval'":""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.google-analytics.com https://*.googletagmanager.com",
  "font-src 'self'",
  "media-src 'self' https://upload.wikimedia.org",
  // Instagram posts in the 2045 feed are embedded only after a visitor presses "Load the post". Cloudflare
  // Turnstile (the bot check on the account forms) runs in its own frame.
  "frame-src https://www.instagram.com https://challenges.cloudflare.com",
  "connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev?[]:["upgrade-insecure-requests"]),
].join("; ");

// The Stablecoins page lives in the Economy hub; the short path points there. /support became /supporters and /columns became /articles, so links
// already shared keep working.
const SITE_REDIRECTS=[{source:"/stablecoins",destination:"/economy/stablecoins",permanent:true},{source:"/horizon",destination:"/horizon-2045",permanent:true},{source:"/support",destination:"/supporters",permanent:true},{source:"/columns",destination:"/articles",permanent:true},
  // In focus was retired on 2 Jan 2027: its story pages (linked from old posts) now open the News desk.
  {source:"/news/in-focus/:slug*",destination:"/news",permanent:true},
  // The retired TIDE macro pages were deleted on 2 Jan 2027; old links open the closest current page.
  {source:"/today",destination:"/",permanent:true},
  {source:"/guide",destination:"/",permanent:true},
  {source:"/liquidity",destination:"/economy",permanent:true},
  {source:"/housing",destination:"/economy",permanent:true},
  {source:"/flows",destination:"/markets",permanent:true},
  {source:"/bitcoin",destination:"/tracker",permanent:true},
  {source:"/research",destination:"/news",permanent:true}];

const nextConfig:NextConfig={
  poweredByHeader:false,
  // 2045 feed images (src/lib/future-feed/image-hosts.ts) are resized and served first-party by /_next/image from their listed hosts
  // and paths. News images come through this site's own route (/api/news-image, which checks NEWS_IMAGE_HOSTS) and are resized the same
  // way; that list outgrew Next.js's limit of 50 remotePatterns. Local images must have no query string, except the news image route's.
  // Redirects are not followed, and results are cached for a week.
  images:{
    // Served as-is, not resized by /_next/image: Vercel's image optimization allowance ran out (every resize returned 402
    // OPTIMIZED_IMAGE_REQUEST_PAYMENT_REQUIRED, so pictures were missing site-wide). Local images are already compressed WebP.
    // News pictures still come through /api/news-image. Remote 2045 feed pictures are not on the img-src list, so the feed shows
    // them only once optimization is turned back on.
    unoptimized:true,
    remotePatterns:FEED_IMAGE_HOSTS.map(({hostname,pathname})=>({protocol:"https" as const,hostname,port:"",pathname})),
    localPatterns:[{pathname:NEWS_IMAGE_ROUTE},{pathname:"/**",search:""}],
    maximumRedirects:0,
    minimumCacheTTL:604800,
    qualities:[75],
  },
  async redirects(){
    return [
      // On the social host, anything but the review pages, sign-in and the API goes back to the main site.
      {source:"/:path((?!review(?:/|$)|posts(?:/|$)|posted(?:/|$)|meta(?:/|$)|x(?:/|$)|social(?:/|$)|account(?:/|$)|api/|_next/|icon|apple-icon|favicon\\.ico|$).*)",has:onSocialHost,destination:`https://${PRODUCTION_HOST}/:path`,permanent:false},
      // Once the social host is set up (SOCIAL_HOST set on Vercel), its pages open there, not under frontierdrift.org/social.
      ...(process.env.SOCIAL_HOST?[{source:"/social/:path*",has:[{type:"host" as const,value:PRODUCTION_HOST}],destination:`https://${SOCIAL_HOST}/:path*`,permanent:false}]:[]),
      ...SITE_REDIRECTS,
    ];
  },
  // The social host's short paths map onto the app's pages under /social.
  async rewrites(){
    return {beforeFiles:[
      {source:"/",has:onSocialHost,destination:"/social"},
      {source:"/review/:id",has:onSocialHost,destination:"/social/review/:id"},
      {source:"/posts/:id",has:onSocialHost,destination:"/social/posts/:id"},
      {source:"/posted",has:onSocialHost,destination:"/social/posted"},
      {source:"/meta",has:onSocialHost,destination:"/social/meta"},
      {source:"/x",has:onSocialHost,destination:"/social/x"},
    ],afterFiles:[],fallback:[]};
  },
  async headers(){
    return [
      {source:"/(.*)",headers:[
        {key:"Content-Security-Policy",value:csp},
        {key:"Strict-Transport-Security",value:"max-age=63072000; includeSubDomains; preload"},
        {key:"X-Content-Type-Options",value:"nosniff"},
        {key:"X-Frame-Options",value:"DENY"},
        {key:"Referrer-Policy",value:"strict-origin-when-cross-origin"},
        {key:"Permissions-Policy",value:"camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()"},
        {key:"Cross-Origin-Opener-Policy",value:"same-origin"},
      ]},
      // Only the production domain is indexed. The vercel.app alias and preview deployments serve the same pages,
      // so they tell crawlers to stay out instead of competing with frontierdrift.org as duplicates.
      {source:"/(.*)",missing:[{type:"host",value:PRODUCTION_HOST}],headers:[{key:"X-Robots-Tag",value:"noindex, nofollow"}]},
      // Record files are content-addressed by their digests: they never change once published.
      {source:"/data/records/:file*",headers:[{key:"Cache-Control",value:"public, max-age=31536000, immutable"},{key:"Access-Control-Allow-Origin",value:"*"}]},
      {source:"/data/releases/:quarter(\\d{4}-Q[1-4])/:file*",headers:[{key:"Cache-Control",value:"public, max-age=31536000, immutable"},{key:"Access-Control-Allow-Origin",value:"*"}]},
    ];
  },
};

export default nextConfig;
