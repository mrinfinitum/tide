import {hueClass} from "./palette";
// The Frontier Drift forecast: how the web changes from the 2026 baseline to 2045.
// Every forecast is a prediction, labeled as one, and kept apart from verified records.
// Each names the present-day signals it extrapolates from, what to watch, and what would prove it wrong.

export const FORECAST_HORIZONS = [2030, 2035, 2045] as const;
export type ForecastHorizon = (typeof FORECAST_HORIZONS)[number];

export const FORECAST_TOPICS = ["internet", "ai", "agents", "crypto", "transactions", "identity", "security", "physical"] as const;
export type ForecastTopic = (typeof FORECAST_TOPICS)[number];

export const TOPIC_LABELS: Record<ForecastTopic, string> = {
  internet: "Internet", ai: "AI", agents: "Agents", crypto: "Crypto", transactions: "Transactions", identity: "Identity", security: "Security", physical: "Physical AI",
};

export interface Signal {
  key: string;
  title: string;
  publisher: string;
  uri: string;
  published: string;
  kind: "standard" | "protocol" | "law" | "product" | "research" | "thesis" | "forecast";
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
  // Investor theses from a16z's American Dynamism team. Arguments about where things are heading, from a firm that
  // invests in the outcome: cited as a view to test, not as evidence that it has happened.
  {key: "a16z-eis", title: "The Electro-Industrial Stack Will Move the World", publisher: "a16z (Ryan McEntush)", uri: "https://a16z.com/the-electro-industrial-stack-will-move-the-world/", published: "2025-08", kind: "thesis", shows: "Argues that machines become programmable like software once they are built on one electric stack: minerals and metals, batteries, power electronics, motors and actuators, and compute.", retrieved_at: "2026-12-27T00:17:11Z", content_hash: "023f6c01d2d939c17b9a56b74e543288fd19b717fad0edcacc931e565fba39af"},
  {key: "a16z-everything", title: "Everything is Computer", publisher: "a16z (Ryan McEntush)", uri: "https://a16z.com/everything-is-computer/", published: "2026-01", kind: "thesis", shows: "Argues that EVs, drones and robots share one recipe of batteries, sensors, motors and compute, and that whoever makes the validated subsystems in the middle (inverters, motors, packs) decides who can build machines.", retrieved_at: "2026-12-27T00:17:11Z", content_hash: "5cb3ca628468e39288f7b0f93ddd9da6a2a7b84d2979df6c8e7ae4dc4b1b3232"},
  {key: "a16z-frontier", title: "Frontier Systems for the Physical World", publisher: "a16z (Oliver Hsu)", uri: "https://a16z.com/frontier-systems-for-the-physical-world/", published: "2026-04", kind: "thesis", shows: "Argues that AI moves into robotics, autonomous science and new interfaces on five shared foundations, including learned physical dynamics, simulation and richer sensing, each feeding physical data back to the others.", retrieved_at: "2026-12-27T00:17:12Z", content_hash: "0a38e69e056356cd847da86e22dc9b631d0f424ff8a97feeff346c5042315ecd"},
  {key: "a16z-autonomy", title: "A Software-Driven Autonomy Stack Is Taking Shape", publisher: "a16z (Erin Price-Wright)", uri: "https://a16z.com/a-software-driven-autonomy-stack-is-taking-shape/", published: "2024-09", kind: "thesis", shows: "Describes the same four layers recurring across autonomous machines in factories, energy, mining and defense: perception, location and mapping, planning and coordination, and controls.", retrieved_at: "2026-12-27T00:17:12Z", content_hash: "8455a603f967eea18e3cb63690f81e6272123dad39771584c2f72ef0e202cab6"},
  // Chapter 06. METR's own measurement update, OpenAI's usage study and the AI 2027 authors' forecast. The forecast
  // is someone else's prediction, cited as one; the measurements are what it rests on.
  {key: "metr-q4-2026", title: "AI R&D-relevant model capabilities are improving rapidly and are getting harder to measure", publisher: "METR", uri: "https://metr.org/blog/2026-11-20-q4-2026-capability-update/", published: "2026-11", kind: "research", shows: "The best public models now finish tasks of up to about 27 hours of expert work half the time on METR's harder task set, a figure doubling roughly every 3.6 months, and they are getting hard to measure at all.", retrieved_at: "2026-12-28T03:18:06Z", content_hash: "c0717bb0de291a0be7a9152a95b744a37a8675fab67f0d989b1441fbf4cbf1f8"},
  {key: "codex-agents", title: "The Shift to Agentic AI: Evidence from Codex", publisher: "OpenAI researchers (arXiv)", uri: "https://arxiv.org/abs/2606.26959", published: "2026-06", kind: "research", shows: "Active users of OpenAI's coding agent grew more than fivefold in the first half of 2026, and more than 10% of users run three or more agents at once at some point each week.", retrieved_at: "2026-12-28T03:18:07Z", content_hash: "53473a5cdbc9cf670fa7ab6bea180581722b0ad675b55f7a7a54cdc737c785ed"},
  {key: "aifutures-q35", title: "Q3.5 Timelines Update: Looks Like the Intelligence Explosion Will Happen in 2027 After All", publisher: "AI Futures Project", uri: "https://blog.aifutures.org/p/q35-timelines-update-looks-like-the", published: "2026-11", kind: "forecast", shows: "The authors of the AI 2027 scenario all now forecast an AI that outdoes the best human AI researchers in 2027, unless development is deliberately slowed, and give a 35–65% chance of AI that can do all white-collar work before 2028.", retrieved_at: "2026-12-28T03:18:06Z", content_hash: "5f593d3e9f0669da7124ad81fae11b7613ac29b90397dddd02096fa6de3c284e"},
  // Other people's dates for what comes next, cited on the page under "What others expect". Forecasts and goals,
  // not observations. Metaculus pages refuse plain HTTP clients, so those two were read and hashed in a browser.
  {key: "openai-research-acceleration", title: "Research acceleration: The view inside OpenAI", publisher: "OpenAI", uri: "https://openai.com/index/research-acceleration-view-inside-openai/", published: "2026-09", kind: "forecast", shows: "OpenAI says that, by its own measurements, it reached its goal of an automated research intern by September 2026, and is working toward an automated AI researcher by March 2028.", retrieved_at: "2026-12-28T03:21:04Z", content_hash: "fab431497d3f7f97f49c3324da83a1600f07a33361194451b00bb13b27e19655"},
  {key: "amodei-adolescence", title: "The Adolescence of Technology", publisher: "Dario Amodei", uri: "https://www.darioamodei.com/essay/the-adolescence-of-technology", published: "2026-01", kind: "forecast", shows: "Anthropic's chief executive writes that powerful AI could be as little as one to two years away, though it could also be considerably further out.", retrieved_at: "2026-12-28T03:21:04Z", content_hash: "76d0dc48774075ac85dd612569cbba561893cd22b29f3d71e411da7c1ee2770e"},
  {key: "clark-import-ai-455", title: "Import AI 455: Automating AI Research", publisher: "Jack Clark", uri: "https://jack-clark.net/2026/05/04/import-ai-455-automating-ai-research/", published: "2026-05", kind: "forecast", shows: "Anthropic's co-founder puts a roughly 60% chance on AI that can train its own successor by the end of 2028, and 30% on 2027, as his personal view.", retrieved_at: "2026-12-28T03:21:04Z", content_hash: "9e16c655679fd570ca15df0e59dbdf183562306af6aa8bb32ce96dd04128e3cd"},
  {key: "metaculus-weak-agi", title: "When will the first weakly general AI system be devised, tested, and publicly announced?", publisher: "Metaculus", uri: "https://www.metaculus.com/questions/3479/date-weakly-general-ai-is-publicly-known/", published: "2026-12", kind: "forecast", shows: "About 1,800 forecasters put the median at 12 August 2027 when read on 28 December 2026, with a middle range of September 2026 to October 2029.", retrieved_at: "2026-12-28T03:21:21Z", content_hash: "a86ca9b493af331142965c30d5e018f922f95474573843a1bdbe29ff8c481419"},
  {key: "metaculus-agi", title: "When will the first general AI system be devised, tested, and publicly announced?", publisher: "Metaculus", uri: "https://www.metaculus.com/questions/5121/date-of-artificial-general-intelligence/", published: "2026-12", kind: "forecast", shows: "About 1,900 forecasters put the median at 18 May 2030 when read on 28 December 2026, with a middle range of February 2028 to July 2035.", retrieved_at: "2026-12-28T03:21:21Z", content_hash: "58158b9325e14e6671ef0f0863ede27fc082c1ca3c5351e36b4d3e00050d4cae"},
  {key: "hassabis-big-technology", title: "Google DeepMind CEO Demis Hassabis interview", publisher: "Big Technology", uri: "https://www.bigtechnology.com/p/google-deepmind-ceo-demis-hassabis-946", published: "2026-01", kind: "forecast", shows: "Google DeepMind's chief executive says a system that can do everything the AI field originally set out to build is five to ten years away.", retrieved_at: "2026-12-28T03:21:05Z", content_hash: "4ad0002e2cf313a776046e198e5fec2c295c375818ed056b3e9157ed6a511c13"},
  {key: "kurzweil-science-friday", title: "Ray Kurzweil: The Singularity Is Nearer", publisher: "Science Friday", uri: "https://www.sciencefriday.com/segments/ray-kurzweil-the-singularity-is-nearer-book/", published: "2024-06", kind: "forecast", shows: "Ray Kurzweil repeats his 1999 prediction of human-level AI by 2029 and says he is sticking with 2045 for the Singularity.", retrieved_at: "2026-12-28T03:21:05Z", content_hash: "d72004f168fafb8f416419bfbf1f96543675c52983d7948ebb54cd7f37189b8b"},
  {key: "grace-ai-authors", title: "Thousands of AI Authors on the Future of AI", publisher: "Grace et al. (arXiv)", uri: "https://arxiv.org/abs/2401.02843", published: "2024-01", kind: "forecast", shows: "In a survey of 2,778 AI researchers, the chance of machines outperforming humans at every task was put at 10% by 2027 and 50% by 2047.", retrieved_at: "2026-12-28T03:21:05Z", content_hash: "b27f6f3d89e822f7b2d859cb7c51d1a525eb345a1cd4c78f5514de238b2405c1"},
  {key: "nist-ir8547", title: "NIST IR 8547: Transition to Post-Quantum Cryptography Standards", publisher: "NIST", uri: "https://nvlpubs.nist.gov/nistpubs/ir/2026/NIST.IR.8547.pdf", published: "2026-10", kind: "standard", shows: "NIST's schedule for retiring the signatures quantum computers could break: RSA, ECDSA and EdDSA are deprecated after 2030 and disallowed after 2035, replaced by its 2024 standards ML-DSA and SLH-DSA.", retrieved_at: "2026-12-28T04:37:04Z", content_hash: "3049cdfdd7c20417cf588a3d55ace6e8813982d1499502b7ef69e9593b2dc280"},
  {key: "eu-pqc-roadmap", title: "A Coordinated Implementation Roadmap for the Transition to Post-Quantum Cryptography", publisher: "EU NIS Cooperation Group", uri: "https://ec.europa.eu/newsroom/dae/redirection/document/117507", published: "2025-06", kind: "standard", shows: "EU member states aim to move high-risk systems to quantum-safe cryptography by the end of 2030 and as many systems as practical by 2035.", retrieved_at: "2026-12-28T04:37:05Z", content_hash: "e76b0ea3abe5606e71d49c154a2fe1422413b5c31d0cc8dbf87a74263ead00ea"},
  {key: "gri-quantum-2024", title: "Quantum Threat Timeline Report 2024: Executive Summary", publisher: "Global Risk Institute (Mosca and Piani)", uri: "https://globalriskinstitute.org/mp-files/quantum-threat-timeline-report-2024-executive-summary.pdf", published: "2024-12", kind: "forecast", shows: "Surveyed quantum experts put the average chance of a quantum computer able to break RSA-2048 within 24 hours at about 14% within five years and about 34% within ten.", retrieved_at: "2026-12-28T04:37:52Z", content_hash: "298c0a420d55c712652dc09a3a0d2aaec3de22a84947ce6aec3fa169e8ce2ed5"},
  {key: "epoch-scaling-2030", title: "Can AI Scaling Continue Through 2030?", publisher: "Epoch AI", uri: "https://epoch.ai/blog/can-ai-scaling-continue-through-2030", published: "2024-08", kind: "research", shows: "Power, chips, data and latency would still allow training runs of about 2e29 FLOP by 2030, exceeding GPT-4 by as much as GPT-4 exceeded GPT-2.", retrieved_at: "2026-12-28T03:21:06Z", content_hash: "7d98aefdfed8527540ac3ed17d4188b4fe2d067fc563366a5a3c48015dd464ad"},
];

export type SignalMaturity = "established" | "law" | "community" | "proposal" | "vendor" | "research" | "forecast" | "thesis";

export const MATURITY_LABELS: Record<SignalMaturity, string> = {
  established: "Established standard",
  law: "Enacted law",
  community: "Community or industry specification",
  proposal: "Proposed convention",
  vendor: "Single-vendor product or protocol",
  research: "Research or early initiative",
  forecast: "Published forecast or stated goal",
  thesis: "Investor or analyst thesis",
};

/** How settled each signal is. W3C Recommendations and NIST FIPS are established; the rest are not. */
export const SIGNAL_MATURITY: Record<string, SignalMaturity> = {
  vc2: "established", did: "established", pqc: "established",
  genius: "law",
  c2pa: "community", solid: "community", mcp: "community", a2a: "community",
  llmstxt: "proposal",
  x402: "vendor", paypercrawl: "vendor",
  nistdeepfake: "research", genie: "research", "metr-q4-2026": "research", "codex-agents": "research",
  "aifutures-q35": "forecast", "openai-research-acceleration": "forecast", "amodei-adolescence": "forecast", "clark-import-ai-455": "forecast",
  "metaculus-weak-agi": "forecast", "metaculus-agi": "forecast", "hassabis-big-technology": "forecast", "kurzweil-science-friday": "forecast",
  "grace-ai-authors": "forecast", "epoch-scaling-2030": "research",
  "nist-ir8547": "forecast", "eu-pqc-roadmap": "forecast", "gri-quantum-2024": "forecast",
  "a16z-eis": "thesis", "a16z-everything": "thesis", "a16z-frontier": "thesis", "a16z-autonomy": "thesis",
};

/** What each level of settledness means, in plain words, for the heading of its group. */
export const MATURITY_NOTES: Record<SignalMaturity, string> = {
  established: "Finished W3C Recommendations and NIST standards. Stable, and safe to build on.",
  law: "Passed into law. It binds, even if the rules under it are still being written.",
  community: "Written by a group of companies or a community. Used in practice, not yet a formal standard.",
  proposal: "Suggested by one person or group. Some sites follow it; nothing requires it.",
  vendor: "Made and run by one company. Real and in use, but it can change or stop.",
  research: "Research, demos and early work. A sign of direction, not a settled fact.",
  forecast: "Someone else's prediction, or a target an organization has set itself. It says what they expect, not what has happened.",
  thesis: "An argument about where things are heading, often from a firm that invests in that outcome. A view to test, not evidence that it has happened.",
};

/** Signals grouped by how settled they are, most settled first. Groups with no signals are left out. */
export function signalsByMaturity(): {maturity: SignalMaturity; label: string; note: string; signals: Signal[]}[] {
  const order: SignalMaturity[] = ["established", "law", "community", "proposal", "vendor", "research", "forecast", "thesis"];
  return order
    .map((maturity) => ({maturity, label: MATURITY_LABELS[maturity], note: MATURITY_NOTES[maturity], signals: SIGNALS.filter((signal) => (SIGNAL_MATURITY[signal.key] ?? "research") === maturity)}))
    .filter((group) => group.signals.length > 0);
}

export const FORECAST_THEMES = [
  {key: "delegation", number: "01", title: "From browsing to delegation", summary: "People stop visiting most sites themselves. Agents negotiate with services on their behalf, and pages become something you open to inspect, audit or enjoy."},
  {key: "identity", number: "02", title: "Identity, storage and canonical resolution", summary: "DNS and HTTPS keep routing traffic, but long-lived proof moves to content hashes, decentralized identifiers and credentials people hold themselves."},
  {key: "infrastructure", number: "03", title: "Infrastructure, economics and fragmentation", summary: "Machine traffic ends the free open crawl. Access is metered and paid for, and regional rules split one web into several verifiable views."},
  {key: "breakage", number: "04", title: "What breaks first", summary: "The failures that arrive before the benefits: proof rot, permission laundering between agents, and models learning from their own unanchored output."},
  {key: "physical", number: "05", title: "Machines become software", summary: "The same electric parts list (batteries, power electronics, motors, sensors and compute) sits under cars, drones and robots. Machines get updated like phones, sensing becomes a layer anyone can buy, and whoever makes the parts decides who can build."},
  {key: "automation", number: "06", title: "Agents do the work, including building AI", summary: "Agents stop being assistants you prompt and become workers you manage: several at once, running overnight, checked rather than supervised. The first job they take over in full may be building the next generation of AI."},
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
  /** Editorial judgment of how strongly today's signals support the claim. Not a probability. */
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
    story: "Age checks, eligibility and licenses shift from uploading documents to presenting signed credentials that reveal only the claim needed. Wallets that hold these credentials ship with phones and browsers.",
    signals: ["vc2", "did"],
    watch: ["Government-issued digital credentials accepted by private services", "Age-verification laws naming credential-based proofs", "Platforms dropping document uploads in favor of signed claims"],
    wrongIf: "Most online verification in 2030 still means uploading a photo of an ID document."},
  {id: "FC-2035-02", theme: "identity", horizon: 2035, topics: ["identity", "internet", "ai"], confidence: "medium",
    claim: "Authority splits: DNS routes, hashes and DIDs prove",
    story: "Domain names and HTTPS still decide where a request goes and who is legally responsible. Long-lived citation and archival proof moves to content hashes and decentralized identifiers, so a record can be verified even after the site that published it changes or disappears.",
    signals: ["did", "c2pa", "REC-2025-0001"],
    watch: ["Citation styles and journals accepting content hashes alongside URLs", "Archives publishing digest manifests for their snapshots", "Agents checking a digest before trusting a fetched document"],
    wrongIf: "In 2035 a URL alone is still treated as sufficient evidence of what a source said."},
  {id: "FC-2035-03", theme: "identity", horizon: 2035, topics: ["identity", "ai", "transactions"], confidence: "low",
    claim: "Personal data stores answer scoped questions instead of handing over databases",
    story: "People and their agents keep data in personal stores and answer counterparties with narrow, signed claims. A lender learns an applicant's income band, not their bank history.",
    signals: ["solid", "vc2"],
    watch: ["Regulators requiring data minimization by design in credit, health or hiring", "Mainstream apps reading from user-held stores instead of their own databases", "Agents brokering claims from a person's store"],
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
    watch: ["Large publishers charging AI crawlers by default", "Agent platforms budgeting and paying per request", "Robots.txt successors that state prices and license terms"],
    wrongIf: "In 2030 most AI crawling still happens for free and unannounced."},
  {id: "FC-2035-04", theme: "infrastructure", horizon: 2035, topics: ["transactions", "crypto", "agents"], confidence: "medium",
    claim: "Agents settle micro-payments on regulated digital currency rails",
    story: "Regulated digital currency (stablecoins, tokenized bank deposits or central-bank digital money) becomes ordinary plumbing for small, frequent machine payments: a few cents for an API call, a license for one paragraph, a toll for verified provenance. Card networks and banks connect to the same rails rather than competing with them.",
    signals: ["genius", "x402"],
    watch: ["Payment networks settling in regulated digital currency", "Agent wallets with spending policies set by their owners", "Accounting standards covering high-volume machine payments"],
    wrongIf: "Machine-to-machine payments in 2035 still run mainly on monthly invoices and card subscriptions rather than on any regulated digital currency."},
  {id: "FC-2035-10", theme: "infrastructure", horizon: 2035, topics: ["transactions", "crypto", "security"], confidence: "medium",
    claim: "Digital money switches to quantum-safe signatures",
    story: "NIST has scheduled today's signatures (RSA and elliptic-curve, which sign almost every card payment, bank message and blockchain transaction) to be deprecated after 2030 and disallowed after 2035, and the EU wants high-risk systems moved by the end of 2030. By 2035 payment networks, banks and the main blockchains sign with quantum-safe algorithms such as ML-DSA and SLH-DSA. Payments look the same to the people making them, but signatures are many times larger, blockchains need coordinated upgrades, and long-lived records signed the old way have to be re-signed or anchored to a trusted timestamp before the old algorithms can be forged.",
    signals: ["nist-ir8547", "pqc", "eu-pqc-roadmap", "gri-quantum-2024"],
    watch: ["Card networks or payment systems announcing quantum-safe signing", "A major blockchain adopting a quantum-safe signature scheme", "Services that re-sign or re-timestamp old signed records"],
    wrongIf: "In 2035 most payment and blockchain transactions are still signed only with RSA or elliptic-curve algorithms."},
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
    watch: ["Courts and journals requiring hashes or archived snapshots for web evidence", "Silent edits to cited pages becoming a recognized integrity problem", "Search and agents ranking sources by verifiable history"],
    wrongIf: "In 2035 a bare URL remains accepted evidence in courts and journals."},
  {id: "FC-2045-04", theme: "breakage", horizon: 2045, topics: ["ai", "internet"], confidence: "medium",
    claim: "Synthetic consensus loops, unless primary evidence is kept apart",
    story: "Models train on archives full of earlier models' summaries of summaries. Without a clear line between primary evidence and commentary, errors harden into apparent consensus. Indexes that keep sources, hashes and methodology separate become infrastructure.",
    signals: ["nistdeepfake", "REC-2045-0005"],
    watch: ["Training-data disclosures that distinguish primary from synthetic sources", "Research showing model errors repeated across generations", "Archives labeling machine-generated derivatives"],
    wrongIf: "By 2045 models trained largely on synthetic data show no loss of factual grounding."},
  // 05 · Machines become software. Built on a16z's American Dynamism theses (investor views, labeled as such)
  // and DeepMind's world-model research; the predictions and their tests are Frontier Drift's own.
  {id: "FC-2030-05", theme: "physical", horizon: 2030, topics: ["physical", "security"], confidence: "medium",
    claim: "Batteries, magnets and power chips become export-controlled like AI chips",
    story: "Every drone, robot and electric vehicle needs the same few parts, and a handful of countries make most of them. Governments start treating motors, battery cells and power electronics the way they treat advanced chips: licensed, stockpiled and fought over.",
    signals: ["a16z-eis", "a16z-everything"],
    watch: ["Export licenses or bans covering rare-earth magnets, battery cells or silicon-carbide and gallium-nitride power devices", "Robot and drone makers citing parts supply, not demand, as their limit", "Public funding for domestic motor, cell and power-electronics plants"],
    wrongIf: "By 2030 batteries, magnets and power electronics trade freely, and no export rule has held back a major robot or drone maker."},
  {id: "FC-2035-06", theme: "physical", horizon: 2035, topics: ["physical", "ai"], confidence: "medium",
    claim: "Most new machines that move are updated over the air like phones",
    story: "Vehicles, drones, warehouse robots and industrial tools share one electric parts list, so what a machine does is set by its software. New capabilities arrive as updates after sale, and the maker's software, not the metal, is what customers compare.",
    signals: ["a16z-eis", "a16z-everything"],
    watch: ["Industrial and farm equipment sold with software subscriptions and remote updates", "Robots gaining new tasks after purchase through updates", "Rules on who may update a machine once it is sold (right to repair, security patches)"],
    wrongIf: "By 2035 most new industrial machines still ship as fixed-function hardware that cannot be reprogrammed after sale."},
  {id: "FC-2035-07", theme: "physical", horizon: 2035, topics: ["physical", "ai"], confidence: "medium",
    claim: "Machine perception becomes a layer you buy, not build",
    story: "Seeing, mapping and calibrating sensors stop being written from scratch for every robot. Like payments or maps on the web, perception is licensed from a few providers and shared across machines made by different companies.",
    signals: ["a16z-autonomy", "a16z-frontier"],
    watch: ["One perception and mapping stack shipping on robots from several unrelated makers", "Sensor-calibration and mapping sold as products with published interfaces", "Safety regulators certifying a perception component once for many machines"],
    wrongIf: "Autonomous machines in 2035 still each ship with perception software written for that one product."},
  {id: "FC-2045-05", theme: "physical", horizon: 2045, topics: ["physical", "ai"], confidence: "low",
    claim: "Machines, not people, produce most of AI's new training data",
    story: "Robots, automated labs, vehicles and wearables record the physical world continuously. That stream, together with simulated worlds, outgrows human writing and media as the main thing new models learn from.",
    signals: ["a16z-frontier", "genie"],
    watch: ["Model developers disclosing the share of training data from sensors, robots and simulation", "Fleets of robots or labs sold partly for the data they collect", "Simulators trained on real sensor data used to train robots before deployment"],
    wrongIf: "By 2045 most new training data for frontier models still comes from human-written text and human-made media."},
  // 06 · Agents do the work. Extrapolated from METR's measurements and OpenAI's usage data. The claims on X about
  // agent teams running overnight are what people say they are trying; they suggested what to test, not the evidence.
  {id: "FC-2030-06", theme: "automation", horizon: 2030, topics: ["agents", "ai"], confidence: "high",
    claim: "Managing a team of agents becomes ordinary office work",
    story: "Today a minority run several coding agents at once. By 2030 a typical knowledge worker hands out work to a handful of agents in the morning, reviews what they produced, and spends more time checking and deciding than doing. Software is priced per agent or per task, not per person.",
    signals: ["codex-agents", "metr-q4-2026"],
    watch: ["Job listings that ask for experience managing AI agents", "Software sold per agent or per completed task instead of per seat", "Usage studies showing most workers, not just engineers, running agents in parallel"],
    wrongIf: "In 2030 most office workers still use AI as a chat window they prompt one request at a time."},
  {id: "FC-2030-07", theme: "automation", horizon: 2030, topics: ["ai", "agents"], confidence: "medium",
    claim: "AI does most of the work of building the next AI",
    story: "METR's November 2026 update found agents already match or beat skilled people on its coding and optimization tasks. If its trend held even at half speed, agents would carry projects lasting weeks by 2030. Labs then report that their models design, run and analyze most experiments, with people choosing goals and approving results.",
    signals: ["metr-q4-2026", "aifutures-q35"],
    watch: ["Labs publishing the share of research run end to end by AI", "METR or similar groups measuring agents on month-long research tasks", "Model releases arriving faster than the labs' human headcount grows"],
    wrongIf: "By 2030 no major lab reports that AI carries out most of its research, and measured agent task length has stalled below a working week."},
  {id: "FC-2035-08", theme: "automation", horizon: 2035, topics: ["agents", "ai", "security"], confidence: "medium",
    claim: "Human sign-off becomes the scarce, regulated step",
    story: "When agents can do the work, the bottleneck is approval. Law and insurance require a named person to sign off on consequential actions such as moving money, hiring, prescribing or publishing, and that signature, with a record of what the agent did, becomes the product people pay for.",
    signals: ["metr-q4-2026", "REC-2025-0001"],
    watch: ["Laws that require a named human approver for specific agent actions", "Insurers pricing cover by how agent actions are reviewed", "Audit logs of agent work accepted as evidence in disputes"],
    wrongIf: "In 2035 agents act on consequential decisions with no legal requirement for a person to approve them."},
  {id: "FC-2035-09", theme: "automation", horizon: 2035, topics: ["agents", "transactions"], confidence: "low",
    claim: "Some large companies run more agents than employees",
    story: "Firms report their agent workforce the way they once reported servers: counted, budgeted and audited. A few of the largest employers say agents outnumber their staff, and reporting rules start asking how much of a company's output no person reviewed.",
    signals: ["codex-agents"],
    watch: ["Annual reports that count agents or agent hours", "Accounting or disclosure rules covering work done by AI", "Headcount falling at firms whose output keeps rising"],
    wrongIf: "By 2035 no large company reports agents doing work at a scale comparable to its staff."},
  {id: "FC-2045-06", theme: "automation", horizon: 2045, topics: ["ai", "agents"], confidence: "low",
    claim: "Most new research and engineering is done by AI",
    story: "Most experiments, designs and code are produced by AI systems, and people mostly set goals, set limits and judge results. Whether that arrived in 2027, as some forecasters now expect, or more slowly, the open question by 2045 is who directs that work and how it is checked.",
    signals: ["aifutures-q35", "metr-q4-2026"],
    watch: ["Scientific papers whose core work is credited to AI systems", "Public funding tied to oversight of automated research", "Measurements of AI research ability that keep rising past the best human researchers"],
    wrongIf: "In 2045 most published research still has people doing the core work, with AI as a tool."},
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
