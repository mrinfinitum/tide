// "Agents and payments": stored headlines about stablecoins used by software agents and payment networks.
import type {EntityStory} from "@/lib/frontier/entity-news";

/** Words that put a stablecoin or Coinbase story in this section: agent payments (x402) and payment networks. */
export const AGENT_PAYMENT_TERMS=/\b(?:x402|AI agents?|agentic|agents? (?:pay|payments?)|machine payments?|Stripe|Bridge|Visa|Mastercard|PayPal|payment networks?|payments?|settlement|checkout|merchants?)\b/i;

/** Stories from the given lists that match the terms, without repeats, newest first. */
export function agentPaymentStories(lists:readonly (readonly EntityStory[])[],limit=8):EntityStory[]{
  const seen=new Set<string>();
  return lists.flat().filter((story)=>AGENT_PAYMENT_TERMS.test(`${story.title} ${story.summary??""}`)&&!seen.has(story.id)&&seen.add(story.id))
    .sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt)).slice(0,limit);
}
