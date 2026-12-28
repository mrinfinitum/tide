// What other people expect, and when: published forecasts, targets organizations have set themselves, and trend
// extrapolations their authors stated. Each cites a hashed signal in forecasts.ts. None is a Frontier Drift forecast,
// and none is an observation; each says who expects what, by when, and when they said it.

export type OutsideKind = "forecast" | "goal" | "extrapolation";

export const OUTSIDE_KIND_LABELS: Record<OutsideKind, string> = {
  forecast: "Forecast",
  goal: "Stated goal",
  extrapolation: "Trend, if it held",
};

export interface OutsideForecast {
  /** The year the expectation lands in; `by` refines it in words ("July 2027", "before 2028"). */
  year: number;
  by: string;
  what: string;
  who: string;
  kind: OutsideKind;
  /** Conditions or odds the source attaches, in plain words. */
  terms?: string;
  /** Key into SIGNALS. */
  signal: string;
}

export const OUTSIDE_FORECASTS: readonly OutsideForecast[] = [
  {year: 2027, by: "2027", what: "AI that outdoes the best human AI researchers", who: "AI Futures Project, the six authors of AI 2027", kind: "forecast",
    terms: "All six now expect it in 2027, unless development is deliberately slowed.", signal: "aifutures-q35"},
  {year: 2027, by: "July 2027", what: "Agents finish METR's longest tasks, about 200 hours of expert work, half the time", who: "METR", kind: "extrapolation",
    terms: "METR's own naive extrapolation of its trend; it says its measurements are getting harder to trust.", signal: "metr-q4-2026"},
  {year: 2027, by: "before 2028", what: "AI that can do all white-collar work", who: "AI Futures Project", kind: "forecast",
    terms: "A 35–65% chance, not a firm expectation.", signal: "aifutures-q35"},
  {year: 2027, by: "August 2027", what: "A weakly general AI system announced", who: "Metaculus forecasters", kind: "forecast",
    terms: "The community median of about 1,800 forecasters, read 28 December 2026; it moves every day. Middle range: September 2026 to October 2029.", signal: "metaculus-weak-agi"},
  {year: 2027, by: "2027 to 2028", what: "Powerful AI: a \"country of geniuses in a datacenter\"", who: "Dario Amodei, Anthropic's chief executive, in a personal essay", kind: "forecast",
    terms: "\"As little as 1–2 years away\" when written in January 2026, though it could be considerably further out.", signal: "amodei-adolescence"},
  {year: 2028, by: "March 2028", what: "An automated AI researcher", who: "OpenAI", kind: "goal",
    terms: "OpenAI says it reached its earlier goal, an automated research intern, in September 2026, by its own measurements.", signal: "openai-research-acceleration"},
  {year: 2028, by: "end of 2028", what: "AI that can train its own successor", who: "Jack Clark, Anthropic co-founder, writing personally", kind: "forecast",
    terms: "About a 60% chance; 30% for 2027.", signal: "clark-import-ai-455"},
  {year: 2029, by: "2029", what: "AI at human level", who: "Ray Kurzweil", kind: "forecast",
    terms: "First predicted in 1999 and repeated in 2024.", signal: "kurzweil-science-friday"},
  {year: 2030, by: "May 2030", what: "A general AI system announced", who: "Metaculus forecasters", kind: "forecast",
    terms: "The community median of about 1,900 forecasters, read 28 December 2026; it moves every day. Middle range: February 2028 to July 2035.", signal: "metaculus-agi"},
  {year: 2030, by: "2030", what: "Training runs that exceed GPT-4 as far as GPT-4 exceeded GPT-2", who: "Epoch AI", kind: "forecast",
    terms: "About 2e29 FLOP, judged feasible given power, chips and data. Feasible does not mean someone will do it.", signal: "epoch-scaling-2030"},
  {year: 2031, by: "2031 to 2036", what: "AI that can do everything the field set out to build", who: "Demis Hassabis, Google DeepMind's chief executive", kind: "forecast",
    terms: "\"Five to ten years away,\" said in January 2026.", signal: "hassabis-big-technology"},
  {year: 2045, by: "2045", what: "The Singularity", who: "Ray Kurzweil", kind: "forecast",
    terms: "\"I'm sticking with that prediction,\" he said in 2024.", signal: "kurzweil-science-friday"},
  {year: 2047, by: "2047", what: "Even odds that machines beat people at every task", who: "2,778 AI researchers surveyed in October 2023", kind: "forecast",
    terms: "A 10% chance by 2027 and 50% by 2047, two years past this page's horizon. The slowest view here.", signal: "grace-ai-authors"},
];

/** Sorted by year, then in the order written. */
export const outsideForecastsByYear = (): OutsideForecast[] =>
  OUTSIDE_FORECASTS.map((item, index) => ({item, index})).sort((a, b) => a.item.year - b.item.year || a.index - b.index).map(({item}) => item);
