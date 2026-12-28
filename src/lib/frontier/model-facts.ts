// Checked facts about the models behind a Tracker entity: the current model's figures, every public release with its
// date, what the maker, the press and prediction markets say about the next one, and circulating claims that were
// checked. Every item names its source, fetched and hashed on the retrieval date. Facts are as of checkedAt and go
// stale: models change every few weeks, so a card older than MODEL_FACTS_STALE_DAYS says so.

import {cadenceEstimate, type CadenceEstimate} from "./release-cadence";

export const MODEL_FACTS_STALE_DAYS = 30;

export interface ModelSource {
  title: string;
  publisher: string;
  uri: string;
  retrieved_at: string;
  /** SHA-256 of the response body retrieved. */
  content_hash: string;
  /** The page a reader should open, when what was fetched and hashed was its data feed. */
  page?: string;
}

export interface ModelFact {
  label: string;
  value: string;
  /** Index into sources. */
  source: number;
}

/** A public release: open to the public or to anyone paying, not a preview for invited testers. */
export interface ReleaseRecord {
  name: string;
  date: string;
  /** Index into sources: the page that dates it. */
  source: number;
  note?: string;
  /** Indexes into sources for what the note says. */
  noteSources?: readonly number[];
  /** Why this release is left out of the pace: its date rests on a single secondary source. */
  excludeFromPace?: string;
}

/** Something said about the next release: by the maker itself, reported by a named outlet, or a market price. */
export interface OutlookItem {
  kind: "maker" | "press" | "market";
  said: string;
  /** When it was said, or for a market when the price was read. */
  date: string;
  /** Index into sources. */
  source: number;
}

/** A circulating claim and what checking it found. */
export interface CheckedClaim {
  claim: string;
  finding: string;
  verdict: "unconfirmed" | "not-from-maker" | "accurate";
  /** Index into sources, when a source settles it. */
  source?: number;
}

export interface ModelFacts {
  /** Tracker entity slug. */
  entity: string;
  /** The current model or models, as of checkedAt. */
  model: string;
  maker: string;
  released: string;
  facts: readonly ModelFact[];
  releases: readonly ReleaseRecord[];
  /** Which releases the history counts, in words. */
  releaseScope: string;
  outlook: readonly OutlookItem[];
  claims: readonly CheckedClaim[];
  sources: readonly ModelSource[];
  checkedAt: string;
}

export const OUTLOOK_LABELS: Record<OutlookItem["kind"], string> = {
  maker: "The maker",
  press: "Reported",
  market: "Market odds",
};

export const VERDICT_LABELS: Record<CheckedClaim["verdict"], string> = {
  accurate: "Accurate",
  unconfirmed: "Not confirmed",
  "not-from-maker": "Not from the maker",
};

const GPT: ModelFacts = {
  entity: "chatgpt",
  model: "GPT-6.3 Astra",
  maker: "OpenAI",
  released: "2026-12-11",
  checkedAt: "2026-12-28T03:39:51Z",
  sources: [
    {title: "Using GPT-6.3", publisher: "OpenAI", uri: "https://developers.openai.com/api/docs/guides/latest-model", retrieved_at: "2026-12-28T03:29:18Z", content_hash: "dc0635332695a1b6a9b835d9fd1ac454ac0e8a48ceee200892dd31e5fec878ed"},
    {title: "GPT-6.3 Astra: Intelligence, Performance & Price Analysis", publisher: "Artificial Analysis", uri: "https://artificialanalysis.ai/models/gpt-6-3-astra", retrieved_at: "2026-12-28T03:29:18Z", content_hash: "2f3c9ddd3e67bba84e112a7f9910741a3a44a8243f11fd9c3a4f1669d3d87646"},
    {title: "API changelog", publisher: "OpenAI", uri: "https://developers.openai.com/api/docs/changelog", retrieved_at: "2026-12-28T03:39:12Z", content_hash: "8f4e9b6009c79f2c091d939af7c66f2aefb40fb1b4e0c59e669a810df17f11aa"},
    {title: "Introducing GPT-4.1 in the API", publisher: "OpenAI", uri: "https://openai.com/index/gpt-4-1/", retrieved_at: "2026-12-28T03:39:51Z", content_hash: "40052aa0bce1394af89b3e4965b15ccd8628e9d495dab2f53edc90a80ff8788e"},
    {title: "People must remain in control of the future", publisher: "OpenAI", uri: "https://openai.com/index/people-must-remain-in-control-of-the-future/", retrieved_at: "2026-12-28T03:39:13Z", content_hash: "b8d131fd873acf178f7441445607a85f3d123b84c03adc40ceb4b3d6f9bcd8c6"},
    {title: "GPT Astra 6.4+ released by...?", publisher: "Polymarket", uri: "https://gamma-api.polymarket.com/events?slug=gpt-astra-6pt4-released-by", page: "https://polymarket.com/event/gpt-astra-6pt4-released-by", retrieved_at: "2026-12-28T03:39:12Z", content_hash: "8e357cf41e6efdf00cca122d1b5ae7d8d56feb0b89b4eea75d0502f0c7ecb27a"},
  ],
  facts: [
    {label: "Context window", value: "1.05M tokens", source: 0},
    {label: "Longest answer", value: "128K tokens", source: 0},
    {label: "Longest single run", value: "Up to 24 hours", source: 0},
    {label: "Price per 1M tokens", value: "$8 in · $40 out", source: 0},
    {label: "Artificial Analysis Intelligence Index", value: "61, 4th of 73 models", source: 1},
  ],
  releaseScope: "OpenAI's most capable GPT model at each release, dated by its arrival in the API, from GPT-4o. Since GPT-5.6 each version comes in tiers; this follows the top one. Mini, nano, Pro, Codex and lower tiers are left out.",
  releases: [
    {name: "GPT-4o", date: "2024-05-13", source: 2},
    {name: "GPT-4.5", date: "2025-02-27", source: 2, note: "A research preview, for paying API customers."},
    {name: "GPT-4.1", date: "2025-04-14", source: 3},
    {name: "GPT-5", date: "2025-08-07", source: 2},
    {name: "GPT-5.1", date: "2025-11-13", source: 2},
    {name: "GPT-5.2", date: "2025-12-11", source: 2},
    {name: "GPT-5.4", date: "2026-03-05", source: 2},
    {name: "GPT-5.5", date: "2026-04-24", source: 2},
    {name: "GPT-5.6 Sol", date: "2026-07-09", source: 2},
    {name: "GPT-6 Astra", date: "2026-09-03", source: 2},
    {name: "GPT-6.2 Astra", date: "2026-11-17", source: 2},
    {name: "GPT-6.3 Astra", date: "2026-12-11", source: 2},
  ],
  outlook: [
    {kind: "maker", date: "2026-11-30", source: 4,
      said: "OpenAI paused training and evaluation of its most capable models in September to do safety and security work. It has given no date for the next one."},
    {kind: "market", date: "2026-12-28", source: 5,
      said: "A new Astra model (6.4 or later) by January 31, 2027: 38.5%. By February 28: 77%. By March 31: 93.5%."},
  ],
  claims: [
    {claim: "GPT-6.4 Astra could be released as early as January.", verdict: "unconfirmed", source: 5,
      finding: "OpenAI had not announced GPT-6.4 or a date. On December 28, Polymarket put a new Astra by January 31 at 38.5%."},
    {claim: "GPT-6.4 doubles the context window and answer length, runs for 48 hours, scores 70+ and costs half as much.", verdict: "not-from-maker",
      finding: "These figures come from a widely shared post on X that calls them its own prediction. None comes from OpenAI."},
    {claim: "GPT-6.3 Astra has a 1.05M context window, 128K output, 24-hour runs and an index score of 61.", verdict: "accurate", source: 0,
      finding: "OpenAI's own guide and Artificial Analysis's own page give these figures. Some news reports gave the index as 64; the index's own page showed 61."},
  ],
};

const CLAUDE: ModelFacts = {
  entity: "claude",
  model: "Claude Opus 5.6 and Sonnet 5.6",
  maker: "Anthropic",
  released: "2026-12-21",
  checkedAt: "2026-12-28T03:37:05Z",
  sources: [
    {title: "Claude Platform release notes", publisher: "Anthropic", uri: "https://platform.claude.com/docs/en/release-notes/overview", retrieved_at: "2026-12-28T03:35:59Z", content_hash: "496e95e1c7825ff72ea19c26a9474fbe02a02b25cf622652053e7926266966c2"},
    {title: "We Must Pace the Frontier, Part 2", publisher: "Dario Amodei, Anthropic's CEO", uri: "https://www.darioamodei.com/post/we-must-pace-the-frontier-part-2", retrieved_at: "2026-12-28T03:35:59Z", content_hash: "4ebbc9650b890668b79f4442a4e9d87412999f60d5292cbe38f7b261e734ca73"},
    {title: "Updates to our risk report", publisher: "Anthropic", uri: "https://www.anthropic.com/news/risk-report-updates", retrieved_at: "2026-12-28T03:35:59Z", content_hash: "16240e71625271ab21f84bee2179cd91dd94131df1f7a9c1598c872176cd2ae5"},
    {title: "Next Fable Model (5.3+) released by...?", publisher: "Polymarket", uri: "https://gamma-api.polymarket.com/events?slug=next-fable-model-5pt3-released-byptptpt", page: "https://polymarket.com/event/next-fable-model-5pt3-released-byptptpt", retrieved_at: "2026-12-28T03:36:00Z", content_hash: "3baf3250762a7194d66ad970e769168f259464d1013e43eef88a9afc57276aba"},
    {title: "Claude 6 released by...?", publisher: "Polymarket", uri: "https://gamma-api.polymarket.com/events?slug=claude-6-released-byptptpt", page: "https://polymarket.com/event/claude-6-released-byptptpt", retrieved_at: "2026-12-28T03:36:00Z", content_hash: "9c77a56b0f0dbb8e8162fcd8c920a14f17f93308a25e0ba713641bcc00c68443"},
    {title: "Statement on the US government directive to suspend Fable 5 access", publisher: "Anthropic", uri: "https://www.anthropic.com/news/fable-mythos-access", retrieved_at: "2026-12-28T03:37:04Z", content_hash: "6b75fb70eb0a3479b98110a176820d78f50d5f8086dc03b3ddcc814d3c74d231"},
    {title: "Redeploying Fable 5", publisher: "Anthropic", uri: "https://www.anthropic.com/news/redeploying-fable-5", retrieved_at: "2026-12-28T03:37:05Z", content_hash: "b4f95127db2fc9d002af75c2a27ab19d2b6c5c760977679b75c4e82a3c551304"},
  ],
  facts: [],
  releaseScope: "Opus, Sonnet and Fable models open to all customers, from Claude 3.5 Sonnet. Haiku models and invitation-only previews such as Mythos are left out.",
  releases: [
    {name: "Claude 3.5 Sonnet", date: "2024-06-20", source: 0},
    {name: "Claude 3.5 Sonnet (upgraded)", date: "2024-10-22", source: 0},
    {name: "Claude 3.7 Sonnet", date: "2025-02-24", source: 0},
    {name: "Claude Opus 4 and Sonnet 4", date: "2025-05-22", source: 0},
    {name: "Claude Opus 4.1", date: "2025-08-05", source: 0},
    {name: "Claude Sonnet 4.5", date: "2025-09-29", source: 0},
    {name: "Claude Opus 4.5", date: "2025-11-24", source: 0},
    {name: "Claude Opus 4.6", date: "2026-02-05", source: 0},
    {name: "Claude Sonnet 4.6", date: "2026-02-17", source: 0},
    {name: "Claude Opus 4.7", date: "2026-04-16", source: 0},
    {name: "Claude Opus 4.8", date: "2026-05-28", source: 0},
    {name: "Claude Fable 5", date: "2026-06-09", source: 0, noteSources: [5, 6],
      note: "Suspended for all users from June 12 under a US export-control directive, and available again from July 1."},
    {name: "Claude Sonnet 5", date: "2026-06-30", source: 0},
    {name: "Claude Opus 5", date: "2026-07-24", source: 0},
    {name: "Claude Fable 5.1", date: "2026-09-01", source: 0},
    {name: "Claude Opus 5.5", date: "2026-09-22", source: 0},
    {name: "Claude Sonnet 5.5", date: "2026-09-28", source: 0},
    {name: "Claude Fable 5.2", date: "2026-11-09", source: 0},
    {name: "Claude Opus 5.6 and Sonnet 5.6", date: "2026-12-21", source: 0},
  ],
  outlook: [
    {kind: "maker", date: "2026-11-30", source: 1,
      said: "Anthropic delayed pretraining its next model by at least six weeks, from November to January, and paused the general release of new frontier models until its misuse classifiers improve."},
    {kind: "maker", date: "2026-12-10", source: 2,
      said: "Pretraining of the next frontier model is delayed until January, and will be delayed further if safety and security progress falls short."},
    {kind: "market", date: "2026-12-28", source: 3,
      said: "A new Fable model (5.3 or later) by January 31, 2027: 58%. By February 28: 89%."},
    {kind: "market", date: "2026-12-28", source: 4,
      said: "Any Claude 6 model by March 31, 2027: 21.5%. By June 30: 73%."},
  ],
  claims: [],
};

const GEMINI: ModelFacts = {
  entity: "gemini",
  model: "Gemini 4 Carbon",
  maker: "Google",
  released: "2026-11-10",
  checkedAt: "2026-12-28T03:39:13Z",
  sources: [
    {title: "Gemini API changelog", publisher: "Google", uri: "https://aistudio.google.com/docs/changelog", retrieved_at: "2026-12-28T03:39:12Z", content_hash: "e2f3e9f5e3df8f4b0c37ebb13f795f1b38d2c93689dc8f3bc4d80f6f1da48d12"},
    {title: "Alphabet Q3 2026 earnings: CEO remarks", publisher: "Google", uri: "https://blog.google/company-news/inside-google/message-ceo/alphabet-earnings-q3-2026/", retrieved_at: "2026-12-28T03:39:13Z", content_hash: "f3b785c5f273a80367610f50b437f10f3e667e8b7db7d070e278197a599e9e09"},
    {title: "Next general-purpose Gemini model released by...?", publisher: "Polymarket", uri: "https://gamma-api.polymarket.com/events?slug=next-general-purpose-gemini-model-released-by-20261219", page: "https://polymarket.com/event/next-general-purpose-gemini-model-released-by-20261219", retrieved_at: "2026-12-28T03:39:13Z", content_hash: "70e0fd5215f1918c2a480b8bac092ae0188ed584e54b76bf1c4c66ba50c2d72b"},
  ],
  facts: [],
  releaseScope: "Google's most capable Gemini model at each release, dated by its first public release in the Gemini API (preview and experimental releases count), from Gemini 1.5 Pro. Flash, Neon and Deep Think are left out.",
  releases: [
    {name: "Gemini 1.5 Pro", date: "2024-04-09", source: 0, note: "Public preview; generally available May 23, 2024."},
    {name: "Gemini 1.5 Pro-002", date: "2024-09-24", source: 0},
    {name: "Gemini 2.0 Pro", date: "2025-02-05", source: 0, note: "Experimental."},
    {name: "Gemini 2.5 Pro", date: "2025-03-25", source: 0, note: "Experimental; generally available June 17, 2025."},
    {name: "Gemini 3 Pro", date: "2025-11-18", source: 0, note: "Preview in the API."},
    {name: "Gemini 3.1 Pro", date: "2026-02-19", source: 0, note: "Preview in the API."},
    {name: "Gemini 4 Argon", date: "2026-10-13", source: 0},
    {name: "Gemini 4 Carbon", date: "2026-11-10", source: 0},
  ],
  outlook: [
    {kind: "maker", date: "2026-10-28", source: 1,
      said: "Sundar Pichai called Argon \"just the start of the Gemini 4 series\" and said more models were coming soon, including more efficient versions. Google has given no date for its next top model."},
    {kind: "market", date: "2026-12-28", source: 2,
      said: "A new general-purpose Gemini model of any tier, not only the top one, by January 15, 2027: 78.5%. By January 31: 90%."},
  ],
  claims: [],
};

const GROK: ModelFacts = {
  entity: "grok",
  model: "Grok 4.7",
  maker: "SpaceXSI",
  released: "2026-09-21",
  checkedAt: "2026-12-28T03:39:14Z",
  sources: [
    {title: "Grok-2 Beta Release", publisher: "SpaceXSI", uri: "https://spacexsi.com/news/grok-2", retrieved_at: "2026-12-28T03:37:55Z", content_hash: "b32d7312881d1a219cdb59aed3993bfcae52f3522db2d86bd9df59fe72734a97"},
    {title: "Grok 3 Beta", publisher: "SpaceXSI", uri: "https://spacexsi.com/news/grok-3", retrieved_at: "2026-12-28T03:37:56Z", content_hash: "70de926c5026f57daabbb4be7f74cab97d9b622714b2276239b46ffdda77d9c2"},
    {title: "Grok 4", publisher: "SpaceXSI", uri: "https://spacexsi.com/news/grok-4", retrieved_at: "2026-12-28T03:37:56Z", content_hash: "5315828ef1c669d4fbe5738dcb5d69419614db68478c467a4d2d307448044df1"},
    {title: "Grok 4.1", publisher: "SpaceXSI", uri: "https://spacexsi.com/news/grok-4-1", retrieved_at: "2026-12-28T03:37:56Z", content_hash: "b0c580ccf6a6abcb5e58c85c193338b503612c52eeb38960e66fa5f6392343dc"},
    {title: "Release notes", publisher: "SpaceXSI", uri: "https://docs.grok.com/developers/release-notes", retrieved_at: "2026-12-28T03:37:58Z", content_hash: "fb47eaea09fdfbb693b6aceb70272fc7be9a831bdf17e5d81c41884b24bb80b5"},
    {title: "xAI launches Grok 4.3 with improved agentic performance and lower pricing", publisher: "Artificial Analysis", uri: "https://artificialanalysis.ai/articles/xai-launches-grok-4-3-with-improved-agentic-performance-and-lower-pricing", retrieved_at: "2026-12-28T03:37:59Z", content_hash: "d4175687698203ac59d3ede93d1055447248de6b61c29876093514c73dfc3a82"},
    {title: "Grok 4.5", publisher: "SpaceXSI", uri: "https://spacexsi.com/news/grok-4-5", retrieved_at: "2026-12-28T03:37:57Z", content_hash: "f328bb591165de13f62f096d02f47392ed646443f2ec168f97a40828ebb09b81"},
    {title: "SpaceXAI launches Grok 4.5, its first built with Cursor's help", publisher: "Engadget", uri: "https://www.engadget.com/2211260/spacex-ai-grok-4-5-cursor/", retrieved_at: "2026-12-28T03:37:59Z", content_hash: "1967ec7c1eee3e130723fde60c6d91944f54651a3e7577c568a4dcc25e45ac20"},
    {title: "Grok 4.6", publisher: "SpaceXSI", uri: "https://spacexsi.com/news/grok-4-6", retrieved_at: "2026-12-28T03:37:57Z", content_hash: "8d6a18cc3340afb03794ac3e6e988313366af47a910d899795668aeb43809fde"},
    {title: "Grok 4.7", publisher: "SpaceXSI", uri: "https://spacexsi.com/news/grok-4-7", retrieved_at: "2026-12-28T03:37:58Z", content_hash: "a34df1877a0bc436dc7855d7b0d3bfcbb421dd91a52c89a57b2ded7689f84dca"},
    {title: "SpaceX Q2 2026 earnings call transcript", publisher: "SpaceX", uri: "https://s21.q4cdn.com/184289198/files/doc_financials/2026/q2/SpaceX-Q2-2026-Earnings_Transcript-FINAL.pdf", retrieved_at: "2026-12-28T03:37:59Z", content_hash: "226801d4638121fe0e612e0e19daa7f3dc9b220bad9b24cca2db20181b49159f"},
    {title: "Elon Musk calls Claude Opus 5.5 a 'masterpiece', admits Grok 4.8 won't match it", publisher: "Decrypt", uri: "https://decrypt.co/382956/elon-musk-calls-claude-opus-5-5-masterpiece-grok-wont-match", retrieved_at: "2026-12-28T03:38:00Z", content_hash: "b1585885cd3b45f66d848dbfac67e1cab8daa0105945d4894fc1bf3a403e29ef"},
    {title: "Musk revises Grok 4.8 plans, announces beta version", publisher: "ForkLog", uri: "https://forklog.com/en/musk-revises-grok-4-8-plans-announces-beta-version/", retrieved_at: "2026-12-28T03:39:13Z", content_hash: "8c20017d2cb8d1f2285a0513fc472ad1bcd8c1c18b41c842517f1ceb9cba2603"},
    {title: "Grok 5 released by...?", publisher: "Polymarket", uri: "https://gamma-api.polymarket.com/events?slug=grok-5-released-byptptpt-20260710195520919", page: "https://polymarket.com/event/grok-5-released-byptptpt-20260710195520919", retrieved_at: "2026-12-28T03:38:41Z", content_hash: "511916a7cc7d9170b6896adcabd3294f68b30ec81b2641e87107ce41ad3698fb"},
  ],
  facts: [],
  releaseScope: "The flagship Grok models of SpaceXSI (formerly xAI), dated by the company's own post or release notes, from Grok-2. Mini, fast, code and Imagine models are left out.",
  releases: [
    {name: "Grok-2", date: "2024-08-13", source: 0, note: "A beta for X Premium subscribers."},
    {name: "Grok 3", date: "2025-02-19", source: 1},
    {name: "Grok 4", date: "2025-07-09", source: 2},
    {name: "Grok 4.1", date: "2025-11-17", source: 3},
    {name: "Grok 4.20", date: "2026-03-10", source: 4, note: "Live in the API."},
    {name: "Grok 4.3", date: "2026-04-30", source: 5,
      excludeFromPace: "The company posted no announcement, and this date rests on one outside report, so the pace leaves it out."},
    {name: "Grok 4.5", date: "2026-07-16", source: 6, noteSources: [7],
      note: "The company's post is dated July 16; Engadget reported it already available in Cursor on July 9."},
    {name: "Grok 4.6", date: "2026-08-12", source: 8},
    {name: "Grok 4.7", date: "2026-09-21", source: 9},
  ],
  outlook: [
    {kind: "maker", date: "2026-08-04", source: 10,
      said: "Elon Musk, on SpaceX's earnings call: Grok 5 \"should be out before the end of this year.\""},
    {kind: "press", date: "2026-11-10", source: 11,
      said: "Musk said Grok 4.8 would trail Claude Opus 5.5, and that Grok 5 could surpass it in two or three months."},
    {kind: "press", date: "2026-12-25", source: 12,
      said: "Musk wrote that Grok 4.8 will use a 1.8-trillion-parameter looped model, with at least a beta \"shortly after Christmas.\""},
    {kind: "market", date: "2026-12-28", source: 13,
      said: "Grok 5 open to the public by December 31, 2026: 0.3%. By March 31, 2027: 37.5%."},
  ],
  claims: [
    {claim: "Grok 5 will be out before the end of 2026.", verdict: "unconfirmed", source: 13,
      finding: "Musk said this on August 4. With four days of the year left, Grok 5 had not been released, and Polymarket priced a release by December 31 at 0.3%."},
  ],
};

export const MODEL_FACTS: readonly ModelFacts[] = [GPT, CLAUDE, GEMINI, GROK];

export const modelFactsFor = (entity: string): ModelFacts | undefined => MODEL_FACTS.find((item) => item.entity === entity);

export const modelFactsStale = (item: ModelFacts, now: Date): boolean =>
  now.getTime() - Date.parse(item.checkedAt) > MODEL_FACTS_STALE_DAYS * 86_400_000;

/** The release pace, from every release with a confirmed date. */
export const releasePace = (item: ModelFacts, now: Date): CadenceEstimate | null =>
  cadenceEstimate(item.releases.filter((release) => !release.excludeFromPace), now);
