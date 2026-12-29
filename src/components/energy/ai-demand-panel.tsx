import {LeadMetricPanel} from "@/components/indicators/lead-metric-panel";
import type {MetricDatum} from "@/lib/types/domain";

// AI demand on the Energy page: the money and industry pulling on the grid, laid out by LeadMetricPanel.
export function AiDemandPanel({metrics}:{metrics:readonly MetricDatum[]}){
  return <LeadMetricPanel metrics={metrics} kicker="The money pulling on the grid" empty="No AI demand series has a stored reading right now, so nothing is shown in its place."/>;
}
