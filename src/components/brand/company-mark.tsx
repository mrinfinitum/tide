import {EntityAvatar,entityImage} from "@/components/frontier/entity-avatar";

/**
 * Company names as pages write them, mapped to the tracker's entity slugs, whose logos come from Wikimedia
 * Commons with their licenses (src/lib/frontier/entity-images.json). Presentation only: a name with no logo gets
 * a monogram, never a borrowed or guessed mark.
 */
const ALIASES:Record<string,string>={
  nvidia:"nvidia",openai:"openai",oracle:"oracle",microsoft:"microsoft",meta:"meta",anthropic:"anthropic",
  google:"google","google cloud":"google",alphabet:"google",
  amazon:"amazon","amazon web services":"amazon",aws:"amazon",
  apple:"apple",tesla:"tesla",xai:"xai",spacex:"spacex",coinbase:"coinbase",cloudflare:"cloudflare",
  alibaba:"alibaba",tencent:"tencent",bytedance:"bytedance",deepseek:"deepseek-co",mistral:"mistral",
  // Logo only: not a Tracker entity, fetched through LOGO_ONLY in scripts/fetch-entity-images.ts.
  intel:"intel",amd:"amd",coreweave:"coreweave",
};

/** The entity slug for a company name, or null when the site has no entity for it. */
export function companySlug(name:string):string|null{
  return ALIASES[name.trim().toLowerCase()]??null;
}

/** Slugs among these names that have an image, for EntityImageCredits. */
export function companyImageSlugs(names:readonly string[]):string[]{
  return [...new Set(names.map(companySlug).filter((slug):slug is string=>slug!==null&&Boolean(entityImage(slug))))];
}

/** A company's logo tile (or monogram), sized for a line of text. slug wins over name lookup when given. */
export function CompanyMark({name,slug,size="sm"}:{name:string;slug?:string;size?:"sm"|"md"}){
  return <EntityAvatar slug={slug??companySlug(name)??""} name={name} size={size}/>;
}
