// Cheap, deterministic prefilter for general-interest feeds (security advisories, standards
// news, broad tech outlets). It only decides whether a story is worth sending to the
// classifier; it never assigns threat categories or severity.

const AI_PATTERNS=[
  /\bA\.?I\.?\b/,
  /\bartificial intelligence\b/i,
  /\bmachine learning\b/i,
  /\bdeep ?learning\b/i,
  /\bneural (net|network)s?\b/i,
  /\b(large )?language models?\b/i,
  /\bLLMs?\b/,
  /\bgenerative\b/i,
  /\bchatbots?\b/i,
  /\bdeepfakes?\b/i,
  /\bagentic\b/i,
  /\bAI agents?\b/i,
  /\bautonomous (system|weapon|vehicle|agent|drone)s?\b/i,
  /\bfacial recognition\b/i,
  /\balgorithm(ic)?\b/i,
  /\bautomation\b/i,
  /\brobot(s|ics)?\b/i,
  /\b(OpenAI|Anthropic|ChatGPT|Claude|Gemini|DeepMind|Copilot|Grok|xAI|Mistral|Llama|Midjourney|Stable Diffusion|Sora|Perplexity|NVIDIA|Nvidia)\b/,
];

export function mentionsAi(...texts:(string|null|undefined)[]):boolean{
  const joined=texts.filter(Boolean).join(" \n ");
  return AI_PATTERNS.some((pattern)=>pattern.test(joined));
}
