import type { TodayDashboard } from "@/lib/types/dashboard";

export const todayDashboard: TodayDashboard = {
  asOf: "August 26, 2026 · 9:42 AM CT",
  regime: {
    label: "Unavailable",
    description: "The verified component scores do not currently meet the regime coverage requirement.",
    confidence: 0,
    tone: "neutral",
  },
  tides: [
    { id: "liquidity", label: "Liquidity", score: 78, state: "Expanding", direction: "up", tone: "positive", change7d: 3, change30d: 9, detail: "Global money conditions are broadening." },
    { id: "inflation", label: "Inflation", score: 63, state: "Cooling", direction: "down", tone: "positive", detail: "Headline 2.8% · Core 3.0%" },
    { id: "labor", label: "Labor", score: 58, state: "Softening", direction: "down", tone: "negative", detail: "Unemployment 4.4% · 3M +0.2%" },
    { id: "housing", label: "Housing", score: 46, state: "Cooling", direction: "down", tone: "negative", detail: "Mortgage 6.2% · Inventory rising" },
    { id: "risk", label: "Risk assets", score: 74, state: "Improving", direction: "up", tone: "positive", detail: "Equities, credit and volatility are improving." },
  ],
};
