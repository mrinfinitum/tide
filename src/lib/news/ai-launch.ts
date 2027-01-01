// Which stories the News desk shows besides threat signals: launches from the labs that make frontier AI models.
// The rule reads the headline only. It needs a lab or model name and a launch word, as whole words, so "SpaceX
// launches a rocket" and "Is Grok 5 better than Claude?" stay off the desk. It decides what is listed, never a score:
// these stories carry no threat signal and add nothing to the threat index.
//
// One word list feeds both the JavaScript rule (card labels, tests) and the Postgres pattern the desk query filters
// with, so the two cannot drift apart. Postgres writes word boundaries as \m and \M where JavaScript uses \b.

/** Labs and the model names they ship under. */
export const AI_LAUNCH_NAMES=[
  "OpenAI","ChatGPT","GPT","Sora","Anthropic","Claude","Google DeepMind","DeepMind","Gemini","xAI","SpaceXSI","Grok",
  "Meta AI","Llama","Mistral","DeepSeek","Qwen","Microsoft Copilot",
] as const;

/** Words that announce a new model or product being made available. */
export const AI_LAUNCH_WORDS=[
  "launch","launches","launched","release","releases","released","unveil","unveils","unveiled","debut","debuts","debuted",
  "introduce","introduces","introduced","roll out","rolls out","rolled out","ship","ships","shipped","beta","now available",
] as const;

const alternation=(words:readonly string[])=>words.map((word)=>word.replace(/[.*+?^${}()|[\]\\]/g,"\\$&").replace(/ /g,"\\s+")).join("|");

const NAME_RE=new RegExp(`\\b(?:${alternation(AI_LAUNCH_NAMES)})\\b`,"i");
const WORD_RE=new RegExp(`\\b(?:${alternation(AI_LAUNCH_WORDS)})\\b`,"i");

/** Postgres case-insensitive (~*) patterns for the same rule: both must match the headline. */
export const AI_LAUNCH_SQL={
  names:`\\m(?:${alternation(AI_LAUNCH_NAMES)})\\M`,
  words:`\\m(?:${alternation(AI_LAUNCH_WORDS)})\\M`,
} as const;

/** Whether a headline announces a launch from a frontier AI lab. */
export function isAiLaunchHeadline(title:string):boolean{
  return NAME_RE.test(title)&&WORD_RE.test(title);
}
