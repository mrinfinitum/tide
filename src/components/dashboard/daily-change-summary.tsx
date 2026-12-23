import { TimeframeTabs } from "@/components/ui/timeframe-tabs";

const positives = [["Real yields", 8], ["Dollar", 6], ["Liquidity", 5], ["Crypto flows", 5]];
const negatives = [["Housing", -4], ["Employment", -3], ["BTC valuation", -2]];

function List({ title, items }: { title: string; items: (string | number)[][] }) {
  return <div><p className="eyebrow mb-3">{title}</p>{items.map(([label, value]) => <div key={label} className={`signal-${Number(value) > 0 ? "positive" : "negative"}-row flex justify-between border-t hairline px-4 py-3.5 text-base`}><span>{label}</span><span className={`font-mono font-semibold ${Number(value) > 0 ? "positive" : "negative"}`}>{Number(value) > 0 ? "+" : ""}{value}</span></div>)}</div>;
}

export function DailyChangeSummary() {
  return (
    <section className="grid gap-10 border-y hairline py-8 lg:grid-cols-[1.4fr_1fr]">
      <div className="lg:pr-10"><p className="eyebrow">This week</p><h3 className="mt-4 text-3xl font-medium tracking-[-.05em] md:text-4xl">Conditions improved moderately.</h3><p className="mt-6 max-w-3xl text-base leading-8 text-muted">Real yields declined, the dollar weakened and financial conditions eased. Inflation continued cooling while unemployment moved slightly higher. Housing remains constrained by elevated mortgage rates. Crypto liquidity improved and Bitcoin ETF demand strengthened.</p><div className="mt-8"><TimeframeTabs labels={["Today", "This week", "This month"]} initial={1}/></div></div>
      <div className="grid gap-7 sm:grid-cols-2"><List title="Positive contributors" items={positives}/><List title="Negative contributors" items={negatives}/></div>
    </section>
  );
}
