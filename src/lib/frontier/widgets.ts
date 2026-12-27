// The observatory board: the home page's cards are widgets a visitor can reorder, resize, remove and add.
// The layout lives in a small first-party cookie so the server renders it directly (no flash of the default
// order) and only loads data for widgets that are on the board. Nothing here is personal: it is a list of
// widget ids and widths.

export const BOARD_COOKIE = "fd-board";

/** How many square columns a widget spans. Every widget is one square tall. */
export const WIDGET_SPANS = [1, 2, 3, 4] as const;
export type WidgetSpan = (typeof WIDGET_SPANS)[number];
export const MAX_SPAN: WidgetSpan = 4;
export const clampSpan = (n: number): WidgetSpan => Math.max(1, Math.min(MAX_SPAN, Math.round(n) || 1)) as WidgetSpan;

export const WIDGETS = [
  {id: "records", title: "Records", description: "Verified incidents by month and the latest three.", defaultOn: true},
  {id: "forecast", title: "Forecast to 2045", description: "The three forecast horizons on a timeline from now.", defaultOn: true},
  {id: "threat", title: "Threat index", description: "This week's AI threat score and its strongest pressures.", defaultOn: true},
  {id: "stablecoins", title: "Stablecoins", description: "Total stablecoin supply, its 30-day change, the largest coins and the newest headline.", defaultOn: true},
  {id: "kardashev", title: "Kardashev scale", description: "Humanity's energy rating on Carl Sagan's scale, from measured world energy use.", defaultOn: true},
  {id: "story", title: "At a glance", description: "Records, the latest frozen release and the first trend crossing.", defaultOn: true},
  {id: "road", title: "The road to 2045", description: "Now, the forecast horizons and trend crossings on one line.", defaultOn: true},
  {id: "news", title: "Latest news", description: "The newest stories, led by the publishers' own images.", defaultOn: true},
  {id: "scenes", title: "Scenes from 2045", description: "AI-generated concept images from the gallery; more as the card grows.", defaultOn: true},
  {id: "latest", title: "Latest verified record", description: "The newest verified incident and its provenance.", defaultOn: true},
  {id: "search", title: "Search the index", description: "Search records by agent, model or failure mode.", defaultOn: true},
  {id: "agents", title: "Built for agents", description: "The machine-readable entry points.", defaultOn: true},
  {id: "headlines", title: "Threat headlines", description: "The five newest stories tagged as AI threats.", defaultOn: false},
  {id: "lounge", title: "Agent lounge", description: "The latest check-ins from visiting AI agents.", defaultOn: false},
  {id: "trend", title: "Agent task trend", description: "How long a task AI agents can finish, with the fitted trend to 2045.", defaultOn: false},
  {id: "release", title: "Latest release", description: "The newest frozen quarterly release and its manifest.", defaultOn: false},
  {id: "markets", title: "AI capital", description: "The Nasdaq-100 against the S&P 500, from FRED daily closes.", defaultOn: false},
  {id: "arts", title: "Arts and generative AI", description: "The newest stories on image, video and music generators and AI in the arts.", defaultOn: false},
  {id: "power", title: "Power mix", description: "What share of US and world electricity comes from each source, from official data.", defaultOn: false},
  {id: "circular", title: "Circular deals", description: "The largest binding AI deals where money flows back to the investor, with totals.", defaultOn: false},
  {id: "buildout", title: "AI build-out", description: "The largest disclosed AI capital programs, their budgets and where each stands.", defaultOn: false},
] as const satisfies readonly {id: string; title: string; description: string; defaultOn: boolean}[];

export type WidgetId = (typeof WIDGETS)[number]["id"];
export type WidgetDef = (typeof WIDGETS)[number];
/** A tracker tile: "t-" and the tracker's id (see trackers.ts). A board may hold several. */
export type TrackerTileId = `t-${string}`;
export type TileId = WidgetId | TrackerTileId;
export type BoardItem = {id: TileId; span: WidgetSpan};

const TRACKER_TILE = /^t-[a-z0-9]{1,10}$/;
export const isTrackerTile = (id: string): id is TrackerTileId => TRACKER_TILE.test(id);
/** Older boards had one "tracker" and one "watch" widget; they are now the default trackers. */
const LEGACY: Record<string, TrackerTileId> = {tracker: "t-all", watch: "t-mine"};
/** Where the default trackers sit on the default board. */
const DEFAULT_TRACKER_TILES: {after: WidgetId; id: TrackerTileId}[] = [{after: "threat", id: "t-all"}, {after: "news", id: "t-mine"}];

const BY_ID = new Map<string, WidgetDef>(WIDGETS.map((widget) => [widget.id, widget]));
export const widgetDef = (id: WidgetId): WidgetDef => BY_ID.get(id)!;

export function defaultBoard(): BoardItem[] {
  return WIDGETS.filter((widget) => widget.defaultOn).flatMap((widget) => [
    {id: widget.id as TileId, span: 1 as WidgetSpan},
    ...DEFAULT_TRACKER_TILES.filter((tile) => tile.after === widget.id).map((tile) => ({id: tile.id as TileId, span: 1 as WidgetSpan})),
  ]);
}

/**
 * "records:1,threat:2,..." -> items. Unknown ids and duplicates are dropped and an unreadable width becomes one
 * square (this includes the older s/h/f size codes, which the board showed as single squares). A missing or
 * unreadable cookie gives the default board, "none" an empty one.
 */
export function parseBoard(raw: string | undefined | null): BoardItem[] {
  if (raw === "none") return [];
  if (!raw || raw.length > 400) return defaultBoard();
  const items: BoardItem[] = [];
  for (const part of raw.split(",")) {
    const [raw = "", code] = part.split(":");
    const name = LEGACY[raw] ?? raw;
    const id: TileId | undefined = isTrackerTile(name) ? name : BY_ID.get(name)?.id;
    if (!id || items.some((item) => item.id === id)) continue;
    const span = /^[1-4]$/.test(code ?? "") ? clampSpan(Number(code)) : 1;
    items.push({id, span});
  }
  return items.length > 0 ? items : defaultBoard();
}

export function serializeBoard(items: readonly BoardItem[]): string {
  return items.length === 0 ? "none" : items.map((item) => `${item.id}:${item.span}`).join(",");
}

/** Move a widget to a new index, clamped to the board. */
export function moveItem(items: readonly BoardItem[], id: TileId, toIndex: number): BoardItem[] {
  const from = items.findIndex((item) => item.id === id);
  if (from < 0) return [...items];
  const next = items.filter((item) => item.id !== id);
  next.splice(Math.max(0, Math.min(next.length, toIndex)), 0, items[from]);
  return next;
}

export function addItem(items: readonly BoardItem[], id: TileId): BoardItem[] {
  return items.some((item) => item.id === id) ? [...items] : [...items, {id, span: 1}];
}

export function removeItem(items: readonly BoardItem[], id: TileId): BoardItem[] {
  return items.filter((item) => item.id !== id);
}

/** Set a widget's width in squares, clamped to 1-4. */
export function resizeItem(items: readonly BoardItem[], id: TileId, span: number): BoardItem[] {
  return items.map((item) => (item.id === id ? {...item, span: clampSpan(span)} : item));
}

/**
 * How much a tile belongs at the front of the board, for Optimise: 0 changes through the day (trackers, threat,
 * news, markets), 1 summarises the verified record and the forecast, 2 is for exploring, 3 is reference.
 */
export const WIDGET_PRIORITY: Record<WidgetId, 0 | 1 | 2 | 3> = {
  threat: 0, stablecoins: 0, news: 0, headlines: 0, markets: 0, arts: 0,
  power: 1, circular: 1, buildout: 1, records: 1, latest: 1, story: 1, forecast: 1, road: 1, trend: 1, kardashev: 1,
  scenes: 2, search: 2, lounge: 2,
  release: 3, agents: 3,
};
export const tilePriority = (id: TileId): number => (isTrackerTile(id) ? 0 : WIDGET_PRIORITY[id]);

/** Optimise: live tiles first and reference last. Tiles of equal priority keep their order; widths are unchanged. */
export function optimiseBoard(items: readonly BoardItem[]): BoardItem[] {
  return items.map((item, index) => ({item, index}))
    .sort((a, b) => tilePriority(a.item.id) - tilePriority(b.item.id) || a.index - b.index)
    .map(({item}) => item);
}

export const availableWidgets = (items: readonly BoardItem[]) => WIDGETS.filter((widget) => !items.some((item) => item.id === widget.id));
