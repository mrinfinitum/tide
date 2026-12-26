import {hueClass} from "./palette";
// The Frontier Drift forecast: how the web changes from the 2026 baseline to 2045.
// Every forecast is a prediction, labelled as one, and kept apart from verified records.
// Each names the present-day signals it extrapolates from, what to watch, and what would prove it wrong.

export const FORECAST_HORIZONS = [2030, 2035, 2045] as const;
export type ForecastHorizon = (typeof FORECAST_HORIZONS)[number];

export const FORECAST_TOPICS = ["internet", "ai", "agents", "crypto", "transactions", "identity", "security"] as const;
export type ForecastTopic = (typeof FORECAST_TOPICS)[number];

export const TOPIC_LABELS: Record<ForecastTopic, string> = {
  internet: "Internet", ai: "AI", agents: "Agents", crypto: "Crypto", transactions: "Transactions", identity: "Identity", security: "Security",
};

export interface Signal {
  key: string;
  title: string;
  publisher: string;
  uri: string;
  published: string;
  kind: "standard" | "protocol" | "law" | "product" | "research";
  /** What this signal shows today, in one sentence. */
  shows: string;
  retrieved_at: string;
  /** SHA-256 of the response body Frontier Drift retrieved. */
  content_hash: string;
}

/** Present-day evidence the forecasts build on. Each was fetched and hashed on the retrieval date. */
export const SIGNALS: readonly Signal[] = [
  {key: "mcp", title: "Introducing the Model Context Protocol", publisher: "Anthropic", uri: "https://www.anthropic.com/news/model-context-protocol", published: "2024-11", kind: "protocol", shows: "An open protocol for connecting AI assistants to tools and data, so software can expose capabilities to agents directly.", retrieved_at: "2026-12-24T04:45:32Z", content_hash: "406c5e109db057156342227170d1289ef23f3e9fb6a8a15780c8002d5b6fe5c5"},
  {key: "a2a", title: "Announcing the Agent2Agent Protocol (A2A)", publisher: "Google for Developers", uri: "https://developers.googleblog.com/en/a2a-a-new-era-of-agent-interoperability/", published: "2025-04", kind: "protocol", shows: "A protocol for agents from different vendors to discover each other and collaborate on tasks.", retrieved_at: "2026-12-24T04:45:32Z", content_hash: "57479179304d5c3481ed1685780745c083e00a1aea4083a18cb6f6c5c7200a3e"},
  {key: "llmstxt", title: "The /llms.txt file", publisher: "llmstxt.org", uri: "https://llmstxt.org/", published: "2024-09", kind: "standard", shows: "A proposed convention for sites to publish a plain-text guide written for language models rather than people.", retrieved_at: "2026-12-24T04:45:34Z", content_hash: "3299d9729253e68c2cf334b46d10940b353f3d126f405571acc934b22bf8a684"},
  {key: "paypercrawl", title: "Introducing pay per crawl", publisher: "Cloudflare", uri: "https://blog.cloudflare.com/introducing-pay-per-crawl/", published: "2025-07", kind: "product", shows: "Content owners can charge AI crawlers per request instead of choosing between open access and blocking.", retrieved_at: "2026-12-24T04:45:31Z", content_hash: "01bb53b5d35827a8cc33f9cdbf58658daf0e4e98c75b8ec7de17435aaa7c64b7"},
  {key: "x402", title: "x402: a payments protocol for the internet, built on HTTP", publisher: "Coinbase (GitHub)", uri: "https://github.com/coinbase/x402", published: "2025-05", kind: "protocol", shows: "Revives the HTTP 402 Payment Required status so clients, including agents, can pay per request in stablecoins.", retrieved_at: "2026-12-24T04:45:43Z", content_hash: "e40b14f1fc35f492f07b9cd304505899891d5a351c1225b8f4efb8844124341b"},
  {key: "genius", title: "Fact Sheet: President Donald J. Trump Signs GENIUS Act into Law", publisher: "The White House", uri: "https://www.whitehouse.gov/fact-sheets/2025/07/fact-sheet-president-donald-j-trump-signs-genius-act-into-law/", published: "2025-07", kind: "law", shows: "The United States created a federal framework for payment stablecoins.", retrieved_at: "2026-12-24T04:45:42Z", content_hash: "497cef96f474b4b3ccec2dabb5c0252cac24908a46767c4d6e1770cf90f876ad"},
  {key: "vc2", title: "Verifiable Credentials Data Model v2.0", publisher: "W3C", uri: "https://www.w3.org/TR/vc-data-model-2.0/", published: "2025-05", kind: "standard", shows: "A W3C standard for tamper-evident claims, such as age or qualifications, that a holder can present selectively.", retrieved_at: "2026-12-24T04:45:33Z", content_hash: "a9196a3d0b6601356c4e127bad24f8c7f2c17f6ed22e41b35755a910104156f8"},
  {key: "did", title: "Decentralized Identifiers (DIDs) v1.0", publisher: "W3C", uri: "https://www.w3.org/TR/did-1.0/", published: "2022-07", kind: "standard", shows: "A W3C standard for identifiers that resolve to verification keys without depending on one registry.", retrieved_at: "2026-12-24T04:45:33Z", content_hash: "5e44345740d9bfaa852d3b66c57e98c9beb6c5bf6083b0126dd5daac377b9993"},
  {key: "solid", title: "Solid: Your data, your choice", publisher: "Solid Project", uri: "https://solidproject.org/", published: "2026", kind: "protocol", shows: "Personal data stores (pods) where people keep their own data and grant apps scoped access.", retrieved_at: "2026-12-24T04:45:33Z", content_hash: "7280a063f281abdd7a73c29efe80856d72ace58b0c999fa967468a74fa0e8749"},
  {key: "c2pa", title: "C2PA: Verifying Media Content Sources", publisher: "Coalition for Content Provenance and Authenticity", uri: "https://c2pa.org/", published: "2026", kind: "standard", shows: "An industry standard for attaching signed provenance (content credentials) to images, video and documents.", retrieved_at: "2026-12-24T04:45:34Z", content_hash: "722c6ba58ccf036bff89e08b9fc37a3ff76c044aeaa467ac6cf648843a2cca6f"},
  {key: "pqc", title: "NIST Releases First 3 Finalized Post-Quantum Encryption Standards", publisher: "NIST", uri: "https://www.nist.gov/news-events/news/2024/08/nist-releases-first-3-finalized-post-quantum-encryption-standards", published: "2024-08", kind: "standard", shows: "The migration away from signatures and key exchange that quantum computers could break has formally begun.", retrieved_at: "2026-12-24T04:44:13Z", content_hash: "1fbae71dc9e622f6b6ac0b306e6d7ac8aa8063832e9af210cb3e38614bc39290"},
  {key: "nistdeepfake", title: "NIST Initiates Effort to Help Distinguish Deepfakes From Real Evidence", publisher: "NIST", uri: "https://www.nist.gov/news-events/news/2026/12/nist-initiates-effort-help-distinguish-deepfakes-real-evidence", published: "2026-12", kind: "research", shows: "Forensic examiners need new methods because real and synthetic evidence are becoming hard to tell apart.", retrieved_at: "2026-12-24T04:40:39Z", content_hash: "ac61ca1915bbd6f74d9b9f052393273ca032b6c77fce6e899fd95a820e8d8131"},
  {key: "genie", title: "Genie 3: A new frontier for world models", publisher: "Google DeepMind", uri: "https://deepmind.google/blog/genie-3-a-new-frontier-for-world-models/", published: "2025-08", kind: "research", shows: "General-purpose world models can already generate interactive environments in real time.", retrieved_at: "2026-12-24T04:44:14Z", content_hash: "66f64b90839849d53859325ba9cc530eef9fd1968b13841169a0e80bbc2d375d"},
];

export type SignalMaturity = "established" | "law" | "community" | "proposal" | "vendor" | "research";

export const MATURITY_LABELS: Record<SignalMaturity, string> = {
  established: "Established standard",
  law: "Enacted law",
  community: "Community or industry specification",
  proposal: "Proposed convention",
  vendor: "Single-vendor product or protocol",
  research: "Research or early initiative",
};

/** How settled each signal is. W3C Recommendations and NIST FIPS are established; the rest are not. */
export const SIGNAL_MATURITY: Record<string, SignalMaturity> = {
  vc2: "established", did: "established", pqc: "established",
  genius: "law",
  c2pa: "community", solid: "community", mcp: "community", a2a: "community",
  llmstxt: "proposal",
  x402: "vendor", paypercrawl: "vendor",
  nistdeepfake: "research", genie: "research",
};

/** What each level of settledness means, in plain words, for the heading of its group. */
export const MATURITY_NOTES: Record<SignalMaturity, string> = {
  established: "Finished W3C Recommendations and NIST standards. Stable, and safe to build on.",
  law: "Passed into law. It binds, even if the rules under it are still being written.",
  community: "Written by a group of companies or a community. Used in practice, not yet a formal standard.",
  proposal: "Suggested by one person or group. Some sites follow it; nothing requires it.",
  vendor: "Made and run by one company. Real and in use, but it can change or stop.",
  research: "Research, demos and early work. A sign of direction, not a settled fact.",
};

/** Signals grouped by how settled they are, most settled first. Groups with no signals are left out. */
export function signalsByMaturity(): {maturity: SignalMaturity; label: string; note: string; signals: Signal[]}[] {
  const order: SignalMaturity[] = ["established", "law", "community", "proposal", "vendor", "research"];
  return order
    .map((maturity) => ({maturity, label: MATURITY_LABELS[maturity], note: MATURITY_NOTES[maturity], signals: SIGNALS.filter((signal) => (SIGNAL_MATURITY[signal.key] ?? "research") === maturity)}))
    .filter((group) => group.signals.length > 0);
}

export const FORECAST_THEMES = [
  {key: "delegation", number: "01", title: "From browsing to delegation", summary: "People stop visiting most sites themselves. Agents negotiate with services on their behalf, and pages become something you open to inspect, audit or enjoy."},
  {key: "identity", number: "02", title: "Identity, storage and canonical resolution", summary: "DNS and HTTPS keep routing traffic, but long-lived proof moves to content hashes, decentralised identifiers and credentials people hold themselves."},
  {key: "infrastructure", number: "03", title: "Infrastructure, economics and fragmentation", summary: "Machine traffic ends the free open crawl. Access is metered and paid for, and regional rules split one web into several verifiable views."},
  {key: "breakage", number: "04", title: "What breaks first", summary: "The failures that arrive before the benefits: proof rot, permission laundering between agents, and models learning from their own unanchored output."},
] as const;
export type ForecastTheme = (typeof FORECAST_THEMES)[number]["key"];
/** Each chapter's identity hue (hue-1 … hue-4), in chapter order. */
export const chapterHue = (theme: ForecastTheme) => hueClass(FORECAST_THEMES.findIndex((t) => t.key === theme));

export interface Forecast {
  id: string;
  theme: ForecastTheme;
  horizon: ForecastHorizon;
  topics: readonly ForecastTopic[];
  claim: string;
  story: string;
  /** Keys into SIGNALS, or Frontier Drift record IDs. Empty means no direct signal yet. */
  signals: readonly string[];
  watch: readonly string[];
  wrongIf: string;
  /** Editorial judgement of how strongly today's signals support the claim. Not a probability. */
  confidence: "low" | "medium" | "high";
}

export const FORECASTS: readonly Forecast[] = [
  // 01 · Delegation
  {id: "FC-2030-01", theme: "delegation", horizon: 2030, topics: ["agents", "ai", "internet"], confidence: "high",
    claim: "Agents become a normal front door for routine tasks",
    story: "Booking, reordering, comparing plans and filing simple forms move from tabs to assistants. Services that want that traffic publish machine-facing endpoints next to their websites, the way they once added mobile apps.",
    signals: ["mcp", "a2a", "llmstxt"],
    watch: ["Large retailers and public services publishing agent endpoints or MCP servers", "Analytics vendors reporting agent sessions as a separate traffic class", "Checkout flows designed for an agent to complete"],
    wrongIf: "By 2030 the largest commerce and government services still offer no machine-facing interface and agent traffic remains a curiosity."},
  {id: "FC-2035-01", theme: "delegation", horizon: 2035, topics: ["agents", "internet", "transactions"], confidence: "medium",
    claim: "Signed capability manifests replace scraping the page",
    story: "Instead of agents reading layouts built for ad impressions, sites publish signed descriptions of what they offer, what an agent may do, and what it costs. The visual page and the machine contract are separate products.",
    signals: ["mcp", "a2a", "x402", "llmstxt"],
    watch: ["Manifests that carry permissions and prices, not just tool lists", "Browsers or agent platforms refusing unsigned capability descriptions", "Contracts or terms of service expressed in machine-readable form"],
    wrongIf: "Agents still mostly operate by reading and clicking human interfaces in 2035."},
  {id: "FC-2045-01", theme: "delegation", horizon: 2045, topics: ["internet", "ai", "agents"], confidence: "low",
    claim: "Pages survive as places to inspect, audit and enjoy",
    story: "Routine discovery, procurement, scheduling and compliance run agent to agent. The page load remains for media, for checking what an agent did, and for audits. Wearables and spatial displays consume structured state streams rather than whole HTML documents.",
    signals: ["a2a", "genie"],
    watch: ["Audit and replay views becoming a standard part of agent products", "Spatial and wearable platforms subscribing to structured feeds instead of rendering sites", "Publishers measuring machine reads alongside human visits"],
    wrongIf: "In 2045 most people still find and do routine things by visiting websites themselves."},
  // 02 · Identity
  {id: "FC-2030-02", theme: "identity", horizon: 2030, topics: ["identity", "crypto", "internet"], confidence: "medium",
    claim: "Selective disclosure becomes the default way to prove things online",
    story: "Age checks, eligibility and licences shift from uploading documents to presenting signed credentials that reveal only the claim needed. Wallets that hold these credentials ship with phones and browsers.",
    signals: ["vc2", "did"],
    watch: ["Government-issued digital credentials accepted by private services", "Age-verification laws naming credential-based proofs", "Platforms dropping document uploads in favour of signed claims"],
    wrongIf: "Most online verification in 2030 still means uploading a photo of an ID document."},
  {id: "FC-2035-02", theme: "identity", horizon: 2035, topics: ["identity", "internet", "ai"], confidence: "medium",
    claim: "Authority splits: DNS routes, hashes and DIDs prove",
    story: "Domain names and HTTPS still decide where a request goes and who is legally responsible. Long-lived citation and archival proof moves to content hashes and decentralised identifiers, so a record can be verified even after the site that published it changes or disappears.",
    signals: ["did", "c2pa", "REC-2025-0001"],
    watch: ["Citation styles and journals accepting content hashes alongside URLs", "Archives publishing digest manifests for their snapshots", "Agents checking a digest before trusting a fetched document"],
    wrongIf: "In 2035 a URL alone is still treated as sufficient evidence of what a source said."},
  {id: "FC-2035-03", theme: "identity", horizon: 2035, topics: ["identity", "ai", "transactions"], confidence: "low",
    claim: "Personal data stores answer scoped questions instead of handing over databases",
    story: "People and their agents keep data in personal stores and answer counterparties with narrow, signed claims. A lender learns an applicant's income band, not their bank history.",
    signals: ["solid", "vc2"],
    watch: ["Regulators requiring data minimisation by design in credit, health or hiring", "Mainstream apps reading from user-held stores instead of their own databases", "Agents brokering claims from a person's store"],
    wrongIf: "Services in 2035 still routinely require bulk data access to provide basic functions."},
  {id: "FC-2045-02", theme: "identity", horizon: 2045, topics: ["security", "identity", "crypto"], confidence: "medium",
    claim: "Post-quantum migration debt becomes part of link health",
    story: "Archives, signatures and key rotations from the 2020s face authenticity disputes once older algorithms can be broken. When something was signed, and with which algorithm, becomes as routine to check as whether a link still resolves.",
    signals: ["pqc", "nistdeepfake", "REC-2045-0002"],
    watch: ["Re-signing and re-timestamping services for legacy archives", "Courts asking which algorithm protected a piece of digital evidence", "Browsers flagging content signed only with pre-quantum algorithms"],
    wrongIf: "By 2045 no meaningful dispute has arisen over records signed with pre-quantum cryptography."},
  // 03 · Infrastructure
  {id: "FC-2030-03", theme: "infrastructure", horizon: 2030, topics: ["transactions", "crypto", "internet", "ai"], confidence: "high",
    claim: "Machine traffic starts paying its way",
    story: "AI crawlers and agents meet rate limits, attestation requirements and per-request prices. HTTP 402 stops being a joke status code. The free open crawl of the 2010s becomes a legacy era.",
    signals: ["paypercrawl", "x402"],
    watch: ["Large publishers charging AI crawlers by default", "Agent platforms budgeting and paying per request", "Robots.txt successors that state prices and licence terms"],
    wrongIf: "In 2030 most AI crawling still happens for free and unannounced."},
  {id: "FC-2035-04", theme: "infrastructure", horizon: 2035, topics: ["transactions", "crypto", "agents"], confidence: "medium",
    claim: "Agents settle micro-payments on regulated stablecoin rails",
    story: "Regulated stablecoins become ordinary plumbing for small, frequent machine payments: a few cents for an API call, a licence for one paragraph, a toll for verified provenance. Card networks and banks connect to the same rails rather than competing with them.",
    signals: ["genius", "x402"],
    watch: ["Payment networks settling in regulated stablecoins", "Agent wallets with spending policies set by their owners", "Accounting standards covering high-volume machine payments"],
    wrongIf: "Machine-to-machine payments in 2035 still run mainly on monthly invoices and card subscriptions."},
  {id: "FC-2045-03", theme: "infrastructure", horizon: 2045, topics: ["internet", "ai", "security"], confidence: "low",
    claim: "Sovereign forks: one identifier, several verifiable views",
    story: "Residency laws, export controls and safety attestations mean two agents asking for the same identifier from different regions receive different, each verifiable, answers. Bandwidth, storage and inference blend hyperscale clouds with metered local and regional nodes.",
    signals: ["genius", "c2pa"],
    watch: ["Laws requiring region-specific versions of AI outputs or datasets", "Content credentials that carry jurisdiction", "Regional inference networks competing with global clouds on price"],
    wrongIf: "In 2045 the same request returns the same content worldwide, apart from language."},
  // 04 · Breakage
  {id: "FC-2030-04", theme: "breakage", horizon: 2030, topics: ["agents", "security", "ai"], confidence: "high",
    claim: "Permission laundering between chained agents becomes a primary failure class",
    story: "An agent with limited rights asks a more privileged agent to act for it, which asks a third. Each step is allowed; the outcome is not. Confused-deputy failures move from security papers into incident reports.",
    signals: ["REC-2025-0001", "REC-2025-0004", "REC-2026-0002"],
    watch: ["Incident reports that trace harm through more than one agent", "Delegation tokens that record the full chain of authority", "Insurers excluding multi-agent losses"],
    wrongIf: "By 2030 serious agent incidents still involve a single agent acting alone."},
  {id: "FC-2035-05", theme: "breakage", horizon: 2035, topics: ["internet", "ai", "identity"], confidence: "medium",
    claim: "Link rot becomes proof rot",
    story: "A page that returns 200 OK no longer proves what was there when it was cited. Serious citations carry a content hash, a retrieval time and the methodology version used, or they are treated as unverifiable.",
    signals: ["nistdeepfake", "c2pa", "REC-2025-0002"],
    watch: ["Courts and journals requiring hashes or archived snapshots for web evidence", "Silent edits to cited pages becoming a recognised integrity problem", "Search and agents ranking sources by verifiable history"],
    wrongIf: "In 2035 a bare URL remains accepted evidence in courts and journals."},
  {id: "FC-2045-04", theme: "breakage", horizon: 2045, topics: ["ai", "internet"], confidence: "medium",
    claim: "Synthetic consensus loops, unless primary evidence is kept apart",
    story: "Models train on archives full of earlier models' summaries of summaries. Without a clear line between primary evidence and commentary, errors harden into apparent consensus. Indexes that keep sources, hashes and methodology separate become infrastructure.",
    signals: ["nistdeepfake", "REC-2045-0005"],
    watch: ["Training-data disclosures that distinguish primary from synthetic sources", "Research showing model errors repeated across generations", "Archives labelling machine-generated derivatives"],
    wrongIf: "By 2045 models trained largely on synthetic data show no loss of factual grounding."},
];

export function signalFor(key: string): Signal | undefined {
  return SIGNALS.find((signal) => signal.key === key);
}

export function forecastsFor(filter: {theme?: string; horizon?: number; topic?: string}): Forecast[] {
  return FORECASTS.filter((forecast) =>
    (!filter.theme || forecast.theme === filter.theme)
    && (!filter.horizon || forecast.horizon === filter.horizon)
    && (!filter.topic || (forecast.topics as readonly string[]).includes(filter.topic)));
}
