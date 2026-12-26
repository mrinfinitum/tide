// Hand-entered reference rows for the Stablecoins page: issuers' own transparency pages and stablecoin rules
// outside the US Federal Register. Each row was checked against the linked page on `checkedOn`; `sha256` is the
// hash of the page bytes retrieved at `retrievedAt`, or null when the page could not be retrieved (the reason is
// given). Update weekly by hand. Links only: nothing here is scraped, and no issuer is ranked or rated.

export interface Provenance{url:string;checkedOn:string;retrievedAt:string|null;sha256:string|null;note?:string}

export interface AttestationRow extends Provenance{
  coin:string;
  /** The issuer as the page itself names it. */
  issuer:string;
  /** What the page publishes, in its own terms. */
  reports:string;
  frequency:string;
  /** The newest report, as written on the page, only when our own retrieved copy shows it; otherwise null and the
   *  page links to the issuer's list. */
  latest:string|null;
}

export interface RuleRow extends Provenance{
  jurisdiction:string;
  rule:string;
  agency:string;
  stage:"Proposed"|"Final"|"In force"|"Enacted";
  /** The key date, in words, for this stage. */
  date:string;
}

const CHECKED="2026-12-26";

export const ATTESTATIONS:readonly AttestationRow[]=[
  {coin:"USDT",issuer:"Tether Operations, S.A. de C.V.",reports:"ISAE 3000R assurance report on reserves",frequency:"Quarterly",latest:"Reserves at 30 September 2026, published 30 October 2026",
    url:"https://tether.to/en/transparency/",checkedOn:CHECKED,retrievedAt:"2026-12-26T21:33:41Z",sha256:"68765d1326be5fbf93b390e4da33e144403c24a864243a835f9e5af03fd798f9"},
  {coin:"USDC",issuer:"Circle Internet Financial, LLC",reports:"Third-party assurance from a Big Four accounting firm (not named on the page)",frequency:"Monthly",latest:null,
    url:"https://www.circle.com/transparency",checkedOn:CHECKED,retrievedAt:"2026-12-26T21:33:42Z",sha256:"5162721385a46aa588703726dcebd0b4f601cbba8092b0bc3304b19fc6ae4f8c"},
  {coin:"PYUSD",issuer:"Paxos Trust Company",reports:"Attestation reports by KPMG LLP",frequency:"Monthly",latest:null,
    url:"https://www.paxos.com/transparency/pyusd",checkedOn:CHECKED,retrievedAt:"2026-12-26T21:33:42Z",sha256:"58ac6a60f4a36e2618505fd5978fdf215f3b90441990ab9eafcbb4ddbef4e3f0"},
  {coin:"USDG",issuer:"Paxos",reports:"Attestation reports by KPMG LLP",frequency:"Monthly",latest:null,
    url:"https://www.paxos.com/transparency/usdg",checkedOn:CHECKED,retrievedAt:"2026-12-26T21:33:42Z",sha256:"03e62540e496677307fefd5ca2e8f151dac9a5545e5ccdaa67eb83e456f645f6"},
  {coin:"RLUSD",issuer:"Standard Custody & Trust Company, LLC (Ripple Custody & Trust Co.)",reports:"Attestations by an independent accounting firm, within 30 days of month end",frequency:"Monthly",latest:null,
    url:"https://ripple.com/products/stablecoin/transparency/",checkedOn:CHECKED,retrievedAt:"2026-12-26T21:33:43Z",sha256:"4b80d6cf5fa83a3b8228c668af3a23706be2a53f7af57ff98c385f2b9e780040"},
  {coin:"USDe",issuer:"Ethena",reports:"Attestations from its custodians (not an accounting firm)",frequency:"Monthly",latest:"November 2026",
    url:"https://docs.ethena.fi/resources/custodian-attestations",checkedOn:CHECKED,retrievedAt:"2026-12-26T21:33:43Z",sha256:"765f7eeaadddb71872206bbc6fa0e48733e99e8bccc9e524c6904d20d965708e"},
  {coin:"USDS and DAI",issuer:"Sky Ecosystem",reports:"On-chain financial dashboard; no accountant attestation found",frequency:"Live dashboard",latest:null,
    url:"https://financial.skyeco.com/",checkedOn:CHECKED,retrievedAt:"2026-12-26T21:33:43Z",sha256:"c0545a77cfebc926456ee027f9451e3010bb04c882432090509da2773e7722b6"},
  {coin:"USD1",issuer:"World Liberty Financial",reports:"Attestation reports, stated as monthly",frequency:"Monthly",latest:null,
    url:"https://www.worldlibertyfinancial.com/usd1/attestation-reports",checkedOn:CHECKED,retrievedAt:"2026-12-26T21:33:44Z",sha256:"37719bbb39e1660f8b2ebc5b86d009ba62e555d922ed4e8ab6ce82b4fdd7a953",note:"The report list loads by script and could not be read."},
];

/** Issuers left out, and why. */
export const ATTESTATIONS_LEFT_OUT=[{coin:"FDUSD",reason:"First Digital's transparency page refused automated access, so it could not be checked."}] as const;

export const RULES_ELSEWHERE:readonly RuleRow[]=[
  {jurisdiction:"United States",rule:"GENIUS Act (Public Law 119-27)",agency:"Congress; implementing rules from Treasury, the OCC, the Fed, the FDIC and the NCUA",stage:"Enacted",
    date:"Signed 18 July 2025. Takes effect 18 months after enactment or 120 days after final implementing rules, whichever is earlier.",
    url:"https://www.congress.gov/119/plaws/publ27/PLAW-119publ27.htm",checkedOn:CHECKED,retrievedAt:"2026-12-26T21:33:49Z",sha256:"ebe440e8fec4c1159b5ef0162708f63f5999b5be8f27914836c9116af944192a"},
  {jurisdiction:"European Union",rule:"MiCA, Regulation (EU) 2023/1114, Titles III and IV (asset-referenced and e-money tokens)",agency:"European Banking Authority and national regulators",stage:"In force",date:"Applies from 30 June 2024",
    url:"https://www.eba.europa.eu/single-rule-book-qa/qna/view/publicId/2024_7185",checkedOn:CHECKED,retrievedAt:"2026-12-26T21:33:45Z",sha256:"0e41db8a55c5632aeb1441ce03c5f6406a50cb6c099d79d8aecd2f36aa848d63"},
  {jurisdiction:"United Kingdom",rule:"FCA PS26/10, Stablecoin issuance",agency:"Financial Conduct Authority",stage:"Final",date:"Published 30 June 2026; the regime's full scope applies from 25 October 2027",
    url:"https://www.fca.org.uk/publications/policy-statements/cryptoasset-regime",checkedOn:CHECKED,retrievedAt:"2026-12-26T21:33:45Z",sha256:"aafe49d36537a294428bcad576990c31cbf3a9b9bff68f5f3208b121202ad7a1"},
  {jurisdiction:"United Kingdom",rule:"Sterling-denominated systemic stablecoins: policy statement and Code of Practice",agency:"Bank of England",stage:"Final",date:"Published 15 December 2026; the Code is made once the enabling powers are in force",
    url:"https://www.bankofengland.co.uk/paper/2026/ps/final-sterling-denominated-systemic-stablecoins-policy-statement-and-code-of-practice",checkedOn:CHECKED,retrievedAt:"2026-12-26T21:33:46Z",sha256:"0a0bd81e685951a0904786ef60a3f792083147163e9e3e247662ff745c3fdc81"},
  {jurisdiction:"Hong Kong",rule:"Stablecoins Ordinance (Cap. 656)",agency:"Hong Kong Monetary Authority",stage:"In force",date:"In force since 1 August 2025",
    url:"https://www.hkma.gov.hk/eng/news-and-media/press-releases/2025/07/20250729-4/",checkedOn:CHECKED,retrievedAt:"2026-12-26T21:33:47Z",sha256:"96bef411b376d7e147309cb2dda9671f28f94b71cee08a640dd624d4de0d6ed5"},
  {jurisdiction:"Singapore",rule:"Single-currency stablecoin framework: amendments to the Payment Services Act 2019",agency:"Monetary Authority of Singapore",stage:"Proposed",date:"Consultation from 1 September to 16 October 2026",
    url:"https://www.mas.gov.sg/news/media-releases/2026/mas-consults-on-legislative-amendments-to-implement-stablecoin-regulatory-framework",checkedOn:CHECKED,retrievedAt:null,sha256:null,note:"Checked on the day; our own snapshot received a maintenance page, so no hash is stored."},
  {jurisdiction:"Japan",rule:"Payment Services Act, 2022 amendments on electronic payment instruments",agency:"Financial Services Agency",stage:"In force",date:"In force since 1 June 2023",
    url:"https://www.fsa.go.jp/common/shinsei/dendai/dentori.html",checkedOn:CHECKED,retrievedAt:"2026-12-26T21:33:48Z",sha256:"69d9da745915ee4c7be7b7a685ead4ec78c1b79d4ec30c91f563faa7e02f838b"},
];
