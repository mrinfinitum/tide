import {describe, expect, it} from "vitest";
import {WIDGETS, WIDGET_PRIORITY, addItem, availableWidgets, defaultBoard, moveItem, optimiseBoard, parseBoard, removeItem, resizeItem, serializeBoard} from "./widgets";

describe("observatory board", () => {
  it("has unique widgets and a default board of the default-on ones, one square each", () => {
    expect(new Set(WIDGETS.map((w) => w.id)).size).toBe(WIDGETS.length);
    expect(defaultBoard().every((i) => i.span === 1)).toBe(true);
    const ids = defaultBoard().map((i) => i.id);
    expect(ids.filter((id) => !id.startsWith("t-"))).toEqual(WIDGETS.filter((w) => w.defaultOn).map((w) => w.id));
    expect(ids.indexOf("t-all")).toBe(ids.indexOf("threat") + 1);
    expect(ids.indexOf("t-mine")).toBe(ids.indexOf("news") + 1);
    expect(availableWidgets(defaultBoard()).map((w) => w.id)).toEqual(["agents", "headlines", "lounge", "trend", "release", "markets", "arts", "power", "circular", "buildout"]);
    expect(WIDGETS.filter((w) => !w.defaultOn).every((w) => !defaultBoard().some((i) => i.id === w.id))).toBe(true);
  });

  it("puts Stablecoins on the default board after the threat index and its tracker", () => {
    const ids = defaultBoard().map((i) => i.id);
    expect(ids.indexOf("stablecoins")).toBe(ids.indexOf("t-all") + 1);
    expect(parseBoard("stablecoins:3,records:1")).toEqual([{id: "stablecoins", span: 3}, {id: "records", span: 1}]);
  });

  it("leaves saved boards from before the Stablecoins widget as they were", () => {
    const saved = "records:1,forecast:1,threat:2,t-all:1,story:1,news:1,t-mine:1";
    expect(parseBoard(saved).map((i) => i.id)).toEqual(["records", "forecast", "threat", "t-all", "story", "news", "t-mine"]);
    expect(availableWidgets(parseBoard(saved)).map((w) => w.id)).toContain("stablecoins");
  });

  it("keeps a full board within the cookie's length limit", () => {
    const everything = WIDGETS.reduce((board, w) => addItem(board, w.id), defaultBoard());
    expect(everything).toHaveLength(WIDGETS.length + 2);
    expect(serializeBoard(everything).length).toBeLessThanOrEqual(400);
    expect(parseBoard(serializeBoard(everything))).toEqual(everything);
  });

  it("round-trips through the cookie format", () => {
    const board = resizeItem(resizeItem(addItem(moveItem(defaultBoard(), "threat", 0), "lounge"), "records", 3), "lounge", 4);
    expect(parseBoard(serializeBoard(board))).toEqual(board);
    expect(serializeBoard([])).toBe("none");
    expect(parseBoard("none")).toEqual([]);
  });

  it("falls back to the default for missing or junk cookies, and drops unknown ids, duplicates and bad widths", () => {
    expect(parseBoard(undefined)).toEqual(defaultBoard());
    expect(parseBoard("<script>")).toEqual(defaultBoard());
    expect(parseBoard("x".repeat(500))).toEqual(defaultBoard());
    expect(parseBoard("lounge:4,evil:1,lounge:2,story:9,records:z,threat:2")).toEqual([
      {id: "lounge", span: 4}, {id: "story", span: 1}, {id: "records", span: 1}, {id: "threat", span: 2},
    ]);
    // Cookies from the older size codes load as single squares, which is how the board showed them.
    expect(parseBoard("records:h,threat:f").map((i) => i.span)).toEqual([1, 1]);
  });

  it("keeps tracker tiles, maps the older tracker and watch widgets to the default trackers", () => {
    expect(parseBoard("tracker:2,watch:1,t-ab12cd:3,t-ab12cd:1,t-BAD:1,t-toolongidxx:1").map((i) => [i.id, i.span])).toEqual([["t-all", 2], ["t-mine", 1], ["t-ab12cd", 3]]);
    expect(parseBoard(serializeBoard(addItem(defaultBoard(), "t-x1")))).toEqual(addItem(defaultBoard(), "t-x1"));
  });

  it("moves, adds, removes and resizes widgets", () => {
    const board = defaultBoard();
    expect(moveItem(board, "records", 2).map((i) => i.id).slice(0, 3)).toEqual(["forecast", "threat", "records"]);
    expect(moveItem(board, "records", 99).at(-1)?.id).toBe("records");
    expect(moveItem(board, "records", -5)[0].id).toBe("records");
    expect(addItem(board, "records")).toEqual(board);
    expect(addItem(board, "headlines").at(-1)).toEqual({id: "headlines", span: 1});
    expect(removeItem(board, "story").some((i) => i.id === "story")).toBe(false);
    expect(resizeItem(board, "records", 3).find((i) => i.id === "records")?.span).toBe(3);
    expect(resizeItem(board, "records", 9).find((i) => i.id === "records")?.span).toBe(4);
    expect(resizeItem(board, "records", 0).find((i) => i.id === "records")?.span).toBe(1);
    expect(resizeItem(board, "records", 2).filter((i) => i.id !== "records")).toEqual(board.filter((i) => i.id !== "records"));
  });
});

describe("optimiseBoard", () => {
  it("puts live tiles first and reference last, keeping order within a priority and every width", () => {
    const board = parseBoard("release:2,records:1,t-mine:3,agents:1,news:2,scenes:1,threat:1,t-all:1");
    expect(serializeBoard(optimiseBoard(board))).toBe("t-mine:3,news:2,threat:1,t-all:1,records:1,scenes:1,release:2,agents:1");
  });
  it("leaves an ordered board as it is and gives every widget a priority", () => {
    const ordered = parseBoard("threat:1,records:1,lounge:1,release:1");
    expect(optimiseBoard(ordered)).toEqual(ordered);
    expect(WIDGETS.every((widget) => widget.id in WIDGET_PRIORITY)).toBe(true);
  });
  it("treats the Stablecoins widget as live data", () => {
    expect(serializeBoard(optimiseBoard(parseBoard("records:1,stablecoins:2,release:1")))).toBe("stablecoins:2,records:1,release:1");
  });
});

/** Empty cells a CSS grid leaves when it places the tiles in order (grid-auto-flow: row), including the last row. */
function blankCells(items: readonly {span: number}[], cols: number): number {
  let blank = 0, left = cols;
  for (const item of items) {
    const width = Math.min(item.span, cols);
    if (width > left) { blank += left; left = cols; }
    left -= width;
    if (left === 0) left = cols;
  }
  return blank + (left === cols ? 0 : left);
}

describe("optimiseBoard fills every row", () => {
  const boards = [
    "release:2,records:1,t-mine:3,agents:1,news:2,scenes:1,threat:1,t-all:1",
    "news:3,threat:3,records:3,forecast:1",
    "news:4,threat:1,records:1",
    "threat:1",
    "threat:2,news:2,records:2,agents:2,scenes:2",
    "records:1,forecast:1,threat:1,stablecoins:1,kardashev:1,story:1,road:1,news:1,scenes:1,latest:1,agents:1,t-all:1,t-mine:1",
  ];
  it.each([2, 3, 4, 5])("leaves no blank cells on a %i-column grid", (cols) => {
    for (const raw of boards) {
      const board = parseBoard(raw);
      const optimized = optimiseBoard(board, cols);
      if (board.length === 1 && cols > 4) continue; // one tile can be at most four squares wide
      expect(blankCells(optimized, cols), `${raw} on ${cols}`).toBe(0);
      expect(optimized.map((item) => item.id).sort()).toEqual(board.map((item) => item.id).sort());
    }
  });
  it("breaks rows so the widths change as little as possible", () => {
    // threat on its own row (+1) beats threat and news together (-1) and records alone (+2).
    expect(serializeBoard(optimiseBoard(parseBoard("threat:2,news:2,records:1"), 3))).toBe("threat:3,news:2,records:1");
    // An already gap-free board keeps every width.
    expect(serializeBoard(optimiseBoard(parseBoard("threat:2,news:1,records:3"), 3))).toBe("threat:2,news:1,records:3");
  });
  it("widens the highest-priority tile and narrows the lowest-priority one", () => {
    expect(serializeBoard(optimiseBoard(parseBoard("threat:1,records:1"), 3))).toBe("threat:2,records:1");
    expect(serializeBoard(optimiseBoard(parseBoard("threat:2,news:2,records:2"), 5))).toBe("threat:2,news:2,records:1");
  });
  it("keeps widths, and only reorders, on a one-column phone grid", () => {
    expect(serializeBoard(optimiseBoard(parseBoard("records:3,threat:2"), 1))).toBe("threat:2,records:3");
  });
  it("puts three tiles on one five-column row rather than leaving one alone", () => {
    expect(serializeBoard(optimiseBoard(parseBoard("threat:4,news:1,records:1"), 5))).toBe("threat:3,news:1,records:1");
  });
});
