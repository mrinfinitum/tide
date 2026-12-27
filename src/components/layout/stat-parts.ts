/**
 * Splits a ready-made stat string into the parts a hero readout styles differently: a leading currency or
 * approximation mark, the number itself (with its sign), and the unit after it. "$710B" → "$" "710" "B";
 * "19.4¢/kWh" → "" "19.4" "¢/kWh"; "−1.2%" → "" "−1.2" "%". Presentation only: the text is never changed,
 * only cut, and anything that does not start with a number (a dash for missing data, a word) comes back whole.
 */
export type StatParts={lead:string;figure:string;unit:string};

const PATTERN=/^([~≈$€£¥]*)([+\-−]?\d[\d.,]*)(.*)$/u;

export function statParts(value:string):StatParts|null{
  const match=PATTERN.exec(value.trim());
  if(!match) return null;
  const [,lead,figure,unit]=match;
  return {lead,figure,unit};
}
