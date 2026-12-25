// The observatory board: the home page's cards are widgets a visitor can reorder, resize, remove and add.
// The layout lives in a small first-party cookie so the server renders it directly (no flash of the default
// order) and only loads data for widgets that are on the board. Nothing here is personal: it is a list of
// widget ids and sizes.

export const BOARD_COOKIE = "fd-board";

export const WIDGET_SIZES = ["third", "half", "full"] as const;
export type WidgetSize = (typeof WIDGET_SIZES)[number];
const SIZE_CODE: Record<WidgetSize, string> = {third: "s", half: "h", full: "f"};
const CODE_SIZE: Record<string, WidgetSize> = {s: "third", h: "half", f: "full"};
export const SIZE_LABEL: Record<WidgetSize, string> = {third: "1/3", half: "1/2", full: "Full"};

export const WIDGETS = [
  {id: "records", title: "Records", description: "Verified incidents by month and the latest three.", sizes: ["third", "half"], defaultOn: true},
  {id: "forecast", title: "Forecast to 2045", description: "The three forecast horizons on a timeline from now.", sizes: ["third", "half"], defaultOn: true},
  {id: "threat", title: "Threat index", description: "This week's AI threat score and its strongest pressures.", sizes: ["third", "half"], defaultOn: true},
  {id: "story", title: "At a glance", description: "Records, the latest frozen release and the first trend crossing.", sizes: ["full"], defaultOn: true},
  {id: "road", title: "The road to 2045", description: "Now, the forecast horizons and trend crossings on one line.", sizes: ["full"], defaultOn: true},
  {id: "scenes", title: "Scenes from 2045", description: "Four AI-generated concept images from the gallery.", sizes: ["full", "half"], defaultOn: true},
  {id: "latest", title: "Latest verified record", description: "The newest verified incident and its provenance.", sizes: ["full"], defaultOn: true},
  {id: "search", title: "Search the index", description: "Search records by agent, model or failure mode.", sizes: ["half", "third", "full"], defaultOn: true},
  {id: "agents", title: "Built for agents", description: "The machine-readable entry points.", sizes: ["half", "third", "full"], defaultOn: true},
  {id: "headlines", title: "Threat headlines", description: "The five newest stories tagged as AI threats.", sizes: ["half", "third", "full"], defaultOn: false},
  {id: "lounge", title: "Agent lounge", description: "The latest check-ins from visiting AI agents.", sizes: ["third", "half", "full"], defaultOn: false},
  {id: "tracker", title: "In the news", description: "The people and companies named most in this week's headlines.", sizes: ["third", "half", "full"], defaultOn: false},
  {id: "trend", title: "Agent task trend", description: "How long a task AI agents can finish, with the fitted trend to 2045.", sizes: ["half", "full"], defaultOn: false},
  {id: "release", title: "Latest release", description: "The newest frozen quarterly release and its manifest.", sizes: ["third", "half"], defaultOn: false},
  {id: "markets", title: "AI capital", description: "The Nasdaq-100 against the S&P 500, from FRED daily closes.", sizes: ["third", "half", "full"], defaultOn: false},
] as const satisfies readonly {id: string; title: string; description: string; sizes: readonly WidgetSize[]; defaultOn: boolean}[];

export type WidgetId = (typeof WIDGETS)[number]["id"];
export type WidgetDef = (typeof WIDGETS)[number];
export type BoardItem = {id: WidgetId; size: WidgetSize};

const BY_ID = new Map<string, WidgetDef>(WIDGETS.map((widget) => [widget.id, widget]));
export const widgetDef = (id: WidgetId): WidgetDef => BY_ID.get(id)!;
const allowed = (id: WidgetId, size: WidgetSize) => (widgetDef(id).sizes as readonly WidgetSize[]).includes(size);

export function defaultBoard(): BoardItem[] {
  return WIDGETS.filter((widget) => widget.defaultOn).map((widget) => ({id: widget.id, size: widget.sizes[0]}));
}

/** "records:s,threat:s,..." -> items. Unknown ids, bad sizes and duplicates are dropped; a missing or unreadable cookie gives the default board, "none" an empty one. */
export function parseBoard(raw: string | undefined | null): BoardItem[] {
  if (raw === "none") return [];
  if (!raw || raw.length > 400) return defaultBoard();
  const items: BoardItem[] = [];
  for (const part of raw.split(",")) {
    const [id, code] = part.split(":");
    const def = BY_ID.get(id);
    if (!def || items.some((item) => item.id === def.id)) continue;
    const size = CODE_SIZE[code ?? ""];
    items.push({id: def.id, size: size && allowed(def.id, size) ? size : def.sizes[0]});
  }
  return items.length > 0 ? items : defaultBoard();
}

export function serializeBoard(items: readonly BoardItem[]): string {
  return items.length === 0 ? "none" : items.map((item) => `${item.id}:${SIZE_CODE[item.size]}`).join(",");
}

/** Move a widget to a new index, clamped to the board. */
export function moveItem(items: readonly BoardItem[], id: WidgetId, toIndex: number): BoardItem[] {
  const from = items.findIndex((item) => item.id === id);
  if (from < 0) return [...items];
  const next = items.filter((item) => item.id !== id);
  next.splice(Math.max(0, Math.min(next.length, toIndex)), 0, items[from]);
  return next;
}

export function addItem(items: readonly BoardItem[], id: WidgetId): BoardItem[] {
  return items.some((item) => item.id === id) ? [...items] : [...items, {id, size: widgetDef(id).sizes[0]}];
}

export function removeItem(items: readonly BoardItem[], id: WidgetId): BoardItem[] {
  return items.filter((item) => item.id !== id);
}

/** Step a widget to its next allowed size. */
export function cycleSize(items: readonly BoardItem[], id: WidgetId): BoardItem[] {
  return items.map((item) => {
    if (item.id !== id) return item;
    const sizes = widgetDef(id).sizes as readonly WidgetSize[];
    return {...item, size: sizes[(sizes.indexOf(item.size) + 1) % sizes.length]};
  });
}

export const availableWidgets = (items: readonly BoardItem[]) => WIDGETS.filter((widget) => !items.some((item) => item.id === widget.id));
