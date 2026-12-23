export function PageHeader({ eyebrow, title, description, status }: { eyebrow: string; title: string; description: string; status?: string }) {
  return (
    <header className="grid gap-8 bg-surface px-6 py-12 md:grid-cols-[1fr_.7fr] md:px-10 md:py-20">
      <div>
        <p className="tag">{eyebrow}</p>
        <h1 className="display mt-6 text-[clamp(3.5rem,9vw,8.5rem)] leading-[.92]">{title}</h1>
      </div>
      <div className="flex flex-col justify-end">
        <p className="max-w-xl text-lg leading-8 text-muted">{description}</p>
        {status && <p className="pill mt-6 self-start !text-[12px] text-muted">{status}</p>}
      </div>
    </header>
  );
}
