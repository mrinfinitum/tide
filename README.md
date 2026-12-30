# Frontier Drift

A non-commercial, citation-grade index of emerging-technology risk, from the 2026 baseline to 2045, at frontierdrift.org (served from https://tide-jade.vercel.app until DNS cutover). It grew out of TIDE, whose live threat pipeline still runs underneath it.

## Records and releases

- **Records** live in `public/data/records/REC-YYYY-NNNN.vN.json`. A version is never edited: corrections add `vN+1` with `supersedes` pointing back. Every non-scenario record cites at least one real source with its retrieval time and the SHA-256 of the page as retrieved.
- **Status is explicit.** `verified` records describe reported events. `scenario-2045` records and the `FC-` forecasts in `src/lib/frontier/forecasts.ts` are modeled futures and are labeled as such everywhere, including the JSON.
- **Taxonomy** (`src/lib/frontier/taxonomy.ts`) is versioned; retired codes keep resolving and point to replacements.
- **Digests**: each record file gets SHA-256, an RFC 6920 `ni:` URI and a CIDv1 (raw, sha2-256; computed, not pinned to IPFS). DIDs use the `did:web` method, a W3C CCG draft. DOIs are not assigned yet and stay `null`.
- `npm run manifests` validates everything and writes `src/lib/frontier/generated/index.json`, which the app bundles. `npm run manifests:check` (also `prebuild` and CI) fails if anything is stale or a frozen file changed.
- **Freezing a quarter**: `node scripts/build-manifests.ts --freeze 2026-Q4 --notes "..."` writes `records.jsonl`, `NOTES.md` and `manifest.sha256` under `public/data/releases/2026-Q4/`. Frozen releases are immutable and served with year-long immutable caching.

Machine-readable entry points: `/llms.txt` (a proposed convention), `/api/v1/releases/latest.json`, `/api/v1/records/{id}.json` and `{id}.vN.json`, `/.well-known/did.json`, `/sitemap.xml`.

`NEXT_PUBLIC_SITE_URL` sets canonical URLs; it defaults to the Vercel deployment until the domain is cut over. Record identifiers always use frontierdrift.org.

## Tracker

`/tracker` counts which companies, leaders, models, crypto networks and physical-AI programs appear in stored headlines over seven days, using free deterministic keyword matching (`src/lib/frontier/entities.ts`). Tracker-only feeds store stories that do not involve AI; the tagger marks those not relevant, so they never move the threat index.

# TIDE threat pipeline

TIDE tracks how much measurable pressure artificial intelligence is putting on people, work, and the systems people depend on, alongside the economics of that disruption. It is built with Next.js, TypeScript, Tailwind CSS, Neon/PostgreSQL, and Zod, and runs at no cost: tagging uses local keyword rules, and the jobs fit Vercel's free Hobby plan.

## Threat pipeline

1. **Collect** (`/api/jobs/ingest/news`, daily at 10:00–10:59 UTC). Pulls 27 public sources defined in `src/lib/threat/sources.ts`: tech and AI press (Ars Technica, The Verge, Wired, MIT Technology Review, TechCrunch, The Guardian, 404 Media, BBC, NPR, ARTnews, Hacker News), arXiv AI safety research (via the arXiv API — thank you to arXiv for use of its open access interoperability), breaking aggregators (six Google News topic searches, GDELT, and the Armageddon Clock "Control Briefing" page, parsed from HTML because it has no feed; stories link to their original publishers), incidents and official sources (AI Incident Database, CISA, NIST), and company feeds (OpenAI, Google AI, Microsoft AI, NVIDIA). General-interest feeds must mention AI before a story is stored. `news_items` is append-only and keeps each story's publication time and the time TIDE first saw it (`available_at`).
2. **Tag** (`/api/jobs/classify/news`, daily at 11:00–11:59 UTC). By default, free keyword rules in `src/lib/threat/keyword-tagger.ts` tag each untagged story from the last seven days with a stage, harm target, domains, and up to three threat signals. A category needs a matching phrase in the headline, or two distinct phrases in headline and summary. Severity runs 1–3 (keywords never assign Critical), and each signal's rationale lists the phrases that matched. Rows are stored as `keyword-rules-v1` under version 1001.
3. **Score** (`/api/jobs/score/threat`, daily at 12:00–12:59 UTC). `computeThreatIndex` in `src/lib/threat/engine.ts` is deterministic and never calls a model. Each signal contributes severity × stage × source × recency decay (three-day half-life). Category pressure saturates toward 100. The index is 0.7 × weighted breadth across eight categories plus 0.3 × the hottest category. Only stories fetched and classified before `as_of` count. Snapshots in `threat_index_snapshots` keep every contribution and the classification IDs used.

The eight categories are jobs and economic disruption, surveillance and tracking, cyber and critical systems, deepfakes and misinformation, model safety and control, arts and creative work, concentration of power, and physical and health harm.

The **Threat** page shows the live index, category scores, the stories that moved it, a 30-day trend, and FRED labor and market series (unemployment, initial claims, payrolls, Nasdaq) that show whether disruption is reaching official data. The **News** desk lists the week's stories with filters by threat category, domain, and relevance. Stale feeds and missing data are labeled, never back-filled.

Changing a weight or label that affects scoring requires bumping `THREAT_INDEX_VERSION`. Changing a keyword rule requires bumping `KEYWORD_TAGGER_VERSION`, and changing the Claude prompt or schema requires bumping `CLASSIFIER_PROMPT_VERSION`. Either retags stories under the new version and keeps the old rows.

### Schedule

Vercel's Hobby plan allows each cron job to run once a day and may start it anywhere within its scheduled UTC hour, so each step has its own hour: collect at 10, tag at 11, score at 12 (FRED ingestion at 11, the macro score at 12). The news feeds count as stale after 27 hours without a completed run. Run any job by hand with `curl -X POST -H "Authorization: Bearer $CRON_SECRET" <site>/api/jobs/ingest/news`.

### Optional: Claude tagging (paid)

Claude tagging is off by default because each story costs API credits. To switch it on, set `THREAT_TAGGER=claude` and `ANTHROPIC_API_KEY` on the server (server-only, never sent to the browser). `THREAT_CLASSIFIER_MODEL` picks the model (default `claude-opus-5-5`). Claude tags are stored under their own prompt version, so they never mix with keyword tags in one index. Each Claude run tags at most 30 stories.

The daily "In focus" drafts (`/api/jobs/spotlight`) are off by default too. Each morning, after the news is scored, the job groups two days of stored headlines into stories by how many publishers covered them. Claude then picks up to three worth a panel, researches each with web search and page fetches, and drafts it. The code checks every claim: a source must be a page Claude actually opened in that run, and a "reported" claim needs a primary source or two publishers. Drafts wait on the private editors' page `/account/in-focus`, and only an approved draft appears on the News desk. To switch it on, apply migration `202612300028_spotlight_drafts.sql`, then set `SPOTLIGHT_DRAFTS_ENABLED=1` and `ANTHROPIC_API_KEY` on the server. `SPOTLIGHT_MODEL` picks the model (default `claude-opus-5-5`), and `SPOTLIGHT_DAILY_STORIES` lowers the daily limit (at most 3). Each story is capped at 5 searches and 8 page fetches.

## Retired macro pages

Today, Guide, Liquidity, Housing, Flows, Bitcoin, and Research are no longer in the navigation but remain routable. The five-minute crypto ingestion cron was removed; FRED ingestion and the daily macro score job still run because Economy, Markets, and the Threat page use FRED series. The original macro documentation follows.

---

TIDE is a private personal economic intelligence dashboard built with Next.js, TypeScript, Tailwind CSS, Neon/PostgreSQL, Zod, and Recharts-ready chart boundaries.

The current interface uses a mixed, explicitly labeled dataset. Supported FRED observations are ingested into Neon and rendered server-side on Today, Economy, Liquidity, Housing, and Markets. Liquidity, Inflation, Labor, Housing, Risk Appetite, Financial Conditions, BTC Opportunity, and Economic Tide scores are deterministic, versioned, and live when verified observations are present. The top-level regime is classified from the six explainable macro and market component scores and persisted with its rule path and inputs. Coinbase and Coin Metrics Community provide the live Bitcoin spot, market-history, valuation, network, exchange-balance, and core stablecoin metrics. Euro-area M3 growth, ECB assets, Japan M3 growth, and Bank of Japan assets are connected through FRED with source dates and freshness labels. Current China liquidity, measured fund-flow totals, gold, silver, Russell 2000, ETF flows, and derivatives data remain unavailable or typed mock where clearly labeled.

The Today and Flows pages calculate directional capital-rotation proxies for 1D, 7D, 30D, and 90D timeframes. Each live direction retains its supporting price, yield, spread, supply, or activity changes with source dates. These classifications are proxy estimates rather than measured dollar fund flows. Gold, Small Caps, and Crypto ex-BTC remain unavailable until reliable providers are connected.

The Guide page is TIDE's beginner decision layer. It translates existing explainable scores into a deployment posture, an asset-class research list, and explicit risk triggers. Every dashboard begins with the same plain-English brief—what the data means, what it may favor, and what to watch—while preserving the complete evidence below. Guidance is deterministic analytical context, not a personalized allocation, transaction, or guarantee.

The AI Capital page tracks sourced data-center and compute programs using disclosed milestones instead of fabricated completion percentages. It combines official project announcements, live official-company RSS feeds, deterministic economy/crypto interpretation, and an index-level market view built from FRED daily closes: the Nasdaq-100, Nasdaq Composite, and S&P 500, with 1-day, 1-month, 3-month, and 1-year changes and a one-year Nasdaq-100 versus S&P 500 comparison rebased to 100. (Earlier versions read per-company quotes from Nasdaq's website API; Nasdaq's bot protection now blocks server requests, so TIDE uses FRED instead.) The separate Energy page tracks generation, grid capacity, commercial terms, construction milestones, and power-related economy/crypto implications. Disclosed commitments may overlap and are intentionally not summed into a market total.

## Local setup

Configure `.env.local` with only the services you intend to test. Start the app with `npm run dev`.

Required for FRED and news ingestion:

- `FRED_API_KEY`
- `CRON_SECRET`
- `DATABASE_URL` (pooled Neon runtime connection)
- `DATABASE_URL_UNPOOLED` (schema migration connection)

Set `NEXT_PUBLIC_SITE_URL` to the trusted production origin so social-preview URLs resolve correctly.

Apply schema changes with `npm run db:migrate`.

For the one-time legacy data copy, temporarily keep `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` configured on the migration machine, pause source ingestion, and run `npm run db:copy-from-supabase -- --replace`. The utility reads the complete source before replacing destination rows, then validates every table by row count and content fingerprint. Run `npm run db:verify-supabase` for a read-only final comparison. Remove the legacy Supabase credentials after verification succeeds; the running application does not use them.

## Live coverage

The configured FRED ingestion currently covers 29 official/public series across rates, inflation, labor, U.S. and international liquidity, volatility, housing activity, and markets. International liquidity currently includes Europe and Japan; China remains explicitly unavailable until a current direct provider is implemented. Live values show their source and observation date in the interface, and old international releases are labeled stale. Unlabeled values remain typed mock data. Seven live composite scores retain their raw input, normalization, weight, direction, contribution, timestamp, explanation, version, and coverage confidence.

Every open dashboard page silently requests fresh server data every five minutes and refreshes immediately on focus when overdue. AI project records are source-verified snapshots maintained in the application research layer. AI news uses a five-minute server cache window; the AI Capital index view reads stored FRED closes point-in-time. BTC spot continues to poll every 10 seconds while its tracker is visible. Crypto ingestion runs every five minutes with a seven-day incremental lookback, while FRED remains on a daily ingestion schedule appropriate to its daily, weekly, and monthly release frequencies. These public website interfaces may change; failures are surfaced as unavailable rather than replaced by mock values.

## Validation

- `npm run lint`
- `npm run typecheck`
- `npm test`
- `npm run build`

## Data safety

Observations preserve observation date, release date, availability time, revision number, and source timestamp. Scores are deterministic and retain reproducible contributions. The application does not execute financial transactions.
