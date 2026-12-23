export function PageHeader({ eyebrow, title, description, status }: { eyebrow: string; title: string; description: string; status?: string }) {
  return (
    <header className="grid gap-8 border-b bg-surface hairline px-5 py-12 md:grid-cols-[1fr_.6fr] md:px-10 md:py-16">
      <div><p className="eyebrow">{eyebrow}</p><h1 className="mt-5 text-[clamp(3rem,7vw,7rem)] font-medium uppercase leading-[.85] tracking-[-.08em]">{title}</h1></div>
      <div className="flex flex-col justify-end"><p className="max-w-xl text-lg leading-8 text-muted">{description}</p>{status && <p className="eyebrow mt-6 text-ink">{status}</p>}</div>
    </header>
  );
}
