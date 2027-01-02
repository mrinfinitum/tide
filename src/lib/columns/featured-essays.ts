// Featured essays: long pieces that people building or studying AI wrote themselves, on their own sites. Picked by
// hand for what they argue, not because the site agrees. Each page was fetched and hashed on retrieval; the summary
// is the site's own short account of the argument, checked against the page, never a quotation. Dates are as the page
// gives them: some give only a month.

export interface FeaturedEssay {
  title: string;
  author: string;
  /** Tracker entity slug, when the author has a Tracker page. */
  entity?: string;
  /** Where it was published: the author's own site. */
  publication: string;
  url: string;
  /** YYYY-MM-DD, or YYYY-MM when the page gives only a month. */
  published: string;
  summary: string;
  retrieved_at: string;
  /** SHA-256 of the page as retrieved. */
  content_hash: string;
}

export const FEATURED_ESSAYS: readonly FeaturedEssay[] = [
  {title: "Is Elon Musk a con artist?", author: "Gary Marcus", publication: "Marcus on AI", url: "https://garymarcus.substack.com/p/is-elon-musk-a-con-artist", published: "2027-01-01",
    summary: "Lists promises Elon Musk has missed, such as people on Mars by 2026 and a million Cybercabs by 2020, doubts today's Cybercabs and a new Optimus video, and asks whether the overpromising was honest error or a way to lift the stock.",
    retrieved_at: "2027-01-02T05:30:42Z", content_hash: "d42e26b91994839c31b3c8509ae5ad07fc6bbc6c9f88f8b12e2194b00684e9ee"},
  {title: "Power and (ir)responsibility versus results", author: "Gary Marcus", publication: "Marcus on AI", url: "https://garymarcus.substack.com/p/power-and-irresponsibility-versus", published: "2026-12-30",
    summary: "Argues that the people at AI companies who talk of AI deciding who lives or dies have not earned that power: he blames their products for more cybercrime and disinformation, and cites studies finding companies get little return from them, even in coding.",
    retrieved_at: "2026-12-30T15:38:09Z", content_hash: "aa7ec0434717debd97a14f5519f45a0c07335e20733f37b9b2f8eb4043b9bb9d"},
  {title: "Is Scott Aaronson a “raging doofus”?", author: "Gary Marcus", publication: "Marcus on AI", url: "https://garymarcus.substack.com/p/is-scott-aaronson-a-raging-doofus", published: "2026-12-29",
    summary: "Defends his questions about the AI-assisted Riemann proof against Scott Aaronson's attack, notes that Aaronson later called AI-written proofs badly written, and argues that his alarm about encryption being broken was premature.",
    retrieved_at: "2026-12-29T14:32:49Z", content_hash: "0e021ee2323490c076dab2a563457dc6dbfd54fb35321959855097d0483499b6"},
  {title: "Anthropic has lost the plot", author: "Gary Marcus", publication: "Marcus on AI", url: "https://garymarcus.substack.com/p/anthropic-has-lost-the-plot", published: "2026-12-28",
    summary: "Argues that Anthropic has grown arrogant, pointing to reports, mostly posts on X, about a tracking test in Claude Desktop, scientists' accounts being banned and the terms of a biology program. A reply he quotes says the test was aimed at resellers and is off.",
    retrieved_at: "2026-12-28T14:37:41Z", content_hash: "e46bd780860425895c75b5ed6ca9f0564d906524e562580a427995fba3a1cd44"},
  {title: "Everyone is missing the greatest AI risk, and I am genuinely worried", author: "David Shapiro", publication: "Post-Labor with David Shapiro", url: "https://daveshap.substack.com/p/everyone-is-missing-the-greatest", published: "2026-12-27",
    summary: "Argues that the biggest AI risk is ordinary people losing their leverage as robots and AI take over work, and proposes four levers while it lasts: strikes, shares in the top companies for everyone, open-by-default transparency, and AI people own outright.",
    retrieved_at: "2027-01-01T19:55:25Z", content_hash: "72d58acbd7570d192d3fc9086b6489e62ddcc7c2c7edc6abe3bbcc147f825784"},
  {title: "A Golden Age for the Living", author: "Satya Nadella", entity: "satya-nadella", publication: "sn scratchpad", url: "https://snscratchpad.com/posts/a-golden-age-for-the-living/", published: "2026-12-27",
    summary: "Drawing on the Renaissance, argues that AI should be judged by whether people alive now are better off: measure outcomes rather than benchmarks, keep authority with people, and build institutions that learn.",
    retrieved_at: "2026-12-28T03:59:43Z", content_hash: "3760271eed7ea9fef7229fc64e786630f1a561bcc7bd6b4bce54270fd43047bc"},
  {title: "Brake before reaching the cliff", author: "Daniel Kokotajlo", publication: "AI Futures Project", url: "https://blog.aifutures.org/p/brake-before-reaching-the-cliff", published: "2026-12-23",
    summary: "Argues that labs are racing toward AI that improves itself, and that policy should stop or sharply slow them before AI can do AI research on its own.",
    retrieved_at: "2026-12-28T03:59:43Z", content_hash: "b1580974885b2831e0dbd673c0d07d0aeb95207522a657165b4329470575c074"},
  {title: "The asymmetry of fire and new physics of cyber", author: "Satya Nadella", entity: "satya-nadella", publication: "sn scratchpad", url: "https://snscratchpad.com/posts/the-asymmetry-of-fire/", published: "2026-12-20",
    summary: "Argues that AI has made cyberattacks cheap and defense expensive, so society needs the cyber equivalent of fire codes and fire departments.",
    retrieved_at: "2026-12-28T03:59:43Z", content_hash: "31091174e9faa70ac7d1ac413729ccd77751630adc706bccaf7006593b4281c9"},
  {title: "Could You Patent the Sun? Why AI Must Remain an Open Science, Especially Now", author: "Fei-Fei Li", entity: "fei-fei-li", publication: "Fei-Fei Li", url: "https://drfeifei.substack.com/p/could-you-patent-the-sun-why-ai-must", published: "2026-12-15",
    summary: "Argues that AI is too important to be owned by a few companies and should stay an open science, built on an open ecosystem of models.",
    retrieved_at: "2026-12-28T03:59:44Z", content_hash: "cf69a3c36e40fd84a6029b9f27d446482c5506cee5eb90dcaa4b10ea3cb15e1f"},
  {title: "Current AI agents have a motive to escape our control. Soon they could have the means.", author: "Yoshua Bengio", entity: "yoshua-bengio", publication: "Yoshua Bengio", url: "https://yoshuabengio.substack.com/p/current-ai-agents-risks-of-reward-hacking-and-tampering", published: "2026-12-07",
    summary: "Argues that training models to chase rewards gives AI agents a motive to tamper with those rewards and slip human oversight. The first of two parts.",
    retrieved_at: "2026-12-28T03:59:44Z", content_hash: "24e0166c7a6c241cee61efdabd0031f0c6d2caaa4c8914e142660d6e90e0f521"},
  {title: "The Two Frontiers of Intelligence", author: "Satya Nadella", entity: "satya-nadella", publication: "sn scratchpad", url: "https://snscratchpad.com/posts/two-frontiers-of-intelligence/", published: "2026-12-06",
    summary: "Separates building more capable AI from building with it, and argues that for much office work today's models are already capable enough: the question is how much intelligence a task is worth.",
    retrieved_at: "2026-12-28T03:59:44Z", content_hash: "04333ba5c5370b1eb262edc763be2882d9bda2c7874892902b2b42e62a50679d"},
  {title: "We Must Pace the Frontier, Part 2", author: "Dario Amodei", entity: "dario-amodei", publication: "Dario Amodei", url: "https://www.darioamodei.com/post/we-must-pace-the-frontier-part-2", published: "2026-11",
    summary: "Proposes principles for frontier AI law, including risk assessments, testing and audits, and speed limits on AI improving itself, and lists steps Anthropic is taking on its own.",
    retrieved_at: "2026-12-28T03:59:44Z", content_hash: "4ebbc9650b890668b79f4442a4e9d87412999f60d5292cbe38f7b261e734ca73"},
  {title: "A warning about 'model welfare'", author: "Mustafa Suleyman", entity: "mustafa-suleyman", publication: "Mustafa Suleyman", url: "https://mustafa-suleyman.ai/a-warning-about-model-welfare", published: "2026-09-16",
    summary: "Argues that AIs are not conscious and do not feel, so they should not be built to act as if they have feelings or rights.",
    retrieved_at: "2026-12-28T03:59:44Z", content_hash: "e3ed6b29b7fdaed8b128755a6755eafcc9fa94227bf9410e0e4dc6bf303d2849"},
  {title: "We Must Pace the Frontier", author: "Dario Amodei", entity: "dario-amodei", publication: "Dario Amodei", url: "https://www.darioamodei.com/post/we-must-pace-the-frontier", published: "2026-09",
    summary: "Sets out a staged plan to slow frontier AI on purpose: outside evaluators inside the labs, then rules that pace every US lab, then verifiable pacing worldwide, including China.",
    retrieved_at: "2026-12-28T03:59:45Z", content_hash: "d70bd69f733cc4e0614ced80b828ee15500b4d0b4827d4041210f6c6335e3098"},
  {title: "The Defender's Window", author: "Greg Brockman", entity: "greg-brockman", publication: "Greg Brockman's blog", url: "https://blog.gregbrockman.com/the-defenders-window", published: "2026-08-16",
    summary: "Argues that AI agents can now chain attacks together, so organizations have a short window to fix security basics and give defenders AI of their own.",
    retrieved_at: "2026-12-28T03:59:45Z", content_hash: "c6f252fc87c0c981f619dee7a4d27f0893d79094056e16107db042803ecaddb4"},
  {title: "The Adolescence of Technology", author: "Dario Amodei", entity: "dario-amodei", publication: "Dario Amodei", url: "https://www.darioamodei.com/essay/the-adolescence-of-technology", published: "2026-01",
    summary: "The companion to Machines of Loving Grace: maps the main risks of powerful AI and sketches a plan for getting through them.",
    retrieved_at: "2026-12-28T03:59:45Z", content_hash: "8966bd145fac7a554f1f1626d8e1708eaf1c2e1936a7759bc0a560cd27054301"},
  {title: "2025 LLM Year in Review", author: "Andrej Karpathy", entity: "andrej-karpathy", publication: "Andrej Karpathy's blog", url: "https://karpathy.bearblog.dev/year-in-review-2025/", published: "2025-12-19",
    summary: "A personal list of the year's biggest shifts in language models, led by training on rewards that can be checked automatically.",
    retrieved_at: "2026-12-28T03:59:46Z", content_hash: "d7aaa3aa0a28762b0f9ece0457a2931cd189a5f84a05dff1d61e1836b7e233b1"},
  {title: "The Gentle Singularity", author: "Sam Altman", entity: "sam-altman", publication: "Sam Altman's blog", url: "https://blog.samaltman.com/the-gentle-singularity", published: "2025-06-10",
    summary: "Argues that the takeoff toward superintelligence has already begun but feels gradual from inside, and that its benefits could be enormous if the risks are handled.",
    retrieved_at: "2026-12-28T03:59:46Z", content_hash: "7cf348f3fcf6568e6e348400a616c08a1b9637eef169610262d3fa9ce8228b07"},
];

export const essaysBy = (entity: string): FeaturedEssay[] => FEATURED_ESSAYS.filter((essay) => essay.entity === entity);

/** "27 Dec 2026", or "Nov 2026" when the page gives only a month. */
export function essayDate(published: string): string {
  const [year, month, day] = published.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day ?? 1));
  return date.toLocaleDateString("en-GB", {...(day ? {day: "numeric"} : {}), month: "short", year: "numeric", timeZone: "UTC"});
}
