export function SectionHeading({ index, eyebrow, title, aside }: { index?: string; eyebrow: string; title: string; aside?: React.ReactNode }) {
  return (
    <div className="mb-8 flex items-end justify-between gap-4">
      <div>
        <p className="eyebrow">{index && <span className="mr-3 text-line">{index}</span>}{eyebrow}</p>
        <h2 className="mt-2 text-2xl font-medium tracking-[-.04em] md:text-3xl">{title}</h2>
      </div>
      {aside}
    </div>
  );
}
