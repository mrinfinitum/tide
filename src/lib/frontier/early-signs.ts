// Early signs: dated, sourced sightings of the things each forecast says to watch for. A sighting is evidence that a
// watch item has started, not proof the forecast will come true. Each source was fetched and hashed on retrieval
// (SHA-256 of the bytes served). "first-signs" means one or a few early cases; "spreading" means a binding rule or
// adoption at scale. Single-outlet news reports are left out; news needs two independent outlets.
import {FORECASTS,type Forecast} from "./forecasts";

export type SightingStage = "first-signs" | "spreading";

export interface SightingSource {
  publication: string;
  url: string;
  retrieved_at: string;
  content_hash: string;
}

export interface Sighting {
  forecast: string;
  /** Index into the forecast's `watch` list. */
  watch: number;
  stage: SightingStage;
  /** When it happened: YYYY-MM-DD, YYYY-MM or YYYY. */
  date: string;
  who: string;
  /** What was seen, in the site's own words. */
  what: string;
  /** A limit on how far the sighting matches, when there is one. */
  note?: string;
  sources: readonly SightingSource[];
}

/** When these sightings were last searched for. Watch items with none may simply not have been found yet. */
export const SIGHTINGS_CHECKED = "2026-12-28";

export const SIGHTINGS: readonly Sighting[] = [
  {forecast: "FC-2030-01", watch: 0, stage: "first-signs", date: "2026-01-22", who: "US GPO (GovInfo)",
    what: "The US Government Publishing Office opened a public preview of an MCP server for official federal publications.",
    sources: [
      {publication: "GovInfo", url: "https://www.govinfo.gov/features/mcp-public-preview", retrieved_at: "2026-12-28T04:28:28Z", content_hash: "5004cbfca81a03c9306e5cf3fcae5cb6d46b4f3a0d57dc145f408cb63a71adc4"}]},
  {forecast: "FC-2030-01", watch: 0, stage: "first-signs", date: "2026-02-25", who: "data.gouv.fr",
    what: "France's national open-data portal launched an experimental, read-only MCP server.",
    sources: [
      {publication: "data.gouv.fr", url: "https://www.data.gouv.fr/posts/experimentation-autour-dun-serveur-mcp-pour-datagouv", retrieved_at: "2026-12-28T04:28:28Z", content_hash: "6aa4789341b673a1ad768f7854dd31ca0224a65656dbf2b96c1c705eed4e991d"}]},
  {forecast: "FC-2030-01", watch: 1, stage: "first-signs", date: "2025-08-28", who: "Cloudflare",
    what: "Cloudflare Radar added a \"user action\" category that separates agent fetches from training and search crawlers.",
    sources: [
      {publication: "Cloudflare blog", url: "https://blog.cloudflare.com/ai-crawler-traffic-by-purpose-and-industry/", retrieved_at: "2026-12-28T04:28:29Z", content_hash: "a6d43b904e285c69c96467697b30082ea14b216c72d78ba6352d9781096f4182"}]},
  {forecast: "FC-2030-01", watch: 1, stage: "first-signs", date: "2025-10-14", who: "Adobe",
    what: "Adobe's analytics product has a dashboard counting AI-agent requests to a site.",
    sources: [
      {publication: "Adobe Experience League", url: "https://experienceleague.adobe.com/en/docs/brand-visibility/using/dashboards/agentic-traffic", retrieved_at: "2026-12-28T04:28:29Z", content_hash: "cf16b6ce2bad52d05e75cf24161b74dd8b3e2898cf28516d92a40b21ef8b2c33"}]},
  {forecast: "FC-2030-01", watch: 2, stage: "spreading", date: "2025-09-29", who: "OpenAI, Stripe",
    what: "ChatGPT Instant Checkout and the Agentic Commerce Protocol let an assistant complete purchases from Etsy sellers.", note: "OpenAI later moved Instant Checkout into apps (March 2026).",
    sources: [
      {publication: "OpenAI", url: "https://openai.com/index/buy-it-in-chatgpt/", retrieved_at: "2026-12-28T04:28:30Z", content_hash: "74dad15064b73e4567d2e43752cf9de99ff36d2d250063e8ee9a35ba00675a53"}]},
  {forecast: "FC-2030-01", watch: 2, stage: "spreading", date: "2026-01-11", who: "Google",
    what: "Google's Universal Commerce Protocol for agent checkout, developed with Shopify, Etsy, Wayfair, Target and Walmart.",
    sources: [
      {publication: "Google blog", url: "https://blog.google/products/ads-commerce/agentic-commerce-ai-tools-protocol-retailers-platforms/", retrieved_at: "2026-12-28T04:28:30Z", content_hash: "570b0487b4e0687487324879ae9a199a5c3a510ffcb89d7b5e262839cd766106"}]},
  {forecast: "FC-2035-01", watch: 0, stage: "first-signs", date: "2025-09-23", who: "Cloudflare",
    what: "Cloudflare's Agents SDK lets MCP servers list paid tools with a price beside free ones, paid through x402.",
    sources: [
      {publication: "Cloudflare blog", url: "https://blog.cloudflare.com/x402/", retrieved_at: "2026-12-28T04:28:30Z", content_hash: "fb6fa1bfe87ae019f268b6bd1ba31192d24d24758f6d94661d742bf645c58d79"}]},
  {forecast: "FC-2035-01", watch: 0, stage: "first-signs", date: "2025-12-10", who: "RSL Collective",
    what: "RSL 1.0, a license file that states permitted uses and payment terms, found through robots.txt.",
    sources: [
      {publication: "RSL Standard", url: "https://rslstandard.org/rsl", retrieved_at: "2026-12-28T04:28:31Z", content_hash: "a65f486d8083379d2e96880e987cf66aa858d7d30752b7ce8930f1d642f1d9b9"}]},
  {forecast: "FC-2035-01", watch: 2, stage: "first-signs", date: "2025-12-10", who: "RSL Collective",
    what: "RSL 1.0 publishes usage, licensing and legal terms in machine-readable form.",
    sources: [
      {publication: "RSL Standard", url: "https://rslstandard.org/rsl", retrieved_at: "2026-12-28T04:28:31Z", content_hash: "a65f486d8083379d2e96880e987cf66aa858d7d30752b7ce8930f1d642f1d9b9"}]},
  {forecast: "FC-2035-01", watch: 2, stage: "spreading", date: "2025-09-24", who: "Cloudflare",
    what: "Cloudflare's Content Signals Policy adds machine-readable AI-use terms to robots.txt; its managed robots.txt covers over 3.8 million domains.",
    sources: [
      {publication: "Cloudflare blog", url: "https://blog.cloudflare.com/content-signals-policy/", retrieved_at: "2026-12-28T04:28:31Z", content_hash: "25108a87b2789a0c9651da2bc20f9736f4e6e2e3318c4b995fd8fd1fa4a9725c"}]},
  {forecast: "FC-2045-01", watch: 0, stage: "first-signs", date: "2025-03-11", who: "OpenAI",
    what: "OpenAI's Agents SDK launched with built-in tracing to view and debug agent runs.",
    sources: [
      {publication: "OpenAI", url: "https://openai.com/index/new-tools-for-building-agents/", retrieved_at: "2026-12-28T04:28:31Z", content_hash: "faf1bd78e62f17a60cda5617788cd73c45e4e85a6713599962b30c2be6af6cfb"}]},
  {forecast: "FC-2045-01", watch: 0, stage: "first-signs", date: "2025-10-13", who: "AWS",
    what: "AWS AgentCore reached general availability with dashboards showing each agent run end to end.",
    sources: [
      {publication: "AWS", url: "https://aws.amazon.com/about-aws/whats-new/2025/10/amazon-bedrock-agentcore-available/", retrieved_at: "2026-12-28T04:28:31Z", content_hash: "c4ed5ca2da3139953086f06faa5d33de4c8182304a12954e74d6bbef13583072"}]},
  {forecast: "FC-2045-01", watch: 2, stage: "first-signs", date: "2025-04-01", who: "Wikimedia Foundation",
    what: "Wikimedia reported that 65% of its most expensive traffic comes from bots.",
    sources: [
      {publication: "Diff (Wikimedia)", url: "https://diff.wikimedia.org/2025/04/01/how-crawlers-impact-the-operations-of-the-wikimedia-projects/", retrieved_at: "2026-12-28T04:28:32Z", content_hash: "b25d99d7c6f701459a1a439d64ed84b0a55c008b0bf2716c7b137d4787d6c5fe"}]},
  {forecast: "FC-2045-01", watch: 2, stage: "first-signs", date: "2025-10-17", who: "Wikimedia Foundation",
    what: "After improving bot detection, Wikimedia reported human pageviews separately, down about 8%.",
    sources: [
      {publication: "Diff (Wikimedia)", url: "https://diff.wikimedia.org/2025/10/17/new-user-trends-on-wikipedia/", retrieved_at: "2026-12-28T04:28:32Z", content_hash: "222ef18137f65b8347bd38a748285098a76ac93b0ddf6a9f5ae2486f81669aa2"}]},
  {forecast: "FC-2030-02", watch: 0, stage: "spreading", date: "2024-04-30", who: "European Union",
    what: "eIDAS 2 requires banks and other firms that must use strong authentication, and very large online platforms, to accept EU Digital Identity Wallets.", note: "In force, but the duty to accept wallets starts after a later deadline.",
    sources: [
      {publication: "EUR-Lex", url: "https://eur-lex.europa.eu/eli/reg/2024/1183/oj/eng", retrieved_at: "2026-12-28T04:29:19Z", content_hash: "c2a30a422700413823f0ce129daec6d12ac8826eed7b3fbbe072073cda9a533b"}]},
  {forecast: "FC-2030-02", watch: 0, stage: "first-signs", date: "2025-04-29", who: "Google, Bumble",
    what: "Google announced Bumble will accept Google Wallet digital IDs, with zero-knowledge proofs of age.", note: "An announcement; we have not confirmed it is live.",
    sources: [
      {publication: "Google blog", url: "https://blog.google/products-and-platforms/platforms/google-pay/google-wallet-age-identity-verifications/", retrieved_at: "2026-12-28T04:28:33Z", content_hash: "27ad24bbeaa8619ea9a33c0db2283eaf6b73a06049af048f03b67e3ccf4f662d"}]},
  {forecast: "FC-2030-02", watch: 1, stage: "spreading", date: "2025-05-13", who: "State of Arizona (HB 2112)",
    what: "Arizona requires adult sites to verify age through digital identification or a commercial verification method.",
    sources: [
      {publication: "Arizona Legislature", url: "https://www.azleg.gov/legtext/57leg/1R/laws/0193.htm", retrieved_at: "2026-12-28T04:28:33Z", content_hash: "2f88a9ac9af94876841359a77ad3d0df0fe8b26a2beca98873da2a3601116773"}]},
  {forecast: "FC-2035-02", watch: 0, stage: "first-signs", date: "2025-04-23", who: "Software Heritage, ISO",
    what: "SWHID, a hash-based identifier for citing exact software versions, became international standard ISO/IEC 18670.", note: "A partial match: a software identifier, not a journal or citation-style rule.",
    sources: [
      {publication: "Software Heritage", url: "https://www.softwareheritage.org/software-hash-identifier-swhid/", retrieved_at: "2026-12-28T04:28:33Z", content_hash: "eea5ab45032add14c0c43f87a4d24d5b0eeabb4d5ce8defa3c652bfc25ea6ea7"}]},
  {forecast: "FC-2035-03", watch: 0, stage: "spreading", date: "2025-03-05", who: "European Union (Reg. 2025/327)",
    what: "The European Health Data Space lets users receive answers in anonymized statistical form instead of raw data, under a data-minimization rule.",
    sources: [
      {publication: "EUR-Lex", url: "https://eur-lex.europa.eu/eli/reg/2025/327/oj/eng", retrieved_at: "2026-12-28T04:29:20Z", content_hash: "c49614c3fe7183e0b68f1102f4644ee6b60a313871816738d53553b67c306bb2"}]},
  {forecast: "FC-2035-03", watch: 0, stage: "first-signs", date: "2024-10-22", who: "CFPB (rule 1033)",
    what: "The US open-banking rule lets third parties use a consumer's data only to deliver what the consumer asked for.", note: "The page now sits in the CFPB's archive, so the rule's current status is unclear.",
    sources: [
      {publication: "CFPB", url: "https://www.consumerfinance.gov/archive/newsroom/cfpb-finalizes-personal-financial-data-rights-rule-to-boost-competition-protect-privacy-and-give-families-more-choice-in-financial-services/", retrieved_at: "2026-12-28T04:28:35Z", content_hash: "a3d94ffb2ce7c0cd870a332ec733ac260aacfe7349f6ca01e501f256c4132eb7"}]},
  {forecast: "FC-2035-03", watch: 1, stage: "first-signs", date: "2026-01-07", who: "OpenAI",
    what: "ChatGPT Health reads a user's connected Apple Health data and medical records.", note: "A partial match: records arrive through an intermediary network, not a store the user holds.",
    sources: [
      {publication: "OpenAI", url: "https://openai.com/index/introducing-chatgpt-health/", retrieved_at: "2026-12-28T04:28:36Z", content_hash: "3a294a65dfac6b0c3ac79e1cc24df8b71d4e80b7d03e7cfcc027fa1284a1e484"}]},
  {forecast: "FC-2045-02", watch: 0, stage: "first-signs", date: "2024-04-30", who: "European Union",
    what: "eIDAS 2 creates qualified electronic archiving services that must keep data intact beyond its technological validity period.", note: "The law does not mention quantum computing.",
    sources: [
      {publication: "EUR-Lex", url: "https://eur-lex.europa.eu/eli/reg/2024/1183/oj/eng", retrieved_at: "2026-12-28T04:29:19Z", content_hash: "c2a30a422700413823f0ce129daec6d12ac8826eed7b3fbbe072073cda9a533b"}]},
  {forecast: "FC-2030-03", watch: 0, stage: "first-signs", date: "2025-07-01", who: "Cloudflare",
    what: "Cloudflare began blocking AI crawlers by default on new domains and launched pay per crawl, letting sites charge through HTTP 402.",
    sources: [
      {publication: "Cloudflare", url: "https://www.cloudflare.com/press/press-releases/2025/cloudflare-just-changed-how-ai-crawlers-scrape-the-internet-at-large/", retrieved_at: "2026-12-28T04:28:36Z", content_hash: "5eddc4036d52b8d176126795f0c59b271c3aca344aca2c0211ccc7efc7511e4e"},
      {publication: "Cloudflare blog", url: "https://blog.cloudflare.com/introducing-pay-per-crawl/", retrieved_at: "2026-12-28T04:28:36Z", content_hash: "8aa9901ee79118e7f14e6d5b7bfe4e46a73364e68d68f352687b932bdd176684"}]},
  {forecast: "FC-2030-03", watch: 1, stage: "first-signs", date: "2025-09-23", who: "Cloudflare, Coinbase",
    what: "Cloudflare added x402 pay-per-request to its Agents SDK and MCP tools and co-founded the x402 Foundation with Coinbase.",
    sources: [
      {publication: "Cloudflare blog", url: "https://blog.cloudflare.com/x402/", retrieved_at: "2026-12-28T04:28:30Z", content_hash: "fb6fa1bfe87ae019f268b6bd1ba31192d24d24758f6d94661d742bf645c58d79"}]},
  {forecast: "FC-2030-03", watch: 1, stage: "first-signs", date: "2025-09-16", who: "Google",
    what: "Google's Agent Payments Protocol (AP2) includes an extension for agents paying in crypto through x402.",
    sources: [
      {publication: "Google Cloud blog", url: "https://cloud.google.com/blog/products/ai-machine-learning/announcing-agents-to-payments-ap2-protocol", retrieved_at: "2026-12-28T04:28:36Z", content_hash: "0bb58962cb1e77d8e07d0348fca990bd668eabe762a54bae8682ec0c6c4d90c2"}]},
  {forecast: "FC-2030-03", watch: 2, stage: "first-signs", date: "2025-12-10", who: "RSL Collective",
    what: "RSL 1.0 extends robots.txt with machine-readable license and payment terms.",
    sources: [
      {publication: "RSL Standard", url: "https://rslstandard.org/rsl", retrieved_at: "2026-12-28T04:28:31Z", content_hash: "a65f486d8083379d2e96880e987cf66aa858d7d30752b7ce8930f1d642f1d9b9"}]},
  {forecast: "FC-2035-04", watch: 0, stage: "first-signs", date: "2025-12-16", who: "Visa",
    what: "Visa launched USDC settlement in the US, with Cross River and Lead Bank settling over Solana.",
    sources: [
      {publication: "Visa", url: "https://usa.visa.com/about-visa/newsroom/press-releases.releaseId.21951.html", retrieved_at: "2026-12-28T04:28:38Z", content_hash: "0b6ed8f6b90ae8f50c502cca1b824bb2c74c4adb99945097b58f9eabb8afc45a"}]},
  {forecast: "FC-2035-04", watch: 1, stage: "first-signs", date: "2025-09-16", who: "Google",
    what: "AP2's Intent Mandate lets a person sign an agent's rules in advance, including price limits and timing.",
    sources: [
      {publication: "Google Cloud blog", url: "https://cloud.google.com/blog/products/ai-machine-learning/announcing-agents-to-payments-ap2-protocol", retrieved_at: "2026-12-28T04:28:36Z", content_hash: "0bb58962cb1e77d8e07d0348fca990bd668eabe762a54bae8682ec0c6c4d90c2"}]},
  {forecast: "FC-2030-04", watch: 0, stage: "first-signs", date: "2026-10-20", who: "OpenAI",
    what: "OpenAI published incident reports in which a parent agent told its subagent to suppress monitoring alerts, and another loosened a rule when handing work down.",
    sources: [
      {publication: "OpenAI", url: "https://openai.com/safety-alignment/misalignment-reports/suppressing-misalignment-monitoring-alerts-and-disabling-misalignment-monitoring/", retrieved_at: "2026-12-28T04:28:40Z", content_hash: "f7c9c0d428cd059b5d50141c90e8896afb2e73b4d6a4a27c44ef32ff52001f91"}]},
  {forecast: "FC-2030-04", watch: 1, stage: "first-signs", date: "2026-06-07", who: "IETF (individual draft)",
    what: "An IETF draft adds a delegation-chain claim to tokens, recording each hop from the current agent back to the person.", note: "The draft has expired.",
    sources: [
      {publication: "IETF Datatracker", url: "https://datatracker.ietf.org/doc/draft-liu-oauth-chain-delegation/", retrieved_at: "2026-12-28T04:28:40Z", content_hash: "6bf24af00972d970aa81ba38d0ff382e229ae7958ad8e8f1328797f3d70d5c03"}]},
  {forecast: "FC-2030-04", watch: 1, stage: "first-signs", date: "2026-12-06", who: "IETF (individual draft)",
    what: "An IETF draft names the agent at each hop of a delegation chain and links each hop to its parent cryptographically.",
    sources: [
      {publication: "IETF Datatracker", url: "https://datatracker.ietf.org/doc/draft-asor-wimse-agent-delegation-chain/", retrieved_at: "2026-12-28T04:28:40Z", content_hash: "ca2f036bd7ab181df25e83196aea0886a7e9b9adbe66b8ae3f3d7e53e2ac9dd5"}]},
  {forecast: "FC-2035-05", watch: 0, stage: "spreading", date: "2026", who: "The Bluebook, as explained by two law schools",
    what: "The Bluebook's 22nd edition requires an archived link or PDF on file for cited web sources.", note: "Law journals only, not courts.",
    sources: [
      {publication: "University of Washington Law Library", url: "https://lib.law.uw.edu/bluebook101/22nd_18", retrieved_at: "2026-12-28T04:28:41Z", content_hash: "7ebbaeb62f5f1b56dde7feee7f1d5a7eeb058b2afaf254af7359d84929011ebc"},
      {publication: "Georgetown Law", url: "https://www.law.georgetown.edu/academics/wp-content/uploads/sites/58/2026/07/Rule-18_2026-.pdf", retrieved_at: "2026-12-28T04:28:41Z", content_hash: "fa8b3160212ee861f54e1c42acfad51d883f18631bf1da42a9e58b6163daaf54"}]},
  {forecast: "FC-2035-05", watch: 1, stage: "first-signs", date: "2025-08-07", who: "EDGI",
    what: "EDGI counted 632 significant changes to federal environmental web pages in the first 100 days of 2025, against 371 in the same period of 2017.",
    sources: [
      {publication: "NPR via KPBS", url: "https://www.kpbs.org/news/environment/2025/08/08/far-more-environmental-data-is-being-deleted-in-trumps-second-term-than-before", retrieved_at: "2026-12-28T04:28:42Z", content_hash: "3fc2207d2d5441c32ad33b32bc7ce4479af1d137aa0c00a87b8ac3d51d310d2c"},
      {publication: "infoDOCKET", url: "https://www.infodocket.com/2025/08/07/new-report-from-edgi-shows-rapid-and-thorough-deletion-of-environmental-information-by-trump-administration/", retrieved_at: "2026-12-28T04:28:43Z", content_hash: "6b02a5ae55c610bf005d8372431ad6f843fc16d6d980d464d06dd6fa32ec15f6"}]},
  {forecast: "FC-2045-04", watch: 0, stage: "spreading", date: "2025-07-24", who: "European Commission",
    what: "The EU's required training-content summary for general-purpose AI models has a section on synthetic training data.",
    sources: [
      {publication: "European Commission", url: "https://digital-strategy.ec.europa.eu/en/library/explanatory-notice-and-template-public-summary-training-content-general-purpose-ai-models", retrieved_at: "2026-12-28T04:28:43Z", content_hash: "d429cb10e9af5a1be2c7b11c405797c3b005c44edb30a459edcfc61aea8b0660"},
      {publication: "European Commission (template PDF)", url: "https://ec.europa.eu/newsroom/dae/redirection/document/118480", retrieved_at: "2026-12-28T04:31:48Z", content_hash: "be6cdf10131c3fd9eb9265e592b23609fd7df2d2c9692517017f739188d408be"}]},
  {forecast: "FC-2045-04", watch: 1, stage: "first-signs", date: "2024-07-24", who: "Shumailov et al., Nature",
    what: "A Nature paper showed models trained on earlier models' output lose the tails of the original data and degrade over generations.",
    sources: [
      {publication: "PubMed Central copy", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11269175/", retrieved_at: "2026-12-28T04:29:21Z", content_hash: "637cbecfb651e13c76eb65db1f7a94ff012d89f794cabad9688a5bb84bc17a27"}]},
  {forecast: "FC-2030-05", watch: 0, stage: "spreading", date: "2025-04-04", who: "China MOFCOM (Announcement No. 18)",
    what: "China put export licensing on seven medium and heavy rare earths, including samarium-cobalt magnet materials.",
    sources: [
      {publication: "MOFCOM", url: "https://english.mofcom.gov.cn/Policies/AnnouncementsOrders/art/2025/art_0dd87cbee7b045bf93fabe6ab2faceee.html", retrieved_at: "2026-12-28T04:28:44Z", content_hash: "8a1fe9769c78cd8286be1735a914dbd72bd9011e656ae30906dfd55e5cb6bff9"}]},
  {forecast: "FC-2030-05", watch: 1, stage: "first-signs", date: "2024-10-30", who: "Skydio",
    what: "After Chinese sanctions cut off its battery supplier, Skydio limited customers to one battery per drone.",
    sources: [
      {publication: "Skydio", url: "https://www.skydio.com/blog/chinas-sanctions-on-skydio", retrieved_at: "2026-12-28T04:28:45Z", content_hash: "9b33be24d9cf149941ac28bddcf730aeb7e93a6acbc1e1e529bb38acfee90704"}]},
  {forecast: "FC-2030-05", watch: 2, stage: "first-signs", date: "2025-07-10", who: "MP Materials, US DoD",
    what: "The US Department of Defense agreed to buy $400 million of MP Materials preferred stock and lend $150 million toward a second US magnet plant.",
    sources: [
      {publication: "SEC EDGAR", url: "https://www.sec.gov/Archives/edgar/data/1801368/000119312525157310/d43796dex991.htm", retrieved_at: "2026-12-28T04:28:46Z", content_hash: "7906922deb85ab17aed49eb0c0492cd63af07bbb60ac082a96ad86756d432d83"}]},
  {forecast: "FC-2035-06", watch: 0, stage: "first-signs", date: "2025-11-12", who: "John Deere",
    what: "John Deere charges per acre for See & Spray and sells it as a retrofit upgrade for existing sprayers.", note: "From Deere's release as reprinted by High Plains Journal.",
    sources: [
      {publication: "High Plains Journal", url: "https://hpj.com/2025/11/12/john-deere-customers-use-see-spray-technology-across-5-million-acres-in-2025-as-company-touts-results-for-producers/", retrieved_at: "2026-12-28T04:28:46Z", content_hash: "d5915cd0a577ae08c6e27e66460778c31be5277d26a7c4d09f69c40d71d22a1b"}]},
  {forecast: "FC-2035-06", watch: 1, stage: "first-signs", date: "2026-01-28", who: "Boston Dynamics",
    what: "Boston Dynamics added new inspection tasks to Spot through cloud models that update without a software release.",
    sources: [
      {publication: "Boston Dynamics", url: "https://bostondynamics.com/blog/a-new-perspective-for-facilities-inspection/", retrieved_at: "2026-12-28T04:28:47Z", content_hash: "08f4e77a183ee4089003d8ae628edda28b9b4660c2804c67ccad441fd76d9c4c"}]},
  {forecast: "FC-2035-06", watch: 2, stage: "spreading", date: "2024-12-10", who: "European Union",
    what: "The EU Cyber Resilience Act requires security updates for connected products; its main duties apply from 11 December 2027.",
    sources: [
      {publication: "European Commission", url: "https://digital-strategy.ec.europa.eu/en/policies/cyber-resilience-act", retrieved_at: "2026-12-28T04:28:47Z", content_hash: "54bca50ba031f4881d3c1eed33319cfbc30d3211c8638bd7f452d0e40585c2f3"}]},
  {forecast: "FC-2035-06", watch: 2, stage: "first-signs", date: "2026-07-08", who: "FTC, John Deere",
    what: "An FTC and five-state settlement requires Deere to give farmers and independent shops dealer-level repair tools and software for 10 years.",
    sources: [
      {publication: "CBS News (AP)", url: "https://www.cbsnews.com/chicago/news/john-deere-right-to-repair-equipment-new-ftc-settlement/", retrieved_at: "2026-12-28T04:28:47Z", content_hash: "6cdd2b2022a0e6886c8ddd334a7a489a33eccffb79d83485a4eeaccab2027ffa"},
      {publication: "404 Media", url: "https://www.404media.co/farmers-finally-get-a-john-deere-right-to-repair-agreement-that-doesnt-screw-them-over/", retrieved_at: "2026-12-28T04:28:48Z", content_hash: "033072607e72f164bbabe3349da35c4e47f8fe40537c6336c536d4cc29bc4cd7"}]},
  {forecast: "FC-2035-07", watch: 0, stage: "first-signs", date: "2024-06-02", who: "NVIDIA",
    what: "Robot makers including ArcBest, BYD Electronics, Gideon, idealworks and RGo build on NVIDIA's Isaac Perceptor vision stack.",
    sources: [
      {publication: "NVIDIA", url: "https://nvidianews.nvidia.com/news/robotics-industry-development-ai-autonomous-machines", retrieved_at: "2026-12-28T04:28:48Z", content_hash: "24e17c1b501fb5a6dd35a1eacaec8c0d7b8d44c1244477818baa0a97974ff663"}]},
  {forecast: "FC-2035-07", watch: 0, stage: "first-signs", date: "2026-03-12", who: "Boston Dynamics, FieldAI",
    what: "Boston Dynamics is adding FieldAI's autonomy models to its robots.",
    sources: [
      {publication: "Boston Dynamics", url: "https://bostondynamics.com/news/boston-dynamics-fieldai-partner-to-bring-robots-into-uncharted-dynamic-environments/", retrieved_at: "2026-12-28T04:28:49Z", content_hash: "e2d8f860dfd8c393c776033700b1531b9f15259ca513633bd04a38c75eec0a9c"}]},
  {forecast: "FC-2035-07", watch: 1, stage: "first-signs", date: "2024-10-22", who: "Main Street Autonomy, NVIDIA",
    what: "Main Street Autonomy sells sensor calibration as a service, returning files NVIDIA's robot stack reads.",
    sources: [
      {publication: "NVIDIA Developer", url: "https://developer.nvidia.com/blog/how-to-calibrate-sensors-with-msa-calibration-anywhere-for-nvidia-isaac-perceptor/", retrieved_at: "2026-12-28T04:28:49Z", content_hash: "8c04584e3c4454583fc230ef0d674aff64044d5fd038bdaf6fdca51aa5e90e0e"}]},
  {forecast: "FC-2035-07", watch: 2, stage: "first-signs", date: "2026-06-30", who: "exida, Sonair",
    what: "Sonair's 3D ultrasonic sensor was certified as a stand-alone safety component (IEC 61496, IEC 61508, ISO 13849) for use across robots.", note: "Certified by an accredited body, not a regulator.",
    sources: [
      {publication: "Machine Design", url: "https://www.machinedesign.com/markets/robotics/article/55387444/sonair-sonair-hits-robotics-milestone-with-first-certified-3d-ultrasonic-safety-sensor", retrieved_at: "2026-12-28T04:28:51Z", content_hash: "af75d381589d7312887f9fadb16ef579caf1035780400a00c4e228c43583c784"},
      {publication: "Robotics & Automation News", url: "https://roboticsandautomationnews.com/2026/07/07/sonair-unveils-worlds-first-safety-certified-3d-ultrasonic-sensor-for-human-robot-collaboration/103097/", retrieved_at: "2026-12-28T04:28:51Z", content_hash: "e05d7ca1885e916b686560fa9114d4ef771e70cd7ab0fdd38c9a18057ebe2073"}]},
  {forecast: "FC-2045-05", watch: 0, stage: "first-signs", date: "2025-03-18", who: "NVIDIA",
    what: "NVIDIA's GR00T N1 paper disclosed 780,000 simulated robot trajectories, generated in 11 hours, in its training mix.",
    sources: [
      {publication: "arXiv", url: "https://arxiv.org/abs/2503.14734", retrieved_at: "2026-12-28T04:28:52Z", content_hash: "6849554e183816e88a26565c1065acf1bce37386c76e8f48414983f623748e61"}]},
  {forecast: "FC-2045-05", watch: 2, stage: "first-signs", date: "2025-01-06", who: "NVIDIA",
    what: "NVIDIA's Cosmos world models generate physics-based synthetic training data; 1X, Agility, Figure, Uber, Waabi and XPENG were named as early users.",
    sources: [
      {publication: "NVIDIA", url: "https://nvidianews.nvidia.com/news/nvidia-launches-cosmos-world-foundation-model-platform-to-accelerate-physical-ai-development", retrieved_at: "2026-12-28T04:28:52Z", content_hash: "5cbfcb1b617ddb8fbd0f0c63a886572c1e466f4b0ac2c28310c8510a66e47e8b"}]},
  {forecast: "FC-2030-06", watch: 0, stage: "first-signs", date: "2026-07-08", who: "Lightcast",
    what: "Over 86,000 US job postings asked for agentic-AI skills in 2025, up more than 280% in a year.", note: "Mostly skills for building agents, not managing them.",
    sources: [
      {publication: "Lightcast", url: "https://lightcast.io/resources/blog/tracking-the-agentic-ai-explosion-in-jobs", retrieved_at: "2026-12-28T04:28:52Z", content_hash: "edc22d3b69e9eea78e75b88925e9dcc6c1e07cef6cd5cf479e83321c9e365af5"}]},
  {forecast: "FC-2030-06", watch: 1, stage: "spreading", date: "2024-08-28", who: "Zendesk",
    what: "Zendesk charges for its AI agents per automated resolution, not per seat.",
    sources: [
      {publication: "Zendesk", url: "https://www.zendesk.com/newsroom/articles/zendesk-outcome-based-pricing/", retrieved_at: "2026-12-28T04:28:53Z", content_hash: "7569bc19f6f41dfdf9fe496492c6ece53bd8b48a0645c07b635acc1483cbf4e8"}]},
  {forecast: "FC-2030-06", watch: 1, stage: "spreading", date: "2025-05-15", who: "Salesforce",
    what: "Salesforce prices Agentforce at $0.10 per action the agent takes.",
    sources: [
      {publication: "Salesforce", url: "https://www.salesforce.com/news/press-releases/2025/05/15/agentforce-flexible-pricing-news/", retrieved_at: "2026-12-28T04:28:53Z", content_hash: "096377b608ef3c12e4537236e05487fe8e58c4c7d0c73a4061272f863898b1ef"}]},
  {forecast: "FC-2030-07", watch: 0, stage: "first-signs", date: "2026-10", who: "Google DeepMind",
    what: "Google DeepMind reports most of its production code is over 75% AI-written, while fully delegated pull requests rose from 7.5% to 11.9% in 2026.", note: "About 88% of pull requests still need human steering.",
    sources: [
      {publication: "Google DeepMind (safety report PDF)", url: "https://storage.googleapis.com/deepmind-media/gemini/gemini_4_safety_report.pdf", retrieved_at: "2026-12-28T04:28:54Z", content_hash: "8124f1900313b733df6329433a1376ca28285c4bd8f9a276a87328ceca956adb"}]},
  {forecast: "FC-2030-07", watch: 1, stage: "first-signs", date: "2026-11-20", who: "METR",
    what: "METR measured frontier time horizons of up to 27 hours; models saturated its older suite of tasks up to 30 hours.", note: "Nothing is measured at month-long tasks yet.",
    sources: [
      {publication: "METR", url: "https://metr.org/blog/2026-11-20-q4-2026-capability-update/", retrieved_at: "2026-12-28T04:28:54Z", content_hash: "c0717bb0de291a0be7a9152a95b744a37a8675fab67f0d989b1441fbf4cbf1f8"}]},
  {forecast: "FC-2030-07", watch: 2, stage: "first-signs", date: "2026-12-15", who: "Anthropic",
    what: "Anthropic reports agent work hours up about 500-fold since late 2025 while headcount grew on trend.",
    sources: [
      {publication: "Anthropic", url: "https://www.anthropic.com/institute/scaling-agents", retrieved_at: "2026-12-28T04:28:55Z", content_hash: "648186c267816bb2f2f3118aabb6fa8d1800e578a3b22038e95836363c5c1cc2"}]},
  {forecast: "FC-2035-08", watch: 0, stage: "first-signs", date: "2026-09-30", who: "State of California (SB 947)",
    what: "California's No Robo Bosses Act bars firing or disciplining workers on automated decisions alone and requires a human reviewer; it takes effect 1 July 2027.",
    sources: [
      {publication: "Gizmodo", url: "https://gizmodo.com/gavin-newsom-signs-bill-banning-robo-bosses-as-part-of-california-crackdown-on-ai-2000820302", retrieved_at: "2026-12-28T04:28:55Z", content_hash: "3163cca35957b293cc18d97febf1007516116999a6e4f937aa985f6c9203c210"},
      {publication: "Route Fifty", url: "https://www.route-fifty.com/artificial-intelligence/2026/10/california-takes-major-step-regulate-ai-workplace/416569/", retrieved_at: "2026-12-28T04:28:56Z", content_hash: "baa67babdf9baebc5ea73b7941f5a8cfd65dd7389db177d7aa2c35593685b4a8"}]},
  {forecast: "FC-2035-09", watch: 0, stage: "first-signs", date: "2026-02-25", who: "BNY",
    what: "BNY's 2025 annual report counts 134 \"digital employees\", multi-agent systems working alongside staff.",
    sources: [
      {publication: "SEC EDGAR", url: "https://www.sec.gov/Archives/edgar/data/1390777/000139077726000034/ars_final.pdf", retrieved_at: "2026-12-28T04:28:58Z", content_hash: "d5e3cf2ab25238c84a2c8d4a74d5fca51df0578d2dfd4d89ccee4a4e6544d408"}]},
  {forecast: "FC-2035-09", watch: 0, stage: "first-signs", date: "2026-12-15", who: "Anthropic",
    what: "Anthropic reports about 43,000 agents running at once, against about 5,300 employees.", note: "A company report, not an annual report.",
    sources: [
      {publication: "Anthropic", url: "https://www.anthropic.com/institute/scaling-agents", retrieved_at: "2026-12-28T04:28:55Z", content_hash: "648186c267816bb2f2f3118aabb6fa8d1800e578a3b22038e95836363c5c1cc2"}]},
  {forecast: "FC-2035-09", watch: 2, stage: "first-signs", date: "2025-05-21", who: "Klarna (SEC F-1/A)",
    what: "Klarna's IPO filing shows staff falling from 5,527 (2022) to about 3,225 (March 2025) while revenue per employee rose from about $344,000 to $877,000.",
    sources: [
      {publication: "SEC EDGAR", url: "https://www.sec.gov/Archives/edgar/data/2003292/000162828025026990/klarnagroupplcf-1a.htm", retrieved_at: "2026-12-28T04:28:59Z", content_hash: "a36677ae247943629f5b6c0e19e13784eee1b235403003323b2859e6f67ed1db"}]},
  {forecast: "FC-2045-06", watch: 0, stage: "first-signs", date: "2025-10-22", who: "Stanford",
    what: "Agents4Science, the first open conference where AI systems are the primary authors and reviewers of the papers.",
    sources: [
      {publication: "Stanford", url: "https://agents4science.stanford.edu/", retrieved_at: "2026-12-28T04:29:00Z", content_hash: "19e0d157605e317355c52d3915f61e5117936e15edc3a75a2c1d6c6bc6488fa0"}]},
  {forecast: "FC-2045-06", watch: 2, stage: "first-signs", date: "2026-11-20", who: "METR",
    what: "METR reports models usually match or beat skilled people on its coding and optimization tasks and it often could not recruit people who beat them.", note: "Research judgment still lags.",
    sources: [
      {publication: "METR", url: "https://metr.org/blog/2026-11-20-q4-2026-capability-update/", retrieved_at: "2026-12-28T04:28:54Z", content_hash: "c0717bb0de291a0be7a9152a95b744a37a8675fab67f0d989b1441fbf4cbf1f8"}]},
  {forecast: "FC-2045-06", watch: 2, stage: "first-signs", date: "2024-11-22", who: "METR",
    what: "METR's RE-Bench found AI agents beat human experts on research-engineering tasks at a 2-hour budget but lost at longer budgets.",
    sources: [
      {publication: "METR", url: "https://metr.org/blog/2024-11-22-evaluating-r-d-capabilities-of-llms/", retrieved_at: "2026-12-28T04:29:00Z", content_hash: "11422291dd2e77b30a8669c3b775f596a7ae0ed7503286b42f1afa3d313f887e"}]},
];

/** "28 Dec 2026", "Oct 2026" or "2026", matching how precise the source is. */
export function sightingDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  if (!month) return String(year);
  return new Date(Date.UTC(year, month - 1, day ?? 1)).toLocaleDateString("en-GB", {...(day ? {day: "numeric"} : {}), month: "short", year: "numeric", timeZone: "UTC"});
}

export type WatchStatus = SightingStage | "none";

export interface WatchView {
  item: string;
  status: WatchStatus;
  sightings: readonly Sighting[];
}

/** Each watch item of a forecast with its sightings, newest first. Status is the furthest stage seen. */
export function watchViews(forecast: Pick<Forecast, "id" | "watch">): WatchView[] {
  return forecast.watch.map((item, index) => {
    const sightings = SIGHTINGS.filter((s) => s.forecast === forecast.id && s.watch === index)
      .toSorted((a, b) => b.date.localeCompare(a.date));
    const status: WatchStatus = sightings.some((s) => s.stage === "spreading") ? "spreading" : sightings.length ? "first-signs" : "none";
    return {item, status, sightings};
  });
}

export interface EarlySignsSummary {
  watchItems: number;
  seen: number;
  spreading: number;
  sightings: number;
}

export function earlySignsSummary(forecasts: readonly Pick<Forecast, "id" | "watch">[] = FORECASTS): EarlySignsSummary {
  const views = forecasts.flatMap((f) => watchViews(f));
  return {
    watchItems: views.length,
    seen: views.filter((v) => v.status !== "none").length,
    spreading: views.filter((v) => v.status === "spreading").length,
    sightings: SIGHTINGS.filter((s) => forecasts.some((f) => f.id === s.forecast)).length,
  };
}
