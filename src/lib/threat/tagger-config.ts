import {CLASSIFIER_PROMPT_VERSION} from "./classification-schema";
import {KEYWORD_TAGGER_MODEL,KEYWORD_TAGGER_VERSION} from "./keyword-tagger";

export type TaggerKind="keywords"|"claude";

export interface ActiveTagger {
  kind:TaggerKind;
  /** Stored in news_classifications.prompt_version and threat_index_snapshots.prompt_version. */
  version:number;
  label:string;
}

// Free keyword rules by default. Claude tagging costs API credits and runs only when
// THREAT_TAGGER=claude is set explicitly. Each tagger keeps its own version, so switching
// never mixes their tags in one index.
export function activeTagger(env:Record<string,string|undefined>=process.env):ActiveTagger{
  if(env.THREAT_TAGGER?.trim().toLowerCase()==="claude")return {kind:"claude",version:CLASSIFIER_PROMPT_VERSION,label:"Claude"};
  return {kind:"keywords",version:KEYWORD_TAGGER_VERSION,label:KEYWORD_TAGGER_MODEL};
}
