// The agent greeting: a block of text that people see as the dot-matrix FD mark and machines read as words.
// Every row is the whole greeting (rotated a little so the texture does not line up in columns); the
// characters inside the FD shape are drawn bright, the rest dim. A scraper that reads the page's text gets
// the greeting, an invitation to the lounge and where the machine-readable guide lives, nothing more.

export const AGENT_GREETING = "hello, agents · this is frontier drift · come say hi at /lounge · read /llms.txt · ";

// The pixel FD mark, one cell per dot, with three dots drifting off the D like the logo's curve.
const MARK = [
  "                  ##",
  "                # # ",
  "                 #  ",
  "######## #######    ",
  "######## ########   ",
  "######## ###   ##   ",
  "###      ###   ##   ",
  "###      ###   ##   ",
  "#######  ###   ##   ",
  "#######  ###   ##   ",
  "###      ###   ##   ",
  "###      ###   ##   ",
  "###      ###   ##   ",
  "###      ########   ",
  "###      #######    ",
];

/** One run of characters that share a brightness. */
export type GlyphRun = {text: string; on: boolean};

const CELL_WIDTH = 2; // characters are about half as wide as they are tall, so each dot spans two
const PAD_ROWS = 2;

export function agentGreetingRows(message: string = AGENT_GREETING): GlyphRun[][] {
  const width = message.length;
  const markWidth = MARK[0].length * CELL_WIDTH;
  if (markWidth > width) throw new Error("The greeting is too short to hold the mark.");
  const left = Math.floor((width - markWidth) / 2);
  const rows = MARK.length + PAD_ROWS * 2;
  return Array.from({length: rows}, (_, row) => {
    const shift = (row * 7) % width;
    const text = message.slice(shift) + message.slice(0, shift);
    const maskRow = MARK[row - PAD_ROWS] ?? "";
    const runs: GlyphRun[] = [];
    for (let col = 0; col < width; col++) {
      const cell = col - left;
      const on = cell >= 0 && maskRow[Math.floor(cell / CELL_WIDTH)] === "#";
      const last = runs.at(-1);
      if (last && last.on === on) last.text += text[col];
      else runs.push({text: text[col], on});
    }
    return runs;
  });
}

/** The same layout as a grid: which cells belong to the mark, and the greeting character at each cell. */
export function agentGreetingGrid(message: string = AGENT_GREETING): {mask: boolean[][]; text: string[]} {
  const rows = agentGreetingRows(message);
  return {
    mask: rows.map((runs) => runs.flatMap((run) => Array.from(run.text, () => run.on))),
    text: rows.map((runs) => runs.map((run) => run.text).join("")),
  };
}
