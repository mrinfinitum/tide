export function ScoreUnavailable({label,reason}:{label:string;reason?:string}){
  return <section className="card grid gap-8 px-6 py-8 md:px-10 md:py-10 xl:grid-cols-[.7fr_1fr]">
    <div>
      <p className="eyebrow kicker">{label}</p>
      <div className="mt-5 flex flex-wrap items-end gap-x-3 gap-y-2"><p className="number text-[clamp(4.5rem,8vw,7rem)] leading-[.8] text-muted">—</p><p className="eyebrow mb-1.5">/ 100</p></div>
      <p className="h-section mt-4">Score unavailable</p>
    </div>
    <div className="flex flex-col justify-end"><p className="max-w-2xl text-lg leading-8 text-muted">{reason??"The verified inputs do not currently meet the minimum coverage requirement. TIDE does not substitute placeholder values for a missing live score."}</p></div>
  </section>;
}
