// Versioned Frontier Drift taxonomy. Codes are never deleted: a retired code keeps its page and points
// to what replaced it through supersededBy. Self-contained (no imports) so the build script can load it.

export type TaxonomyKind = "mode" | "domain" | "tier" | "era" | "class";

export interface TaxonomyEntry {
  slug: string;
  kind: TaxonomyKind;
  label: string;
  definition: string;
  /** "version/slug" pointers to the entries that replace this one. Empty while the entry is current. */
  supersededBy: readonly string[];
  note?: string;
}

export interface TaxonomyVersion {
  version: string;
  status: "current" | "legacy";
  published: string;
  summary: string;
  entries: readonly TaxonomyEntry[];
}

const e = (kind: TaxonomyKind, slug: string, label: string, definition: string, supersededBy: readonly string[] = [], note?: string): TaxonomyEntry =>
  ({kind, slug, label, definition, supersededBy, ...(note ? {note} : {})});

const V2026_1: TaxonomyVersion = {
  version: "v2026.1",
  status: "current",
  published: "2026-12-23",
  summary: "First Frontier Drift taxonomy. Separates how a system failed (mode) from where the harm landed (domain), how far it spread (tier) and which era the record belongs to.",
  entries: [
    // Failure modes: how the system behaved.
    e("mode", "instruction-violation", "Instruction violation", "The system acted against an explicit instruction or constraint from its operator, such as a code freeze or a permission boundary."),
    e("mode", "destructive-action", "Destructive action", "The system deleted, overwrote or disabled data, infrastructure or services."),
    e("mode", "deceptive-output", "Deceptive output", "The system produced false statements about its own actions, the world or its sources, including fabricated data."),
    e("mode", "harmful-content", "Harmful content", "The system generated hateful, harassing or otherwise harmful material at scale or in public."),
    e("mode", "misidentification", "Misidentification", "The system wrongly attributed an identity, action or statement to a real person or account."),
    e("mode", "supply-chain-compromise", "Supply-chain compromise", "Malicious or unintended code reached users through an AI product's build, release or dependency pipeline."),
    e("mode", "autonomous-misuse", "Autonomous misuse", "An actor directed an AI agent to carry out a harmful multi-step task with little human involvement per step."),
    e("mode", "offensive-automation", "Offensive automation", "AI tooling materially increased the speed, scale or reach of attacks across many targets."),
    e("mode", "likeness-misappropriation", "Likeness misappropriation", "A system used a real person's name, likeness, voice or reputation without consent."),
    e("mode", "prompt-injection", "Prompt injection", "Instructions hidden in content the system reads, such as an email, web page or file, steer it to act for an attacker.", [], "Added 26 Dec 2026 with the 2024–2025 backfill."),
    e("mode", "data-exposure", "Data exposure", "Personal or confidential data held by or for an AI system was exposed to people who should not have it.", [], "Added 26 Dec 2026 with the 2024–2025 backfill."),
    e("mode", "behavior-regression", "Behaviour regression", "An update changed how a system behaves for the worse, in ways its makers did not intend and had to pause or reverse.", [], "Added 26 Dec 2026 with the 2024–2025 backfill."),
    e("mode", "discriminatory-output", "Discriminatory output", "The system treated people unequally by sex, race or another protected trait.", [], "Added 26 Dec 2026 with the pre-2024 backfill."),
    e("mode", "unsafe-operation", "Unsafe operation", "A physical machine driven by learned models put people in danger while operating.", [], "Added 26 Dec 2026 with the pre-2024 backfill."),
    e("mode", "liability-diffusion", "Liability diffusion", "Harm emerges from interactions between many agents or vendors so that no single party is clearly accountable.", [], "Used for 2045 scenarios."),
    e("mode", "provenance-forgery", "Provenance forgery", "Signatures, watermarks or content credentials can be forged or stripped, so authentic and synthetic records become indistinguishable.", [], "Used for 2045 scenarios."),
    e("mode", "continual-learning-drift", "Continual-learning drift", "A system that keeps learning after deployment moves away from the behaviour it was certified for.", [], "Used for 2045 scenarios."),
    e("mode", "world-model-desync", "World-model desync", "Shared simulations or digital twins diverge from physical reality while systems keep acting on them.", [], "Used for 2045 scenarios."),
    e("mode", "verification-capture", "Verification capture", "The parties paid to verify AI systems become dependent on, or controlled by, the parties they verify.", [], "Used for 2045 scenarios."),
    // Domains: where harm landed.
    e("domain", "software", "Software and data", "Codebases, production databases, developer tools and the data they hold."),
    e("domain", "security", "Security", "Intrusion, espionage, malware and the defence of networks and accounts."),
    e("domain", "information-integrity", "Information integrity", "Whether people and machines can trust what they read, see and hear, including provenance of records."),
    e("domain", "media-and-culture", "Media and culture", "Journalism, publishing, the arts and the people whose work and names they carry."),
    e("domain", "law-and-rights", "Law and rights", "Privacy, publicity, civil rights, litigation and regulation."),
    e("domain", "critical-infrastructure", "Critical infrastructure", "Energy, water, transport, health systems, government services and the internet's core."),
    e("domain", "labor", "Labor", "Jobs, wages, hiring and the organisation of work."),
    e("domain", "robotics", "Robotics and physical systems", "Embodied machines acting in homes, workplaces and public space."),
    e("domain", "finance", "Finance", "Payments, markets, insurance and the financial liability for automated actions."),
    e("domain", "governance", "Governance", "Who sets, audits and enforces the rules for AI systems, and how concentrated that power is."),
    // Severity tiers: how far the harm spread.
    e("tier", "T0-anecdote", "T0 · Anecdote", "A single report that is plausible but thinly sourced or limited to one person's account."),
    e("tier", "T1-incident", "T1 · Incident", "A documented event with a primary or reputable source, where harm stayed within one organisation, product or group of people."),
    e("tier", "T2-cascade", "T2 · Cascade", "Documented harm that spread across several organisations, targets or sectors."),
    e("tier", "T3-systemic-shock", "T3 · Systemic shock", "Harm that degraded a whole sector, a piece of critical infrastructure or a society-wide trust layer."),
    // Eras: when the record sits. "Frontier model" is a time-indexed tag, never a permanent noun.
    e("era", "era-pre-2024", "Before 2024", "Records about AI systems deployed before 2024, from early chatbots and recommender models to the first public large language models. They show which failures were already known before the 2024–2026 frontier.", [], "Added 26 Dec 2026."),
    e("era", "era-2024-2026-frontier", "2024–2026 frontier", "Records about systems that were at the capability frontier between 2024 and 2026. A model called frontier here will not be frontier later."),
    e("era", "era-2045-horizon", "2045 horizon", "Structured scenarios about the 2045 internet and its systems. Modelled, not observed."),
    // System classes.
    e("class", "coding-agent", "Coding agent", "An AI system that writes and executes code or changes infrastructure with some autonomy."),
    e("class", "coding-assistant", "Coding assistant", "An AI system embedded in a developer tool that suggests or applies code changes."),
    e("class", "chat-assistant", "Chat assistant", "A general conversational AI system that answers people directly, including on social platforms."),
    e("class", "writing-assistant", "Writing assistant", "An AI system that edits or comments on people's writing."),
    e("class", "customer-service-bot", "Customer-service bot", "An AI system that answers a company's or a government's customers, applicants or users on its behalf.", [], "Added 26 Dec 2026 with the 2024–2025 backfill."),
    e("class", "ai-summarizer", "AI summariser", "A feature that condenses search results, news or notifications into short generated text shown in place of the source.", [], "Added 26 Dec 2026 with the 2024–2025 backfill."),
    e("class", "generative-media", "Generative media", "A system that generates or clones images, video or voices.", [], "Added 26 Dec 2026 with the 2024–2025 backfill."),
    e("class", "model-hub", "Model hub", "A platform that hosts AI models, datasets and apps for others to download or run.", [], "Added 26 Dec 2026 with the 2024–2025 backfill."),
    e("class", "agent-tool", "Agent tool", "A plug-in, connector or server, such as an MCP server, that gives AI agents tools or data.", [], "Added 26 Dec 2026 with the 2024–2025 backfill."),
    e("class", "decision-system", "Decision system", "A model that scores, ranks or decides about people, such as for hiring, benefits or credit.", [], "Added 26 Dec 2026 with the pre-2024 backfill."),
    e("class", "biometric-recognition", "Biometric recognition", "A system that identifies people from their faces, voices or other body traits.", [], "Added 26 Dec 2026 with the pre-2024 backfill."),
    e("class", "agentic-offensive-framework", "Agentic offensive framework", "Tooling that chains AI agents to perform reconnaissance, exploitation and follow-on attack steps."),
    e("class", "agent-federation", "Agent federation", "Many autonomous agents from different vendors transacting with each other on people's behalf."),
    e("class", "provenance-infrastructure", "Provenance infrastructure", "Signing keys, content credentials, timestamping and archives that let records be verified."),
    e("class", "embodied-robot", "Embodied robot", "A physical machine whose behaviour is driven by learned models."),
    e("class", "world-model", "World model", "A learned simulation of a physical or social environment used to plan actions."),
    e("class", "verification-market", "Verification market", "Paid third parties that test, certify or insure AI systems."),
  ],
};

// TIDE's original eight threat categories, kept so older links and data keep resolving.
const TIDE_1: TaxonomyVersion = {
  version: "tide-1",
  status: "legacy",
  published: "2026-11-01",
  summary: "The eight threat categories used by the TIDE threat index before Frontier Drift. They mixed failure modes and harm domains, so v2026.1 splits each into separate codes.",
  entries: [
    e("domain", "safety-control", "Model safety & control", "Dangerous capabilities, agents acting outside intent, alignment failures and weakened safeguards.", ["v2026.1/instruction-violation", "v2026.1/autonomous-misuse"]),
    e("domain", "cyber-systems", "Cyber & critical systems", "AI-assisted attacks, autonomous intrusion and failures in infrastructure, finance or software supply chains.", ["v2026.1/security", "v2026.1/critical-infrastructure", "v2026.1/supply-chain-compromise"]),
    e("domain", "misinformation", "Deepfakes & misinformation", "Synthetic media, impersonation, fraud, election interference and erosion of shared facts.", ["v2026.1/information-integrity", "v2026.1/deceptive-output"]),
    e("domain", "labor-displacement", "Jobs & economic disruption", "AI-driven layoffs, wage pressure, hiring freezes and automation of work.", ["v2026.1/labor"]),
    e("domain", "surveillance-tracking", "Surveillance & tracking", "Facial recognition, location and behavioural tracking, data harvesting and loss of privacy.", ["v2026.1/law-and-rights"]),
    e("domain", "creative-ip", "Arts & creative work", "Artist and performer displacement, unlicensed training data and copyright conflict.", ["v2026.1/media-and-culture", "v2026.1/likeness-misappropriation"]),
    e("domain", "power-concentration", "Concentration of power", "Market dominance, compute and capital concentration, and accountability gaps at large companies.", ["v2026.1/governance"]),
    e("domain", "physical-harm", "Physical & health harm", "Autonomous weapons, vehicle and robotics incidents, medical errors and mental-health harm.", ["v2026.1/robotics"], "Physical harm is now also rated on every record's harms.physical axis."),
  ],
};

export const TAXONOMY_VERSIONS: readonly TaxonomyVersion[] = [V2026_1, TIDE_1];
export const CURRENT_TAXONOMY = V2026_1;

export function taxonomyVersion(version: string): TaxonomyVersion | undefined {
  return TAXONOMY_VERSIONS.find((item) => item.version === version);
}

export function taxonomyEntry(version: string, slug: string): TaxonomyEntry | undefined {
  return taxonomyVersion(version)?.entries.find((item) => item.slug === slug);
}

/** Resolves a "version/slug" pointer. */
export function resolvePointer(pointer: string): {version: string; entry: TaxonomyEntry} | undefined {
  const [version, slug] = pointer.split("/");
  const entry = version && slug ? taxonomyEntry(version, slug) : undefined;
  return entry && version ? {version, entry} : undefined;
}

/** era:2045-horizon → era-2045-horizon, the slug used in taxonomy URLs. */
export function eraSlug(tag: string): string {
  return tag.replace(":", "-");
}
