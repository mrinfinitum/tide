// Decorative field of parallel curves, each the logo's drift curve offset downward; the last one in teal.
// Purely ornamental: it encodes no data and is hidden from assistive technology.
const LINES = 9;
const STEP = 11;

export function DriftLines({className = ""}: {className?: string}) {
  return <svg viewBox="0 0 300 200" preserveAspectRatio="none" className={className} aria-hidden="true" focusable="false">
    <g fill="none" strokeLinecap="round">
      {Array.from({length: LINES}, (_, i) => {
        const y = 12 + i * STEP;
        const last = i === LINES - 1;
        return <path key={i} d={`M-10 ${y + 100}C110 ${y + 100} 125 ${y} 310 ${y}`} stroke={last ? "var(--verified)" : "var(--line)"}
          strokeWidth={last ? 2.2 : 1.6} vectorEffect="non-scaling-stroke"/>;
      })}
    </g>
  </svg>;
}
