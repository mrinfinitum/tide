import {describe, expect, it} from "vitest";
import {AGENT_GREETING, agentGreetingRows} from "./agent-greeting";

const rowText = (runs: {text: string}[]) => runs.map((run) => run.text).join("");

describe("agent greeting", () => {
  it("makes every row a rotation of the whole greeting, so each line reads in full", () => {
    const rows = agentGreetingRows();
    for (const runs of rows) {
      const text = rowText(runs);
      expect(text).toHaveLength(AGENT_GREETING.length);
      expect((text + text).includes(AGENT_GREETING)).toBe(true);
    }
  });

  it("draws the mark: bright characters only on mark rows, none on the padding rows", () => {
    const rows = agentGreetingRows();
    const bright = rows.map((runs) => runs.filter((run) => run.on).reduce((n, run) => n + run.text.length, 0));
    expect(bright[0]).toBe(0);
    expect(bright.at(-1)).toBe(0);
    expect(bright.slice(2, -2).every((n) => n > 0)).toBe(true);
  });

  it("refuses a greeting too short to hold the mark", () => {
    expect(() => agentGreetingRows("hello")).toThrow();
  });
});
