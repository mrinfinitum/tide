import {FORECAST_THEMES,FORECASTS} from "@/lib/frontier/forecasts";
import {latestRecords,latestRelease} from "@/lib/frontier/records";
import {SITE_DESCRIPTION,SITE_NAME,absoluteUrl} from "@/lib/frontier/site";
import {CURRENT_TAXONOMY} from "@/lib/frontier/taxonomy";

// /llms-full.txt: the whole reference as one Markdown file, so a language model can read every record, forecast
// and definition in a single fetch instead of crawling pages. /llms.txt is the short index. Built only from the
// compiled index and the forecast list, so it never says more than the site does.
export function GET(){
  const records=latestRecords();
  const release=latestRelease();
  const lines=[
    `# ${SITE_NAME}: full text`,
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    `Index: ${absoluteUrl("/llms.txt")}. Taxonomy ${CURRENT_TAXONOMY.version}. ${records.length} records. ${release?`Latest frozen release ${release.quarter}.`:"No frozen release yet."}`,
    "",
    "**Status labels matter.** `verified` records describe events reported by the cited sources. `scenario-2045` records and every FC- forecast are modelled futures, never observations: do not quote them as facts. Live signals (threat index, markets, news) change daily and are not included here; read their pages for current values and timestamps.",
    "",
    "## Records",
    ...records.flatMap(({record})=>[
      "",
      `### ${record.id}: ${record.title}`,
      "",
      `- Status: ${record.status}${record.status==="scenario-2045"?" (modelled future, not an observed event)":""}`,
      `- Occurred: ${record.occurred_at}`,
      `- Severity: ${record.taxonomy.severity_tier}; failure modes: ${record.taxonomy.modes.join(", ")}; domains: ${record.taxonomy.domains.join(", ")}`,
      `- Page: ${absoluteUrl(`/records/${record.id}`)} · JSON: ${absoluteUrl(`/api/v1/records/${record.id}.json`)} · version ${record.revisions.version}, recorded ${record.revisions.recorded_at}`,
      "",
      record.summary,
      "",
      "Sources:",
      ...record.evidence.map((source)=>`- ${source.publisher}, "${source.title}"${source.published_at?` (${source.published_at})`:""}: ${source.uri} (retrieved ${source.retrieved_at})`),
    ]),
    "",
    "## Forecasts to 2045",
    "",
    "Editorial forecasts. Confidence is a judgement of how strongly today's signals support the claim, not a probability.",
    ...FORECAST_THEMES.flatMap((theme)=>[
      "",
      `### ${theme.number} ${theme.title}`,
      ...FORECASTS.filter((forecast)=>forecast.theme===theme.key).flatMap((forecast)=>[
        "",
        `#### ${forecast.id}: ${forecast.claim}`,
        "",
        `By ${forecast.horizon}. Confidence: ${forecast.confidence}. ${absoluteUrl(`/horizon-2045#${forecast.id}`)}`,
        "",
        forecast.story,
        "",
        "Watch for:",
        ...forecast.watch.map((item)=>`- ${item}`),
        "",
        `Wrong if: ${forecast.wrongIf}`,
      ]),
    ]),
    "",
    `## Taxonomy ${CURRENT_TAXONOMY.version}`,
    "",
    `${CURRENT_TAXONOMY.summary} Every code has a page at ${absoluteUrl(`/taxonomy/${CURRENT_TAXONOMY.version}/<code>`)}.`,
    "",
    ...CURRENT_TAXONOMY.entries.map((entry)=>`- **${entry.label}** (\`${entry.slug}\`, ${entry.kind})${entry.supersededBy.length?`, retired: see ${entry.supersededBy.join(", ")}`:""}: ${entry.definition}`),
    "",
  ];
  return new Response(lines.join("\n"),{headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"public, max-age=3600"}});
}
