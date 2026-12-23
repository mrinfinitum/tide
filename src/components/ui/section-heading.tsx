export function SectionHeading({ index, eyebrow, title, aside }: { index?: string; eyebrow: string; title: string; aside?: React.ReactNode }) {
  return (
    <div className="mb-8 flex items-end justify-between gap-4 md:mb-10">
      <div>
        <p className="tag">{index && <span className="opacity-60">{index}</span>}{eyebrow}</p>
        <h2 className="display mt-4 max-w-3xl text-[clamp(1.9rem,3.6vw,3.25rem)]">{title}</h2>
      </div>
      {aside}
    </div>
  );
}
