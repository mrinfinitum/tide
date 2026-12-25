import {Fragment} from "react";
import {agentGreetingGrid,agentGreetingRows} from "@/lib/frontier/agent-greeting";
import {AsciiMarkCanvas} from "./ascii-mark-canvas";

// The dot-matrix FD mark, made of text. People see the mark; anything reading the page's text reads a
// greeting on every line (real newlines separate the rows). Hidden from screen readers, which would
// otherwise read nineteen repeated lines. The real characters are transparent; the faint texture people
// see is painted from a copy in data-glyphs, because it is decoration rather than text to be read.
// With JavaScript and motion allowed, a canvas paints a moving ASCII field over the same grid.
export function AgentGreeting({className = ""}: {className?: string}) {
  const rows = agentGreetingRows();
  const {mask, text} = agentGreetingGrid();
  return <div className={`ascii-mark relative max-w-full overflow-hidden ${className}`}>
  <pre aria-hidden="true" data-agent-greeting="" className="agent-greeting select-text">
    {rows.map((runs, row) => <Fragment key={row}>
      {runs.map((run, i) => run.on
        ? <b key={i} className="glyph-on" style={{"--row": row} as React.CSSProperties}>{run.text}</b>
        : <span key={i} className="glyph-dim" data-glyphs={run.text}>{run.text}</span>)}
      {row < rows.length - 1 ? "\n" : null}
    </Fragment>)}
  </pre>
  <AsciiMarkCanvas mask={mask} text={text}/>
  </div>;
}
