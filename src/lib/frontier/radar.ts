// On the radar: developments that are not yet one of our forecasts but are being argued by more than one
// independent, credible voice, so they may become one. Each source was fetched and hashed on retrieval. These record
// what people argued, not that anything has happened.
import type {ForecastTheme} from "./forecasts";

export interface RadarSource {
  title: string;
  author: string;
  publication: string;
  url: string;
  /** YYYY-MM-DD, or YYYY-MM when the page gives only a month. */
  published: string;
  retrieved_at: string;
  content_hash: string;
}

export interface RadarItem {
  key: string;
  title: string;
  /** What is being argued, in the site's own words. */
  summary: string;
  /** Why it matters for the forecasts, and which forecast it would test. */
  bearing: string;
  theme: ForecastTheme;
  forecasts: readonly string[];
  /** At least two, from independent authors. */
  sources: readonly RadarSource[];
}

export const RADAR: readonly RadarItem[] = [
  {key: "pace-self-improvement", theme: "automation", forecasts: ["FC-2030-07"],
    title: "Calls to slow AI that improves itself",
    summary: "People inside and close to the labs now argue in public for deliberately slowing AI once it can do AI research on its own, through outside evaluators, speed limits and rules that bind every lab.",
    bearing: "If pacing rules arrive, FC-2030-07 (AI does most of the work of building the next AI) could slip past 2030 by choice rather than for lack of ability.",
    sources: [
      {title: "We Must Pace the Frontier", author: "Dario Amodei", publication: "Dario Amodei", url: "https://www.darioamodei.com/post/we-must-pace-the-frontier", published: "2026-09", retrieved_at: "2026-12-28T03:59:45Z", content_hash: "d70bd69f733cc4e0614ced80b828ee15500b4d0b4827d4041210f6c6335e3098"},
      {title: "We Must Pace the Frontier, Part 2", author: "Dario Amodei", publication: "Dario Amodei", url: "https://www.darioamodei.com/post/we-must-pace-the-frontier-part-2", published: "2026-11", retrieved_at: "2026-12-28T03:59:44Z", content_hash: "4ebbc9650b890668b79f4442a4e9d87412999f60d5292cbe38f7b261e734ca73"},
      {title: "Brake before reaching the cliff", author: "Daniel Kokotajlo", publication: "AI Futures Project", url: "https://blog.aifutures.org/p/brake-before-reaching-the-cliff", published: "2026-12-23", retrieved_at: "2026-12-28T03:59:43Z", content_hash: "b1580974885b2831e0dbd673c0d07d0aeb95207522a657165b4329470575c074"},
    ]},
  {key: "attack-defense-asymmetry", theme: "breakage", forecasts: ["FC-2030-04"],
    title: "AI tilts cybersecurity toward attackers",
    summary: "The president of OpenAI and the chief executive of Microsoft argue that agents have made attacks cheap and fast while defense stays slow and costly, and that organizations have a short window to catch up.",
    bearing: "Agents chaining attacks is a close cousin of FC-2030-04 (permission laundering between chained agents). If incidents follow, that forecast's confidence should rise.",
    sources: [
      {title: "The Defender's Window", author: "Greg Brockman", publication: "Greg Brockman's blog", url: "https://blog.gregbrockman.com/the-defenders-window", published: "2026-08-16", retrieved_at: "2026-12-28T03:59:45Z", content_hash: "c6f252fc87c0c981f619dee7a4d27f0893d79094056e16107db042803ecaddb4"},
      {title: "The asymmetry of fire and new physics of cyber", author: "Satya Nadella", publication: "sn scratchpad", url: "https://snscratchpad.com/posts/the-asymmetry-of-fire/", published: "2026-12-20", retrieved_at: "2026-12-28T03:59:43Z", content_hash: "31091174e9faa70ac7d1ac413729ccd77751630adc706bccaf7006593b4281c9"},
    ]},
];
