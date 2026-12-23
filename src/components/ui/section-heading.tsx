export function SectionHeading({ index, eyebrow, title, aside }: { index?: string; eyebrow: string; title: string; aside?: React.ReactNode }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4 md:mb-8">
      <div>
        <p className="tag">{index && <span className="opacity-60">{index}</span>}{eyebrow}</p>
        <h2 className="display mt-3 max-w-3xl text-[clamp(1.6rem,2.6vw,2.4rem)] leading-[1.05]">{title}</h2>
      </div>
      {aside}
    </div>
  );
}
