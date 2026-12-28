// What the "A page in 2045" renders say about themselves: the forecast each one illustrates, its title, the caption
// under it and the description a screen reader hears. The drawings live in components/frontier/concept-renders.tsx.
// Everything inside a render is invented; names use the reserved .example domain and no real product appears.

export interface ConceptRender{
  key:string;
  /** The forecast the render illustrates, an id in lib/frontier/forecasts.ts. */
  forecast:string;
  title:string;
  caption:string;
  /** What the drawing shows, for screen readers. */
  label:string;
}

export const CONCEPT_RENDERS:readonly ConceptRender[]=[
  {key:"agent-receipt",forecast:"FC-2045-01",title:"The page you open is the receipt",
    caption:"Agents do the browsing. People open pages to see what was done on their behalf, replay it, and take back the mandate.",
    label:"Concept render of an agent receipt: an agent renewed car insurance within a spending mandate, listing the steps it took, with buttons to replay, dispute or revoke."},
  {key:"machine-face",forecast:"FC-2035-01",title:"Every site has a machine face",
    caption:"The visual page and the agent contract are separate products. Agents read signed capabilities, permissions and prices instead of scraping layouts.",
    label:"Concept render of a site with two faces: a visual page for people and a signed capability manifest for agents listing inputs, permissions and a per-quote price."},
  {key:"proof-view",forecast:"FC-2035-02",title:"Proof outlives the server",
    caption:"A photo's credentials still verify after the publisher's site has gone, because the proof travels with a content hash rather than a URL.",
    label:"Concept render of a news photo with content credentials: capture and edits verified, the publisher's site offline, and the content hash still resolving on mirrors."},
  {key:"consent-sheet",forecast:"FC-2030-02",title:"Prove one thing, share nothing else",
    caption:"Age and eligibility checks ask a wallet for a single signed claim instead of a photo of an ID document.",
    label:"Concept render of a phone wallet asking to prove the holder is over 18, sharing only that claim and not name, birth date, address or ID number."},
  {key:"data-store",forecast:"FC-2035-03",title:"Ask the question, not for the file",
    caption:"A landlord asks your data store whether your income clears the rent. It answers yes or no from your own records and never sends the payslips.",
    label:"Concept render of a personal data store answering a lettings agent's single question, income above 3,000 euros a month, with a signed yes and a list of what stays private."},
  {key:"crawler-bill",forecast:"FC-2030-03",title:"Machine traffic pays its way",
    caption:"A newspaper's monthly statement for agent traffic: research and shopping agents pay per read, licensed model training pays by contract, unpaid crawlers get a price instead of the page.",
    label:"Concept render of a publisher dashboard for one month of agent traffic: earnings by kind of agent, a payment-required response to unpaid crawlers, and the share of visits made by agents."},
  {key:"agent-statement",forecast:"FC-2035-04",title:"Your agent's spending, in cents",
    caption:"An agent pays for reads, quotes and lookups a few cents at a time within a monthly limit you set, settled in regulated digital currency such as a dollar stablecoin, and asks before anything larger.",
    label:"Concept render of a monthly statement for a personal agent: 27 dollars of a 40 dollar limit used, payments grouped by kind, one larger purchase approved by the owner, and settlement on a regulated stablecoin."},
  {key:"scope-alert",forecast:"FC-2030-04",title:"Permission does not pass down the chain",
    caption:"Your travel agent handed the job to a booking agent, which asked a third agent to read your email. Each hop carries only what it was given, so the request is refused and you see where it widened.",
    label:"Concept render of a security alert: a chain of three agents from the owner, where the third asked for email access the owner never granted, and the request was blocked."},
  {key:"proof-rot",forecast:"FC-2035-05",title:"The link still works. The proof does not.",
    caption:"A citation keeps the hash of what the source said when it was quoted. When the live page is edited later, readers are told, and the archived copy that matches is one tap away.",
    label:"Concept render of a citation warning: the cited page has changed since it was quoted, the live hash no longer matches, and archived copies on three mirrors still match the citation."},
  {key:"robot-update",forecast:"FC-2035-06",title:"Your robot gets release notes",
    caption:"Machines that move are updated over the air like phones. A home robot's update lists what changed, who signed it and how to roll it back.",
    label:"Concept render of an over-the-air update for a home robot: release notes for better grip, stair climbing and battery life, a safety change from fleet review, signed by the maker and reversible for 30 days."},
];
