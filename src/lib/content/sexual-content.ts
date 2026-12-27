// One check for sexualized content, shared by the news desk, the 2045 feed and the entity galleries, so a story,
// post or picture kept off one part of the site is kept off all of them. Pure, with no imports, so the gallery
// generator script can use it too.
//
// Words are matched whole, case ignored. Grok's anime "companion" Ani is matched only next to Grok, xAI or the word
// companion, so the name alone stays usable.

const WORDS=[
  "cosplay","cosplayer","cosplayers","lingerie","bikini","bikinis","swimsuit","swimwear","underwear","topless",
  "nude","nudes","nudity","nudify","nudifying","undress","undressing","porn","porno","pornographic","pornography",
  "erotic","erotica","sexy","fetish","hentai","lolita","loli","waifu","nsfw","onlyfans",
];
const word=new RegExp(`\\b(${WORDS.join("|")})\\b`,"i");
const ani=/\bani\b/i;
const aniContext=/\b(grok|xai|companions?)\b/i;

/** True when any of the texts names sexualized content. */
export function isSexualizedContent(...texts:(string|null|undefined)[]):boolean{
  const all=texts.filter(Boolean).join(" \n ");
  if(!all)return false;
  return word.test(all)||(ani.test(all)&&aniContext.test(all));
}

/**
 * Galleries for products show the product itself. For these entities a picture qualifies only when its caption or
 * file name says it is a screenshot, the interface or the logo: not people dressed as it, nor pictures made with it.
 */
export const PRODUCT_ONLY_GALLERIES:Readonly<Record<string,RegExp>>={
  grok:/\b(screenshots?|captura|interface|logo|deepsearch)\b/i,
};

/** Whether a gallery picture may be shown on an entity's page. */
export function galleryImageAllowed(slug:string,image:{caption:string;file:string}):boolean{
  if(isSexualizedContent(image.caption,image.file))return false;
  const product=PRODUCT_ONLY_GALLERIES[slug];
  return !product||product.test(image.caption)||product.test(image.file);
}
