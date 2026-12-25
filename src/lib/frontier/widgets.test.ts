import {describe, expect, it} from "vitest";
import {WIDGETS, addItem, availableWidgets, cycleSize, defaultBoard, moveItem, parseBoard, removeItem, serializeBoard} from "./widgets";

describe("observatory board", () => {
  it("has unique widgets, each with at least one size, and a default board of the default-on ones", () => {
    expect(new Set(WIDGETS.map((w) => w.id)).size).toBe(WIDGETS.length);
    for (const widget of WIDGETS) expect(widget.sizes.length).toBeGreaterThan(0);
    expect(defaultBoard().map((i) => i.id)).toEqual(WIDGETS.filter((w) => w.defaultOn).map((w) => w.id));
    expect(availableWidgets(defaultBoard()).map((w) => w.id)).toEqual(["headlines", "lounge", "tracker", "trend", "release", "markets"]);
    expect(WIDGETS.filter((w) => !w.defaultOn).every((w) => !defaultBoard().some((i) => i.id === w.id))).toBe(true);
  });

  it("keeps a full board within the cookie's length limit", () => {
    const everything = WIDGETS.reduce((board, w) => addItem(board, w.id), defaultBoard());
    expect(everything).toHaveLength(WIDGETS.length);
    expect(serializeBoard(everything).length).toBeLessThanOrEqual(400);
    expect(parseBoard(serializeBoard(everything))).toEqual(everything);
  });

  it("round-trips through the cookie format", () => {
    const board = cycleSize(addItem(moveItem(defaultBoard(), "threat", 0), "lounge"), "records");
    expect(parseBoard(serializeBoard(board))).toEqual(board);
    expect(serializeBoard([])).toBe("none");
    expect(parseBoard("none")).toEqual([]);
  });

  it("falls back to the default for missing or junk cookies, and drops unknown ids, duplicates and bad sizes", () => {
    expect(parseBoard(undefined)).toEqual(defaultBoard());
    expect(parseBoard("<script>")).toEqual(defaultBoard());
    expect(parseBoard("x".repeat(500))).toEqual(defaultBoard());
    expect(parseBoard("lounge:f,evil:s,lounge:s,story:s,records:z")).toEqual([
      {id: "lounge", size: "full"}, {id: "story", size: "full"}, {id: "records", size: "third"},
    ]);
  });

  it("moves, adds, removes and resizes widgets", () => {
    const board = defaultBoard();
    expect(moveItem(board, "records", 2).map((i) => i.id).slice(0, 3)).toEqual(["forecast", "threat", "records"]);
    expect(moveItem(board, "records", 99).at(-1)?.id).toBe("records");
    expect(moveItem(board, "records", -5)[0].id).toBe("records");
    expect(addItem(board, "records")).toEqual(board);
    expect(addItem(board, "headlines").at(-1)).toEqual({id: "headlines", size: "half"});
    expect(removeItem(board, "story").some((i) => i.id === "story")).toBe(false);
    expect(cycleSize(board, "records").find((i) => i.id === "records")?.size).toBe("half");
    expect(cycleSize(cycleSize(board, "records"), "records").find((i) => i.id === "records")?.size).toBe("third");
    expect(cycleSize(board, "story")).toEqual(board);
  });
});
