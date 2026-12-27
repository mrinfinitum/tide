// Energy headlines for the Energy page: stored stories about power for AI and future tech, picked out by what their
// headline names. Stories are not tagged for energy by the classifier, so this is a word match: the broad SQL
// patterns fetch candidates, and the regular expressions below decide. Pure: no database access here.

/** ILIKE patterns that fetch candidate stories (title or summary); ENERGY_HEADLINE then decides on the title. */
export const ENERGY_LIKE_PATTERNS:readonly string[]=[
  "%electricity%","%power grid%","%the grid%","%gigawatt%","%megawatt%","%GW %","%nuclear%","%reactor%","%utilit%",
  "%natural gas%","%power plant%","%power demand%","%power deal%","%power purchase%","%solar%","%geothermal%","%fusion%",
  "%uranium%","%battery storage%","%transformer shortage%","%energy%","%oil price%","%crude%","%LNG%","%data center power%",
];

const TERMS=[
  String.raw`electricity`,String.raw`power grids?`,String.raw`(?:the|national|US|U\.S\.|Texas|regional) grid`,String.raw`grid (?:operators?|connections?|capacity|strain|upgrades?|interconnection|queue)`,
  String.raw`gigawatts?`,String.raw`megawatts?`,String.raw`\d+(?:\.\d+)?\s?GW`,String.raw`kilowatt-hours?`,
  String.raw`nuclear (?:power|plants?|reactors?|energy|deals?|fuel|startups?|developers?|tech(?:nology)?|revival|restart)`,String.raw`small modular reactors?`,String.raw`SMRs?`,
  String.raw`(?:nuclear )?fusion (?:energy|power|reactors?|plants?|startups?)`,String.raw`nuclear fusion`,
  String.raw`utilit(?:y|ies)(?! tokens?)`,String.raw`natural gas`,String.raw`LNG`,String.raw`power plants?`,String.raw`power stations?`,
  String.raw`power (?:demand|prices?|bills?|supply|shortages?|capacity|deals?|purchase agreements?|consumption|use|needs|crunch)`,
  String.raw`energy (?:demand|use|consumption|costs?|prices?|bills?|crisis|grid|supply|storage|infrastructure|sector|policy|transition|deals?)`,
  String.raw`Department of Energy`,String.raw`Energy Department`,String.raw`EIA`,String.raw`FERC`,
  String.raw`solar (?:farms?|power|panels?|energy|plants?|projects?)`,String.raw`wind (?:farms?|power|turbines?|energy)`,String.raw`geothermal`,String.raw`uranium`,
  String.raw`battery storage`,String.raw`(?:power|grid|electrical) transformers?`,String.raw`transformer (?:shortages?|prices?|supply)`,
  String.raw`oil prices?`,String.raw`crude oil`,String.raw`Henry Hub`,
  // Power companies and developers named in the AI buildout.
  String.raw`Bloom Energy`,String.raw`Constellation Energy`,String.raw`Vistra`,String.raw`NextEra`,String.raw`Oklo`,String.raw`NuScale`,String.raw`TerraPower`,
  String.raw`Kairos Power`,String.raw`Helion`,String.raw`Commonwealth Fusion`,String.raw`Fervo`,String.raw`X-energy`,String.raw`SB Energy`,String.raw`New Era Energy`,
  String.raw`Talen Energy`,String.raw`Dominion Energy`,String.raw`Duke Energy`,String.raw`PJM`,String.raw`ERCOT`,
];

/** A headline about energy: any term above, as a whole word. */
export const ENERGY_HEADLINE=new RegExp(String.raw`(?:^|[^\p{L}\p{N}])(?:${TERMS.join("|")})(?![\p{L}\p{N}])`,"iu");

/** Headlines that match a term without being about power: software named Fusion, nuclear imagery, energy drinks,
 *  and orders from energy companies for unrelated products. */
export const ENERGY_NOISE=/\b(?:Autodesk Fusion|Fusion 360|nuclear (?:flash|option|weapons?|war|codes?|launch)|energy drinks?|surveillance|Rs [\d.]+ (?:lakh|crore))\b/i;

export interface EnergyHeadlineInput{id:string;title:string;publishedAt:string}

/** The same story syndicated under a different source suffix ("Title - Publisher"), compared case-insensitively. */
export const headlineKey=(title:string)=>title.replace(/\s+[-–—|]\s+[^-–—|]{2,60}$/u,"").replace(/[^\p{L}\p{N}]+/gu," ").trim().toLowerCase();

/** Stories whose headline is about energy, newest first, one per headline, at most `limit`. */
export function energyHeadlines<T extends EnergyHeadlineInput>(rows:readonly T[],limit=6):T[]{
  const seen=new Set<string>();
  return rows.filter((row)=>ENERGY_HEADLINE.test(row.title)&&!ENERGY_NOISE.test(row.title))
    .toSorted((a,b)=>b.publishedAt.localeCompare(a.publishedAt))
    .filter((row)=>{const key=headlineKey(row.title);if(seen.has(key))return false;seen.add(key);return true;})
    .slice(0,limit);
}
