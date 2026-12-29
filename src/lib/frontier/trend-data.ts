// Sourced observations behind the trend extrapolations. Every value is as its source states it, or arithmetic
// on stated components where marked "derived". Each source was fetched and hashed on the retrieval date.
// Projections computed from these are scenarios ("if the fitted trend held"), never observations.
import {fitSeries,PROJECT_TO,type TrendSeries} from "./trend-chart";
import {trendFreshness} from "./trend-freshness";
import {crossingYear,decimalYear} from "./trends";

const RETRIEVED = "2026-12-24T06:05:27Z";
const MIN_PER_HOUR = 60;

export const TREND_SERIES: readonly TrendSeries[] = [
  {
    key: "agent-horizon",
    title: "How long a task AI agents can finish",
    question: "The length of software task, measured in human expert time, that frontier models complete half the time (METR 50% time horizon).",
    unit: "minutes",
    model: "exponential",
    floor: 0.03,
    ceiling: 1e6,
    thresholds: [
      {value: 40 * MIN_PER_HOUR, label: "A work week"},
      {value: 167 * MIN_PER_HOUR, label: "A work month"},
      {value: 2000 * MIN_PER_HOUR, label: "A work year"},
    ],
    caveat: "Measured on METR's software tasks, not all work. A 50% success rate is not reliability. METR stopped updating this series in September 2026 because models had outgrown its tasks. Its November 2026 update moved to a harder task set, where the best public models reach up to about 27 hours, doubling roughly every 3.6 months; those figures use different tasks, so they are not plotted on this line.",
    cadence: {kind: "rolling", days: 90, note: "METR has stopped this series and now reports on a harder task set; check each quarter for a new release."},
    // METR's own fit on the same file: doubling_time_in_days.from_2023_on.point_estimate = 128.744 (95% CI 104–158).
    recentPace: {text: "since 2023, METR's own fit: ×2 every 4 months", source: 0},
    sources: [
      {title: "Time Horizon 1.1 benchmark results (YAML)", publisher: "METR", uri: "https://metr.org/assets/benchmark_results_1_1.yaml", published: "2026-09", retrieved_at: RETRIEVED, content_hash: "aae31902b0519a4da73e16643915e5e8aca13cd3315c3aac893ce3d6dfe92ad9"},
      {title: "Task-completion time horizons of frontier AI models", publisher: "METR", uri: "https://metr.org/time-horizons/", published: "2026-09", retrieved_at: RETRIEVED, content_hash: "d05c77bf906a0e37bb9e3c8de2b32067a6ffe071a432699e8935515fd541c61a"},
      {title: "AI R&D-relevant model capabilities are improving rapidly and are getting harder to measure", publisher: "METR", uri: "https://metr.org/blog/2026-11-20-q4-2026-capability-update/", published: "2026-11", retrieved_at: "2026-12-28T03:18:06Z", content_hash: "c0717bb0de291a0be7a9152a95b744a37a8675fab67f0d989b1441fbf4cbf1f8"},
    ],
    // State-of-the-art models only, as METR fits its trend. Values in minutes (p50_horizon_length.estimate).
    observations: [
      {label: "GPT-2", date: "2019-02", value: 0.054, source: 0},
      {label: "GPT-3 (davinci-002)", date: "2020-05", value: 0.14, source: 0},
      {label: "GPT-3.5 Turbo Instruct", date: "2022-03", value: 0.6, source: 0},
      {label: "GPT-4", date: "2023-03", value: 3.99, source: 0},
      {label: "GPT-4 1106", date: "2023-11", value: 4.04, source: 0},
      {label: "GPT-4o", date: "2024-05", value: 6.99, source: 0},
      {label: "Claude 3.5 Sonnet (June)", date: "2024-06", value: 11.4, source: 0},
      {label: "o1-preview", date: "2024-09", value: 20.33, source: 0},
      {label: "Claude 3.5 Sonnet (October)", date: "2024-10", value: 20.52, source: 0},
      {label: "o1", date: "2024-12", value: 38.83, source: 0},
      {label: "Claude 3.7 Sonnet", date: "2025-02", value: 60.39, source: 0},
      {label: "o3", date: "2025-04", value: 119.73, source: 0},
      {label: "GPT-5", date: "2025-08", value: 203.01, source: 0},
      {label: "Gemini 3 Pro", date: "2025-11", value: 224.33, source: 0},
      {label: "Claude Opus 4.5", date: "2025-11", value: 292.99, source: 0},
      {label: "GPT-5.2", date: "2025-12", value: 352.25, source: 0},
      {label: "Claude Opus 4.6", date: "2026-02", value: 718.81, source: 0},
      {label: "Claude Mythos Preview (early)", date: "2026-04", value: 1044.78, source: 0, excluded: "above 16 hours, which METR says its task suite cannot measure reliably"},
    ],
  },
  {
    key: "training-compute",
    title: "Compute used to train the largest AI model",
    question: "Training compute of each model that set a new record in Epoch AI's dataset since 2010 (estimates rated Confident or Likely).",
    unit: "flop",
    model: "exponential",
    floor: 1e14,
    ceiling: 1e32,
    thresholds: [
      {value: 2.1e28, label: "1,000× GPT-4"},
      {value: 2.1e31, label: "1,000,000× GPT-4"},
    ],
    caveat: "Epoch has no compute estimate for several recent frontier models, so records may be missed. Power, chip supply, cost and training data all limit how long this rate can continue. Most values are Epoch's estimates, not disclosed figures.",
    cadence: {kind: "rolling", days: 60, note: "Epoch updates its model database every few weeks."},
    sources: [
      {title: "Data on AI models: notable AI models (CSV, CC BY 4.0)", publisher: "Epoch AI", uri: "https://epoch.ai/data/notable_ai_models.csv", published: "2026-12", retrieved_at: RETRIEVED, content_hash: "0f6f82dbd88f7d74f10cac2969fb4e8d0ab35d75939b7a3a57839ee0acb201d0"},
      {title: "Trends in artificial intelligence", publisher: "Epoch AI", uri: "https://epoch.ai/trends", published: "2026-11", retrieved_at: RETRIEVED, content_hash: "44f5ae98b3f757a24698881e5ac31d82cd6aca37b6e0de08963259ec8e6c9daa"},
    ],
    observations: [
      {label: "Feedforward NN", date: "2010-05", value: 3.5e14, source: 0},
      {label: "iCCCP", date: "2010-06", value: 1.08e15, source: 0},
      {label: "Pooling CNN (Caltech 101)", date: "2010-09", value: 1.22e15, source: 0},
      {label: "Pooling CNN (NORB)", date: "2010-09", value: 1.46e15, source: 0},
      {label: "Deep Autoencoders", date: "2011-04", value: 3.67e16, source: 0},
      {label: "CNN Committee (MNIST)", date: "2011-09", value: 5.2e16, source: 0},
      {label: "Dropout (ImageNet)", date: "2012-06", value: 2.73e17, source: 0},
      {label: "Unsupervised High-level Feature Learner", date: "2012-07", value: 6e17, source: 0},
      {label: "DistBelief NNLM", date: "2013-01", value: 2.61e18, source: 0},
      {label: "SPPNet", date: "2014-06", value: 3.41e18, source: 0},
      {label: "VGG19", date: "2014-09", value: 1.1e19, source: 0},
      {label: "VGG16", date: "2014-09", value: 1.23e19, source: 0},
      {label: "Seq2Seq LSTM", date: "2014-09", value: 5.6e19, source: 0},
      {label: "AlphaGo Fan", date: "2015-10", value: 3.8e20, source: 0},
      {label: "GNMT", date: "2016-09", value: 6.62e21, source: 0},
      {label: "ResNeXt-101 32x48d", date: "2018-05", value: 8.74e21, source: 0},
      {label: "Megatron-LM (8.3B)", date: "2019-09", value: 9.1e21, source: 0},
      {label: "Megatron-BERT", date: "2019-09", value: 2.2e22, source: 0},
      {label: "T5-11B", date: "2019-10", value: 3.3e22, source: 0},
      {label: "AlphaStar", date: "2019-10", value: 1.08e23, source: 0},
      {label: "Meena", date: "2020-01", value: 1.12e23, source: 0},
      {label: "GPT-3 175B", date: "2020-05", value: 3.14e23, source: 0},
      {label: "Jurassic-1-Jumbo", date: "2021-08", value: 3.7e23, source: 0},
      {label: "FLAN 137B", date: "2021-09", value: 2.05e24, source: 0},
      {label: "PaLM (540B)", date: "2022-04", value: 2.5272e24, source: 0},
      {label: "Minerva (540B)", date: "2022-06", value: 2.74e24, source: 0},
      {label: "GPT-4", date: "2023-03", value: 2.1e25, source: 0},
      {label: "Llama 3.1 405B", date: "2024-07", value: 3.8e25, source: 0},
      {label: "Grok 3", date: "2025-02", value: 3.5e26, source: 0},
      {label: "GPT-4.5", date: "2025-02", value: 3.8e26, source: 0},
      {label: "GPT-6 Astra", date: "2026-09", value: 9.4e26, source: 0},
    ],
  },
  {
    key: "bot-traffic",
    title: "Share of web traffic that is automated",
    question: "Bots (good and bad) as a share of all web traffic Imperva observed each year.",
    unit: "percent",
    model: "logistic",
    floor: 0,
    ceiling: 100,
    thresholds: [
      {value: 75, label: "Three in four requests automated"},
      {value: 90, label: "Nine in ten requests automated"},
    ],
    caveat: "One vendor's view of the traffic it protects, not the whole web. The fit uses 2019 on, the steady rise since bot traffic bottomed out; 2025 was stated as \"more than 53%\", plotted at 53%. Agents acting for people may be counted as bots.",
    cadence: {kind: "annual", month: 4, graceDays: 45, note: "Thales publishes the Bad Bot Report each spring."},
    sources: [
      {title: "2022 Imperva Bad Bot Report (archived copy of imperva.com PDF)", publisher: "Imperva", uri: "https://web.archive.org/web/20251223034922/https://www.imperva.com/resources/reports/2022-Imperva-Bad-Bot-Report.pdf", published: "2022-05", retrieved_at: RETRIEVED, content_hash: "8ac2ca56706372a45509f2e65ce7cf52b520bd7b2e90694ad98cff163559e15c"},
      {title: "2023 Imperva Bad Bot Report (archived copy of imperva.com PDF)", publisher: "Imperva", uri: "https://web.archive.org/web/20261204091343/https://www.imperva.com/resources/reports/2023-Imperva-Bad-Bot-Report.pdf", published: "2023-05", retrieved_at: RETRIEVED, content_hash: "15897f006980b98d8b607c52d602ff7670d9ec9f694a2b0931799f8ba1e8b09d"},
      {title: "Bots now make up nearly half of all internet traffic globally", publisher: "Thales", uri: "https://cpl.thalesgroup.com/about-us/newsroom/bots-now-make-up-nearly-half-of-all-internet-traffic-globally", published: "2024-04", retrieved_at: RETRIEVED, content_hash: "738647a4fcef9e6969cc15a878a879a5c4f05d05d5eeddbc3b85f3db9ac891c6"},
      {title: "2025 Imperva Bad Bot Report: AI and internet traffic", publisher: "Thales", uri: "https://cpl.thalesgroup.com/about-us/newsroom/2025-imperva-bad-bot-report-ai-internet-traffic", published: "2025-04", retrieved_at: RETRIEVED, content_hash: "b3b4d6baa3020e78107d2eb034e5ea593b2ef3534dc7627dc9de25821a38c3bb"},
      {title: "AI-driven bot attacks surged, according to Bad Bot Report", publisher: "Thales", uri: "https://cpl.thalesgroup.com/about-us/newsroom/ai-driven-bot-attacks-surged-according-to-bad-bot-report", published: "2026-04", retrieved_at: RETRIEVED, content_hash: "45363d1b3b09fc6f7ea86cad9fa839d4dc7e103db1417f296a6d7d40de6b546c"},
    ],
    observations: [
      {label: "2014 · derived: 100% minus 40.9% human", date: "2014", value: 59.1, source: 0, excluded: "before the 2019 low; Imperva attributes the 2014 spike to more aggressive Bing indexing"},
      {label: "2015 · derived: 100% minus 54.4% human", date: "2015", value: 45.6, source: 0, excluded: "before the 2019 low, when bot traffic was still falling"},
      {label: "2016 · derived: 100% minus 61.3% human", date: "2016", value: 38.7, source: 0, excluded: "before the 2019 low, when bot traffic was still falling"},
      {label: "2017 · derived: 100% minus 57.8% human", date: "2017", value: 42.2, source: 0, excluded: "before the 2019 low, when bot traffic was still falling"},
      {label: "2018 · derived: 100% minus 62.1% human", date: "2018", value: 37.9, source: 0, excluded: "before the 2019 low, when bot traffic was still falling"},
      {label: "2019 · derived: 100% minus 62.8% human", date: "2019", value: 37.2, source: 0},
      {label: "2020", date: "2020", value: 40.8, source: 0},
      {label: "2021", date: "2021", value: 42.3, source: 0},
      {label: "2022", date: "2022", value: 47.4, source: 1},
      {label: "2023", date: "2023", value: 49.6, source: 2},
      {label: "2024", date: "2024", value: 51, source: 3},
      {label: "2025 · stated as more than 53%", date: "2025", value: 53, source: 4},
    ],
  },
  {
    key: "people-online",
    title: "Share of people using the internet",
    question: "Individuals using the internet as a share of world population, ITU estimates (Facts and Figures 2026 series).",
    unit: "percent",
    model: "logistic",
    floor: 0,
    ceiling: 100,
    thresholds: [
      {value: 90, label: "Nine in ten people online"},
      {value: 95, label: "Nineteen in twenty people online"},
    ],
    caveat: "ITU revises the whole series each edition; these are all from the November 2026 edition, and 2026 is its estimate for the current year. The last offline people are the hardest and costliest to connect, so an S-curve may be optimistic at the top.",
    cadence: {kind: "annual", month: 11, graceDays: 45, note: "ITU publishes new estimates each November."},
    sources: [
      {title: "Key ICT indicators for the world and special regions, November 2026 (XLSX)", publisher: "ITU", uri: "https://www.itu.int/en/ITU-D/Statistics/Documents/facts/ITU_regional_global_Key_ICT_indicator_aggregates_Nov_2026.xlsx", published: "2026-11", retrieved_at: RETRIEVED, content_hash: "f9a4f91991981105f05f536873ca6b6519a19b3bf57a92ffc4061bdc1dc5e0c7"},
    ],
    observations: [
      [2005, 15.7], [2006, 17.4], [2007, 20.4], [2008, 22.9], [2009, 25.5], [2010, 28.6], [2011, 31.0], [2012, 33.5], [2013, 35.5], [2014, 37.6], [2015, 40.0],
      [2016, 43.8], [2017, 46.6], [2018, 49.7], [2019, 53.9], [2020, 60.3], [2021, 64.0], [2022, 67.5], [2023, 70.2], [2024, 72.3], [2025, 74.1], [2026, 76.3],
    ].map(([year, value]) => ({label: year === 2026 ? "2026 · ITU estimate for the current year" : String(year), date: String(year), value, source: 0})),
  },
];

export function trendSeries(key: string): TrendSeries | undefined {
  return TREND_SERIES.find((series) => series.key === key);
}

/** Threshold crossings shown on the 2025–2045 timeline: [series key, threshold label, timeline label]. */
const TIMELINE_PICKS: readonly [string, string, string][] = [
  ["training-compute", "1,000× GPT-4", "A training run 1,000× GPT-4"],
  ["agent-horizon", "A work week", "Agents finish a week-long task half the time"],
  ["agent-horizon", "A work year", "Agents finish a year-long task half the time"],
  ["people-online", "Nine in ten people online", "Nine in ten people online"],
  ["bot-traffic", "Three in four requests automated", "Three in four web requests automated"],
];

/** When each picked trend crosses its threshold, if the fitted trend held. Only future crossings up to 2045.
 * A crossing computed from stale data says so. */
export function timelineCrossings(nowMs: number): {year: number; label: string; detail: string; href: string; stale: boolean}[] {
  return TIMELINE_PICKS.flatMap(([key, threshold, label]) => {
    const series = trendSeries(key);
    const value = series?.thresholds.find((t) => t.label === threshold)?.value;
    if (!series || value === undefined) throw new Error(`Unknown timeline crossing: ${key} / ${threshold}`);
    const year = crossingYear(fitSeries(series), value);
    const lastObserved = Math.max(...series.observations.filter((o) => !o.excluded).map((o) => decimalYear(o.date)));
    if (year === null || year <= lastObserved || year > PROJECT_TO) return [];
    const source = series.sources[0].publisher;
    const stale = trendFreshness(series, nowMs).status === "stale";
    return [{year, label, detail: `${Math.floor(year)} · ${source} trend${stale ? " · stale data" : ""}`, href: `#trend-${key}`, stale}];
  }).sort((a, b) => a.year - b.year);
}
