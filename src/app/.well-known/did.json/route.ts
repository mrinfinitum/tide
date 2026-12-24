import {SHORT,jsonResponse} from "@/lib/frontier/api";
import {IDENTIFIER_HOST,SITE_HOST,SITE_NAME,absoluteUrl} from "@/lib/frontier/site";

// did:web document (W3C CCG draft method on W3C DID Core). It publishes no verification keys:
// Frontier Drift does not sign records yet, and an empty key list is honest where a made-up key would not be.
export function GET(){
  const did=`did:web:${SITE_HOST.replace(/:/g,"%3A")}`;
  return jsonResponse({
    "@context":["https://www.w3.org/ns/did/v1"],
    id:did,
    alsoKnownAs:[absoluteUrl("/"),...(SITE_HOST===IDENTIFIER_HOST?[]:[`did:web:${IDENTIFIER_HOST}`])],
    verificationMethod:[],
    service:[
      {id:`${did}#records`,type:"LinkedDomains",serviceEndpoint:absoluteUrl("/records")},
      {id:`${did}#api`,type:"DatasetAPI",serviceEndpoint:absoluteUrl("/api/v1/releases/latest.json")},
    ],
    name:SITE_NAME,
  },SHORT);
}
