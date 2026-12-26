export function SectionHeading({ index, eyebrow, title, aside }: { index?: string; eyebrow: string; title: string; aside?: React.ReactNode }) {
  return (
    <div className="section-head mb-5 flex items-end justify-between gap-4 md:mb-6">
      <div>
        <p className="eyebrow flex items-center gap-2.5">{index && <span className="index-num">{index}</span>}{index && <span aria-hidden className="h-px w-5 bg-[var(--line)]"/>}{eyebrow}</p>
        <h2 className="h-section mt-3 max-w-3xl">{title}</h2>
      </div>
      {aside}
    </div>
  );
}
