export function PageHeader({ eyebrow, title, description, status }: { eyebrow: string; title: string; description: string; status?: string }) {
  return (
    <header className="grid gap-8 bg-surface px-6 py-12 md:grid-cols-[1fr_.7fr] md:px-10 md:py-16">
      <div>
        <p className="tag">{eyebrow}</p>
        <h1 className="display mt-6 text-[clamp(3.25rem,7.5vw,6.75rem)] leading-[.92]">{title}</h1>
      </div>
      <div className="flex flex-col justify-end">
        <p className="max-w-xl text-base leading-7 text-muted md:text-lg md:leading-8">{description}</p>
        {status && <p className="pill mt-6 self-start !text-[12px] text-muted">{status}</p>}
      </div>
    </header>
  );
}
