import type {Spotlight} from "./spotlight";

// Claims checked against every source listed, page by page, on 2026-12-27. "Reported" claims rest on OpenAI's own
// documents or on two publishers describing The Verge's test; "unverified" ones rest on one person's or company's demo
// that no one has repeated. The Instagram aggregator that spread the story is not a source. Left out: reading
// signatures (no source found) and Vitalik Buterin's warning (its date and subject could not be confirmed).
export const AI_EXPOSURE:Spotlight={
  slug:"ai-exposure",
  eyebrow:"In focus",
  title:"AI's age of exposure",
  lede:"OpenAI's GPT-6.3 Astra watches video and listens to sound directly, following motion frame by frame. Within days, viral posts claimed it could read lips, guess phone PINs, decode handwriting and rebuild shredded documents. Some of it held up in independent tests; much of it has not.",
  category:"surveillance_tracking",
  since:"2026-12-11",
  checkedAt:"2026-12-27",
  claims:[
    {status:"reported",text:"OpenAI released GPT-6.3 Astra on December 11, its flagship model, taking in audio and video natively rather than through transcripts and still frames.",
      sources:[{name:"OpenAI",url:"https://openai.com/index/introducing-gpt-6-3-astra/",publishedAt:"2026-12-11",primary:true},{name:"OpenAI system card",url:"https://deploymentsafety.openai.com/gpt-6-3-astra",publishedAt:"2026-12-11",primary:true}]},
    {status:"reported",text:"In OpenAI's own video safety tests, Astra scored higher than the older voice mode in five of six areas. Personal data was the exception: 79.2%, down from 82.4%. OpenAI notes these are hard test cases run with its deployed safeguards off, not how often violations happen in everyday use.",
      sources:[{name:"OpenAI system card",url:"https://deploymentsafety.openai.com/gpt-6-3-astra",publishedAt:"2026-12-11",primary:true},{name:"IBTimes UK",url:"https://www.ibtimes.co.uk/gpt-6-3-astra-demos-privacy-fears-hidden-pins-1839589",publishedAt:"2026-12-18"}]},
    {status:"reported",text:"In The Verge's test, Astra read back short sentences written out of the camera's view, from the pen's movement alone, but only at high reasoning effort or above.",
      sources:[{name:"The Next Web",url:"https://thenextweb.com/news/gpt-6-3-astra-privacy-viral-clips-pin-shredded-documents",publishedAt:"2026-12-20"},{name:"IBTimes UK",url:"https://www.ibtimes.co.uk/gpt-6-3-astra-demos-privacy-fears-hidden-pins-1839589",publishedAt:"2026-12-18"}]},
    {status:"unverified",text:"A startup says Astra found a phone PIN within 10 guesses in 4 of 5 videos with the screen hidden, but has not published its prompt or videos. In The Verge's tests it could offer little more than a random guess.",
      sources:[{name:"Decrypt",url:"https://decrypt.co/385260/reading-lips-guessing-pins-gpt-6-3-astra-getting-creepy",publishedAt:"2026-12-16"},{name:"IBTimes UK",url:"https://www.ibtimes.co.uk/gpt-6-3-astra-demos-privacy-fears-hidden-pins-1839589",publishedAt:"2026-12-18"},{name:"The Next Web",url:"https://thenextweb.com/news/gpt-6-3-astra-privacy-viral-clips-pin-shredded-documents",publishedAt:"2026-12-20"}]},
    {status:"unverified",text:"Viral clips show Astra lip-reading silent video. In one tester's blind trial it got 15 of 184 words right (8.2%); the higher scores came only after specialized lip-reading software was added.",
      sources:[{name:"Decrypt",url:"https://decrypt.co/385260/reading-lips-guessing-pins-gpt-6-3-astra-getting-creepy",publishedAt:"2026-12-16"},{name:"IBTimes UK",url:"https://www.ibtimes.co.uk/gpt-6-3-astra-demos-privacy-fears-hidden-pins-1839589",publishedAt:"2026-12-18"}]},
    {status:"unverified",text:"A Stanford student says Astra helped him rebuild four cross-cut shredded documents in about 20 minutes, after 90 minutes laying out the pieces, and 182 panels from FBI photos of shredded Epstein files. The figures are his own and have not been independently checked.",
      sources:[{name:"Futurism",url:"https://futurism.com/artificial-intelligence/hundreds-shredded-epstein-documents-reassembled-ai",publishedAt:"2026-12-17"},{name:"IBTimes UK",url:"https://www.ibtimes.co.uk/gpt-6-3-astra-demos-privacy-fears-hidden-pins-1839589",publishedAt:"2026-12-18"},{name:"The Next Web",url:"https://thenextweb.com/news/gpt-6-3-astra-privacy-viral-clips-pin-shredded-documents",publishedAt:"2026-12-20"}]},
  ],
  likePatterns:["%lip-read%","%lip read%","%lipread%","%shredded%","%passcode%","% PIN%","%handwriting%","%unseen writing%","%age of exposure%","%Astra%"],
  headline:new RegExp([
    String.raw`\blip[- ]?read\w*`,String.raw`\bshredded\b`,String.raw`\bpasscodes?\b`,String.raw`\b(?:guess\w*|phone|your|screen) PINs?\b`,String.raw`\bPINs? (?:from|by watching|codes?)\b`,
    String.raw`\b(?:unseen|hidden) (?:hand)?writing\b`,String.raw`\bage of exposure\b`,
    String.raw`\bAstra\b.*\b(?:privacy|safeguards?|spy|creepy|surveillance|security)\b`,String.raw`\b(?:privacy|safeguards?|spy|creepy|surveillance)\b.*\bAstra\b`,
  ].join("|"),"i"),
  // Recipes and gym talk, and posts on X that Google News lists as stories: a spotlight shows publishers' reporting.
  noise:/\bshredded (?:cheese|chicken|beef|pork|abs|physique|lettuce)\b|\s[-–—]\s(?:X|Twitter)$/i,
};

/** Every spotlight; the newest first. */
export const SPOTLIGHTS:readonly Spotlight[]=[AI_EXPOSURE];
