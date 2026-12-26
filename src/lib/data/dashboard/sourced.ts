import type { MetricDatum } from "@/lib/types/domain";

/** Keep only metrics that a stored observation updated: they carry a source and an observation date. Seed values
 *  from lib/mock never reach a page as if they were live. */
export function sourcedOnly(metrics: readonly MetricDatum[]): MetricDatum[] {
  return metrics.filter((metric) => Boolean(metric.source && metric.observedAt));
}

/** The same, per group; a group left with no sourced metric is dropped. */
export function sourcedGroups(groups: Record<string, readonly MetricDatum[]>): Record<string, MetricDatum[]> {
  return Object.fromEntries(Object.entries(groups).map(([key, metrics]) => [key, sourcedOnly(metrics)] as const).filter(([, metrics]) => metrics.length > 0));
}
