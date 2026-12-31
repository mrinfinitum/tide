import type {Spotlight} from "./spotlight";

// Claims checked on 2026-12-31 against the Korea Herald and Korea JoongAng Daily (both carrying Yonhap's launch report),
// Al Jazeera, Fortune and the Korea Times. The Instagram aggregator post that spread it ("free AI agents for all 51 million
// citizens with no usage limits") is not a source. The "unlimited until 2030" plan rests on one wire report, so it is marked
// unverified; no Ministry of Science and ICT document was found. Left out: age rules and user counts (no two sources agreed).
export const KOREA_AI_FOR_ALL:Spotlight={
  slug:"korea-ai-for-all",
  eyebrow:"In focus",
  topic:"AI as a public service",
  title:"South Korea makes AI a free public service",
  lede:"Since December 15, anyone in South Korea can use one of three government-backed AI agents, by phone call, text message or KakaoTalk, to ask questions or get public-service tasks done. Viral posts say all 51 million citizens get them with no usage limits. The general services are free; the \"no limits\" part rests on one wire report, specialised services may cost money, and early reviews are mixed.",
  since:"2026-12-14",
  checkedAt:"2026-12-31",
  claims:[
    {status:"reported",text:"On December 15, South Korea launched \"AI for All\", free AI agents open to everyone in the country. The Ministry of Science and ICT leads it with three groups of companies headed by SK Telecom, KT and Kakao. President Lee Jae Myung called it \"an important milestone\" in the country's push to become an AI powerhouse.",
      sources:[{name:"The Korea Herald (Yonhap)",url:"https://www.koreaherald.com/article/10969618",publishedAt:"2026-12-15"},{name:"Al Jazeera",url:"https://www.aljazeera.com/news/2026/12/17/what-is-ai-for-all-south-koreas-free-alternative-to-chatgpt",publishedAt:"2026-12-17"},{name:"Fortune",url:"https://fortune.com/2026/12/16/south-korea-free-ai-agents-homegrown-models/",publishedAt:"2026-12-16"}]},
    {status:"reported",text:"There are three agents. SK Telecom's A.ll and KT's eeumcube work by calling or texting a special number, so no app is needed; Kakao's Dr.TalkTalk works inside the KakaoTalk messenger. The aim is to reach older people and others who struggle with apps.",
      sources:[{name:"The Korea Herald (Yonhap)",url:"https://www.koreaherald.com/article/10969618",publishedAt:"2026-12-15"},{name:"Korea JoongAng Daily (Yonhap)",url:"https://www.koreajoongangdaily.com/business/korea-launches-free-ai-agents-nationwide/13023255",publishedAt:"2026-12-15"},{name:"Al Jazeera",url:"https://www.aljazeera.com/news/2026/12/17/what-is-ai-for-all-south-koreas-free-alternative-to-chatgpt",publishedAt:"2026-12-17"}]},
    {status:"reported",text:"They do more than chat: they can carry out tasks on a user's behalf, especially public-service ones. Al Jazeera reports users booking train tickets and getting public certificates, with their approval and an identity check.",
      sources:[{name:"The Korea Herald (Yonhap)",url:"https://www.koreaherald.com/article/10969618",publishedAt:"2026-12-15"},{name:"Al Jazeera",url:"https://www.aljazeera.com/news/2026/12/17/what-is-ai-for-all-south-koreas-free-alternative-to-chatgpt",publishedAt:"2026-12-17"}]},
    {status:"reported",text:"The agents run on models built in Korea, including Kakao's Kanana and LG's Exaone, rather than on foreign ones such as ChatGPT.",
      sources:[{name:"Fortune",url:"https://fortune.com/2026/12/16/south-korea-free-ai-agents-homegrown-models/",publishedAt:"2026-12-16"},{name:"The Korea Times",url:"https://www.koreatimes.co.kr/business/tech-science/20260904/korea-to-provide-free-ai-agents-for-all-citizens-through-messenger-texts",publishedAt:"2026-09-04"}]},
    {status:"reported",text:"The government plans to spend 250 billion won (about $189 million) on the service in 2027.",
      sources:[{name:"The Korea Herald (Yonhap)",url:"https://www.koreaherald.com/article/10969618",publishedAt:"2026-12-15"},{name:"Al Jazeera",url:"https://www.aljazeera.com/news/2026/12/17/what-is-ai-for-all-south-koreas-free-alternative-to-chatgpt",publishedAt:"2026-12-17"}]},
    {status:"unverified",text:"That use has no limits. Yonhap reports the government plans free, unlimited use of the general chatbots and the links to government services until at least 2030, while specialised services such as health counselling and education helpers may be charged for. We found no ministry document confirming it.",
      sources:[{name:"The Korea Herald (Yonhap)",url:"https://www.koreaherald.com/article/10969618",publishedAt:"2026-12-15"},{name:"Korea JoongAng Daily (Yonhap)",url:"https://www.koreajoongangdaily.com/business/korea-launches-free-ai-agents-nationwide/13023255",publishedAt:"2026-12-15"}]},
    {status:"reported",text:"The launch was rocky. On the first morning, KT's eeumcube and Kakao's Dr.TalkTalk returned errors and blocked searches as traffic surged, and some users found the agents could not do basic tasks.",
      sources:[{name:"The Korea Herald (Yonhap)",url:"https://www.koreaherald.com/article/10969618",publishedAt:"2026-12-15"},{name:"Al Jazeera",url:"https://www.aljazeera.com/news/2026/12/17/what-is-ai-for-all-south-koreas-free-alternative-to-chatgpt",publishedAt:"2026-12-17"}]},
    {status:"unverified",text:"The science minister's claim that the agents perform at about 90% of the level of paid foreign AI services. He has not said which services or how they were measured. Artificial Analysis, a benchmarking site, scores the models behind them 8 to 11 on its intelligence index, against 65 for the top-ranked model.",
      sources:[{name:"Fortune",url:"https://fortune.com/2026/12/16/south-korea-free-ai-agents-homegrown-models/",publishedAt:"2026-12-16"},{name:"Al Jazeera",url:"https://www.aljazeera.com/news/2026/12/17/what-is-ai-for-all-south-koreas-free-alternative-to-chatgpt",publishedAt:"2026-12-17"}]},
    {status:"reported",text:"Koreans already use AI heavily: ChatGPT's app had 24.7 million monthly users in the country in September, nearly half the population of about 51 million.",
      sources:[{name:"Fortune",url:"https://fortune.com/2026/12/16/south-korea-free-ai-agents-homegrown-models/",publishedAt:"2026-12-16"},{name:"Al Jazeera",url:"https://www.aljazeera.com/news/2026/12/17/what-is-ai-for-all-south-koreas-free-alternative-to-chatgpt",publishedAt:"2026-12-17"}]},
  ],
  likePatterns:["%AI for All%","%Dr.TalkTalk%","%eeumcube%","%Korea%free AI%"],
  headline:new RegExp([
    String.raw`\bAI for All\b.*\bKorea`,String.raw`\bKorea\w*\b.*\bAI for All\b`,
    String.raw`\bKorea\w*\b.*\bfree\b.*\bAI (?:agents?|service)\b`,String.raw`\bDr\.? ?TalkTalk\b`,String.raw`\beeum ?cube\b`,
  ].join("|"),"i"),
  noise:/\s[-–—]\s(?:X|Twitter)$/i,
};

// Claims checked on 2026-12-30 against TechCrunch, Engadget, Digital Trends and Not a Tesla App on the delivery, NHTSA's
// own audit query resume, and CBS Austin and Digital Trends on the Round Rock crash. Musk's and the buyer's posts on X
// are not sources; the publishers that reported them are. Left out: the trip's length, the count of deliveries so far
// and any second delivery (no source gave them), whether the first month of the subscription is free (one source,
// unclear), and the police's early account of the crash (one publisher).
export const CYBERCAB_FIRST_DELIVERY:Spotlight={
  slug:"cybercab-first-private-delivery",
  eyebrow:"In focus",
  title:"The first Cybercab goes to a private owner",
  lede:"Tesla has delivered its first Cybercab to a private buyer, in Austin, Texas. The two-seater has no steering wheel or pedals, drove itself to its new owner and runs only where Tesla's robotaxi service does. Federal regulators are still examining how Tesla certified it as safe.",
  category:"physical_harm",
  since:"2026-12-15",
  checkedAt:"2026-12-30",
  entities:["tesla","elon-musk","tesla-fsd"],
  claims:[
    {status:"reported",text:"On December 23, Tesla delivered its first Cybercab sold to a private buyer, Matt Holm, founder of the Tesla Owners Club of Austin. Elon Musk confirmed on X that it was the first delivered to an outside customer.",
      sources:[{name:"TechCrunch",url:"https://techcrunch.com/2026/12/23/tesla-delivers-its-first-cybercab-to-a-private-customer/",publishedAt:"2026-12-23"},{name:"Engadget",url:"https://www.engadget.com/2356143/tesla-first-cybercab-delivery-external-customer/",publishedAt:"2026-12-24"}]},
    {status:"reported",text:"Nobody drove it there: the car drove itself to his home in Austin.",
      sources:[{name:"Engadget",url:"https://www.engadget.com/2356143/tesla-first-cybercab-delivery-external-customer/",publishedAt:"2026-12-24"},{name:"Digital Trends",url:"https://digitaltrends.com/cars/first-private-tesla-cybercab-delivered",publishedAt:"2026-12-23"},{name:"Not a Tesla App",url:"https://www.notateslaapp.com/news/5245/tesla-makes-history-with-first-personal-cybercab-delivery",publishedAt:"2026-12-23"}]},
    {status:"reported",text:"It costs $29,990 before taxes and fees, and it will not run without Tesla's $299-a-month Autonomy subscription.",
      sources:[{name:"TechCrunch",url:"https://techcrunch.com/2026/12/23/tesla-delivers-its-first-cybercab-to-a-private-customer/",publishedAt:"2026-12-23"},{name:"Engadget",url:"https://www.engadget.com/2356143/tesla-first-cybercab-delivery-external-customer/",publishedAt:"2026-12-24"},{name:"Digital Trends",url:"https://digitaltrends.com/cars/first-private-tesla-cybercab-delivered",publishedAt:"2026-12-23"}]},
    {status:"reported",text:"Only invited customers can buy one; invitations began in November. Owners can use the car only inside the areas where Tesla runs its robotaxi service, such as Austin.",
      sources:[{name:"Engadget",url:"https://www.engadget.com/2356143/tesla-first-cybercab-delivery-external-customer/",publishedAt:"2026-12-24"},{name:"Not a Tesla App",url:"https://www.notateslaapp.com/news/5245/tesla-makes-history-with-first-personal-cybercab-delivery",publishedAt:"2026-12-23"},{name:"Digital Trends",url:"https://digitaltrends.com/cars/first-private-tesla-cybercab-delivered",publishedAt:"2026-12-23"}]},
    {status:"reported",text:"Tesla certified the Cybercab itself as meeting federal safety standards, though it has no brake pedal, gas pedal, steering wheel or mirrors. On September 3, the day Tesla began commercial service with it in Austin, NHTSA opened an audit query (AQ26002) into how Tesla reached that certification, covering about 1,000 vehicles.",
      sources:[{name:"NHTSA audit query resume",url:"https://static.nhtsa.gov/odi/inv/2026/INOA-AQ26002-17078.pdf",publishedAt:"2026-09-03",primary:true}]},
    {status:"reported",text:"Eight days before the delivery, on December 15, an empty Cybercab crashed into a barrier in Round Rock, just north of Austin. No one was hurt. Tesla's robotaxi app then showed rides blocked there; Tesla has not said whether the two are linked.",
      sources:[{name:"CBS Austin",url:"https://cbsaustin.com/news/local/tesla-robotaxi-app-blocks-rides-in-round-rock-and-pflugerville-after-cybercab-crash",publishedAt:"2026-12-18"},{name:"Digital Trends",url:"https://digitaltrends.com/cars/first-private-tesla-cybercab-delivered",publishedAt:"2026-12-23"}]},
  ],
  likePatterns:["%Cybercab%"],
  headline:/\bCybercabs?\b/i,
  noise:/\s[-–—]\s(?:X|Twitter)$/i,
};

// Claims checked on 2026-12-29 (the two CUDA background claims on 2026-12-30) against the No Priors episode page, Nvidia's December 1 press release, and TechSpot's
// and TechPowerUp's write-ups of the interview. The Instagram aggregator post that spread it ("to compete with OpenAI,
// Anthropic, and Google") is not a source; Huang's own words are narrower, and the claims below say how. Left out:
// the interview's remarks on Huang's personal life and his reinstatement, which are not about the model plan.
export const NVIDIA_FRONTIER_MODELS:Spotlight={
  slug:"nvidia-frontier-models",
  eyebrow:"In focus",
  title:"Nvidia wants to build frontier AI models too",
  lede:"Nvidia's chips train most of the world's leading AI. Now Jensen Huang says Nvidia will be a frontier model company itself, which puts it partly in competition with OpenAI, Anthropic and Google, some of its biggest customers. Viral posts call it a head-on challenge; Huang's own plan is narrower.",
  category:"power_concentration",
  since:"2026-12-01",
  checkedAt:"2026-12-30",
  claims:[
    {status:"reported",text:"On the No Priors podcast, released December 22, Huang said Nvidia is going to be a \"frontier AI model company.\"",
      sources:[{name:"No Priors on YouTube",url:"https://www.youtube.com/watch?v=RW2ExRs1U3o",publishedAt:"2026-12-22",primary:true},{name:"TechSpot",url:"https://www.techspot.com/news/115117-nvidia-jensen-huang-company-frontier-ai-model-company.html",publishedAt:"2026-12-27"},{name:"TechPowerUp",url:"https://www.techpowerup.com/356171/nvidia-plans-top-tier-ai-models-leaves-the-specializing-to-partners",publishedAt:"2026-12-27"}]},
    {status:"reported",text:"Nvidia already releases open models in five fields: Nemotron for language, Cosmos for physical AI, GR00T for humanoid robots, Alpamayo for self-driving and BioNeMo for biology. Huang says Nvidia leads in all of them except language. That is his claim; no independent benchmark was cited for it.",
      sources:[{name:"No Priors on YouTube",url:"https://www.youtube.com/watch?v=RW2ExRs1U3o",publishedAt:"2026-12-22",primary:true},{name:"TechSpot",url:"https://www.techspot.com/news/115117-nvidia-jensen-huang-company-frontier-ai-model-company.html",publishedAt:"2026-12-27"},{name:"TechPowerUp",url:"https://www.techpowerup.com/356171/nvidia-plans-top-tier-ai-models-leaves-the-specializing-to-partners",publishedAt:"2026-12-27"}]},
    {status:"reported",text:"Huang does not expect Nemotron to beat OpenAI, Anthropic, Google's Gemini or xAI's Grok as a general-purpose model. The plan is a base model close to the frontier that partners such as Perplexity, Mistral and Cognition then train further for specialized work.",
      sources:[{name:"No Priors on YouTube",url:"https://www.youtube.com/watch?v=RW2ExRs1U3o",publishedAt:"2026-12-22",primary:true},{name:"TechSpot",url:"https://www.techspot.com/news/115117-nvidia-jensen-huang-company-frontier-ai-model-company.html",publishedAt:"2026-12-27"},{name:"TechPowerUp",url:"https://www.techpowerup.com/356171/nvidia-plans-top-tier-ai-models-leaves-the-specializing-to-partners",publishedAt:"2026-12-27"}]},
    {status:"reported",text:"Nvidia says Nemotron 4 Super, the first model in its Nemotron 4 family, is due in early 2027, with Ultra and Lightning models to follow. It has not been released, so its performance claims are untested.",
      sources:[{name:"Nvidia press release",url:"https://nvidianews.nvidia.com/news/nvidia-open-models-advance-frontier-for-enterprises-and-industries",publishedAt:"2026-12-01",primary:true},{name:"Wccftech",url:"https://wccftech.com/nvidia-unveils-nemotron-4-super-open-models-enterprise-robotics-healthcare/",publishedAt:"2026-12-01"}]},
    {status:"reported",text:"An early example: Mistral's previews of Mistral 5 Nano and Mistral 5 Flash were pre-trained together with Nvidia's Nemotron team.",
      sources:[{name:"TechSpot",url:"https://www.techspot.com/news/115117-nvidia-jensen-huang-company-frontier-ai-model-company.html",publishedAt:"2026-12-27"},{name:"TechPowerUp",url:"https://www.techpowerup.com/356171/nvidia-plans-top-tier-ai-models-leaves-the-specializing-to-partners",publishedAt:"2026-12-27"}]},
    {status:"reported",text:"Background: Nvidia's lead rests on software as well as chips. CUDA, the platform developers use to program Nvidia GPUs for general computing, came out as a public beta in February 2007.",
      sources:[{name:"TechPowerUp",url:"https://www.techpowerup.com/25872/new-nvidia-compiler-lets-developers-offload-math-functions-to-gpu",publishedAt:"2007-02-21"},{name:"Computer Graphics World",url:"https://www.cgw.com/Press-Center/News/2007/Nvidia-Releases-Public-Beta-of-Cuda-Software-Dev.aspx",publishedAt:"2007-02-26"}]},
    {status:"reported",text:"Background: tools now lower that barrier. In 2021 OpenAI released Triton, an open-source language that it says lets researchers with no CUDA experience write GPU code about as fast as an expert's.",
      sources:[{name:"OpenAI",url:"https://openai.com/index/triton/",publishedAt:"2021-07-28",primary:true},{name:"VentureBeat",url:"https://venturebeat.com/ai/openai-releases-triton-a-programming-language-for-ai-workload-optimization",publishedAt:"2021-07-28"}]},
  ],
  likePatterns:["%Nemotron%","%frontier AI model%","%frontier model company%","%Nvidia%frontier%","%Nvidia%foundation model%","%Nvidia%top-tier AI model%"],
  headline:new RegExp([
    String.raw`\bNemotron\b`,String.raw`\bfrontier (?:AI )?model (?:company|developer|maker)\b`,
    String.raw`\bNvidia\b.*\b(?:frontier|foundation|top-tier) (?:AI )?models?\b`,String.raw`\bHuang\b.*\bfrontier\b`,
  ].join("|"),"i"),
  noise:/\s[-–—]\s(?:X|Twitter)$/i,
};

// Claims checked on 2026-12-30 against Wiest's essay, the eNeuro paper (read in full on PubMed Central), Tegmark's paper
// and Wellesley's profile of the lab. Spread by an Instagram repost from the Institute of Art and Ideas ("best of
// 2026"), which is not a source. The essay is an argument, and the claims say so.
export const PENROSE_CONSCIOUSNESS:Spotlight={
  slug:"penrose-quantum-consciousness",
  eyebrow:"In focus",
  topic:"Can machines think?",
  title:"Is the mind quantum? A neuroscientist revives Penrose's idea",
  lede:"Roger Penrose has long argued that human thought does something no computer can, because it depends on quantum physics in the brain. If he were right, no AI built on today's computers could be conscious, however capable. Most scientists reject the idea. A neuroscientist now says new evidence deserves a look; here is what that evidence shows, and what it doesn't.",
  since:"2026-09-01",
  checkedAt:"2026-12-30",
  claims:[
    {status:"reported",text:"In an essay published September 1, 2026, Wellesley neuroscientist Mike Wiest argues that Penrose's theory, long dismissed as fringe, deserves another look. It is an argument, not a new finding.",
      sources:[{name:"Institute of Art and Ideas",url:"https://iai.tv/articles/penroses-theory-of-consciousness-supported-by-new-quantum-evidence-auid-3667",publishedAt:"2026-09-01",primary:true}]},
    {status:"reported",text:"The main objection: in 2000, physicist Max Tegmark calculated that quantum states in the warm brain would break down in a tiny fraction of a second, at least ten billion times faster than neurons fire, so thought should run on ordinary physics.",
      sources:[{name:"Tegmark paper (arXiv; Physical Review E, 2000)",url:"https://arxiv.org/abs/quant-ph/9907009",publishedAt:"1999-11-10",primary:true}]},
    {status:"reported",text:"Wiest's lab gave rats a drug that stabilizes microtubules, tiny protein tubes inside cells. Under the anesthetic isoflurane, they took on average 69 seconds longer to lose consciousness. The authors say this suggests the anesthetic acts on microtubules, as the Penrose model predicts.",
      sources:[{name:"eNeuro paper",url:"https://pmc.ncbi.nlm.nih.gov/articles/PMC11363512/",publishedAt:"2024-08-27",primary:true},{name:"Wellesley Magazine",url:"https://magazine.wellesley.edu/issues/summer-2025/joining-the-quantum-conversation",publishedAt:"2025-07-23"}]},
    {status:"unverified",text:"That the rat result supports a quantum mind. It shows microtubules matter to how this anesthetic works; it does not show that consciousness is quantum. We found no independent repeat of it; Wiest's own team is trying it in mice.",
      sources:[{name:"eNeuro paper",url:"https://pmc.ncbi.nlm.nih.gov/articles/PMC11363512/",publishedAt:"2024-08-27",primary:true},{name:"Wellesley Magazine",url:"https://magazine.wellesley.edu/issues/summer-2025/joining-the-quantum-conversation",publishedAt:"2025-07-23"}]},
    {status:"unverified",text:"Wiest's claim that stable quantum states are now seen at far higher temperatures than thought possible, and that this answers Tegmark. The experiments he relies on sit behind the essay's paywall, so we could not check them.",
      sources:[{name:"Institute of Art and Ideas",url:"https://iai.tv/articles/penroses-theory-of-consciousness-supported-by-new-quantum-evidence-auid-3667",publishedAt:"2026-09-01"}]},
  ],
  likePatterns:["%Penrose%","%quantum consciousness%","%Orch OR%","%microtubule%consciousness%","%consciousness%quantum%"],
  headline:new RegExp([String.raw`\bPenrose\b`,String.raw`\bquantum (?:consciousness|mind|brain)\b`,String.raw`\bOrch[- ]?OR\b`,String.raw`\bmicrotubules?\b.*\bconscious`,String.raw`\bconsciousness\b.*\bquantum\b`].join("|"),"i"),
  noise:/\s[-–—]\s(?:X|Twitter)$/i,
};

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
export const SPOTLIGHTS:readonly Spotlight[]=[KOREA_AI_FOR_ALL,CYBERCAB_FIRST_DELIVERY,NVIDIA_FRONTIER_MODELS,PENROSE_CONSCIOUSNESS,AI_EXPOSURE];

/** The spotlights shown as cards on the News desk, newest first; AI exposure lives on the Threat page. */
export const NEWS_SPOTLIGHTS:readonly Spotlight[]=[KOREA_AI_FOR_ALL,CYBERCAB_FIRST_DELIVERY,NVIDIA_FRONTIER_MODELS,PENROSE_CONSCIOUSNESS];

export const findSpotlight=(slug:string)=>SPOTLIGHTS.find((spotlight)=>spotlight.slug===slug);
