import {describe,expect,it} from "vitest";
import {ENTITIES,matchEntities,trackEntities} from "./entities";

describe("matchEntities",()=>{
  it("finds companies, people and models",()=>{
    expect(matchEntities("Musk says xAI will ship Grok 5 before SpaceX IPO")).toEqual(["elon-musk","spacex","xai","grok"]);
    expect(matchEntities("Tesla and SpaceX will invest $16.8B to start building 'Terafab' chip factory in Texas")).toEqual(["spacex","tesla","terafab"]);
    expect(matchEntities("Elon Musk launches TERAFAB")).toEqual(["elon-musk","terafab"]);
    expect(matchEntities("Terawatt-scale fabs need power")).toEqual([]);
    expect(matchEntities("Bezos's Project Prometheus hires from Blue Origin")).toEqual(["jeff-bezos","blue-origin","project-prometheus"]);
    expect(matchEntities("Google demos Project Astra on Gemini")).toEqual(["google","gemini"]);
    expect(matchEntities("DeepSeek-R2 and Qwen top open-weight charts")).toEqual(["deepseek-co","deepseek","qwen"]);
  });
  it("is case-aware so ordinary words do not match",()=>{
    expect(matchEntities("A meta point about apple pie and a grok of the problem")).toEqual([]);
    expect(matchEntities("Kimi K2 launches")).toEqual(["kimi"]);
  });
  it("respects exclusions but keeps a real mention elsewhere",()=>{
    expect(matchEntities("Fires spread in the Amazon rainforest")).toEqual([]);
    expect(matchEntities("Optimus Prime toy recalled")).toEqual([]);
    expect(matchEntities("Amazon rainforest data centers: Amazon denies plan")).toEqual(["amazon"]);
    expect(matchEntities("Claude Monet exhibition")).toEqual([]);
  });
  it("matches the names added from the scout, and only the companies",()=>{
    expect(matchEntities("ByteDance, Alibaba And Tencent Turn To Intel For AI Chips")).toEqual(["alibaba","bytedance","tencent"]);
    expect(matchEntities("TikTok slashes hundreds of jobs in AI shift")).toEqual(["bytedance"]);
    expect(matchEntities("Attorneys general secure privacy terms in Character.AI sale")).toEqual(["character-ai"]);
    expect(matchEntities("Cloudflare reports a 3,000% jump in incident calls")).toEqual(["cloudflare"]);
    expect(matchEntities("Oracle weighs cutting 41,000 jobs amid its AI bet")).toEqual(["oracle"]);
    expect(matchEntities("The Oracle of Omaha's letter","Oracle Red Bull Racing wins","a price oracle for DeFi")).toEqual([]);
    expect(matchEntities("Meta Muses can now talk to each other")).toEqual(["meta","muse"]);
    expect(matchEntities("Have your Muse talk to my Muse")).toEqual(["muse"]);
    expect(matchEntities("Muse Charm Review: this AI gadget","Musk says","a muse for engineers")).toEqual(["elon-musk"]);
  });
  it("matches image, video and music models, under their own names or their labs'",()=>{
    expect(matchEntities("Google announces Lyria 4 music AI","Create images with Nano Banana 3")).toEqual(["google","gemini"]);
    expect(matchEntities("OpenAI's GPT Image 2 and DALL-E retire")).toEqual(["openai","chatgpt"]);
    expect(matchEntities("ByteDance's Seedance 3 tops video charts")).toEqual(["bytedance"]);
    expect(matchEntities("Udio and Sony seek more time in copyright lawsuit; Suno signs label deal")).toEqual(["suno","udio"]);
    expect(matchEntities("Runway Gen-5 and Kling 3 race Midjourney video")).toEqual(["midjourney","runway","kling"]);
    expect(matchEntities("Black Forest Labs ships FLUX.2; Stability AI updates Stable Diffusion","ElevenLabs voices")).toEqual(["stability-ai","black-forest-labs","elevenlabs"]);
    expect(matchEntities("Planes queue on the runway","Cash runway for startups","a flux of new users","imagen del día")).toEqual([]);
  });
  it("matches crypto and physical AI terms",()=>{
    expect(matchEntities("Stablecoin volume rises after GENIUS Act; Bitcoin flat")).toEqual(["bitcoin","stablecoins"]);
    expect(matchEntities("Waymo and Tesla robotaxi expand; Unitree humanoid sells out")).toEqual(["tesla","tesla-fsd","waymo","unitree","humanoids"]);
  });
  it("matches single stablecoins and counts each toward Stablecoins",()=>{
    expect(matchEntities("Tether mints $1B USDT")).toEqual(["stablecoins","tether"]);
    expect(matchEntities("Circle's USDC supply grows; PayPal USD and RLUSD follow")).toEqual(["stablecoins","usdc","pyusd","rlusd"]);
    expect(matchEntities("Ethena USDe shrinks")).toEqual(["stablecoins","usde"]);
    expect(matchEntities("A used car, USD rates and a circle of friends")).toEqual([]);
  });
  it("puts each child under a real parent in the same group",()=>{
    for(const entity of ENTITIES.filter((e)=>e.parent)){
      const parent=ENTITIES.find((e)=>e.slug===entity.parent);
      expect(parent?.group,`${entity.slug} → ${entity.parent}`).toBe(entity.group);
      expect(parent?.parent).toBeUndefined();
    }
  });
  it("uses unique slugs and points related links at real entities",()=>{
    const slugs=new Set(ENTITIES.map((entity)=>entity.slug));
    expect(slugs.size).toBe(ENTITIES.length);
    for(const entity of ENTITIES)for(const related of entity.related??[])expect(slugs.has(related),`${entity.slug} → ${related}`).toBe(true);
  });
});

describe("trackEntities",()=>{
  it("counts de-duplicated stories newest first",()=>{
    const story=(id:string,title:string,publishedAt:string)=>({id,url:`https://example.com/${id}`,title,sourceName:"Example",publishedAt});
    const result=trackEntities([
      story("1","Waymo expands to Denver - Reuters","2026-12-20T10:00:00Z"),
      story("2","Waymo expands to Denver - AP News","2026-12-20T11:00:00Z"),
      story("3","Waymo recalls software","2026-12-22T09:00:00Z"),
    ]);
    const waymo=result.find((item)=>item.entity.slug==="waymo")!;
    expect(waymo.count).toBe(2);
    expect(waymo.stories.map((item)=>item.id)).toEqual(["3","2"]);
  });
});

describe("topEntities", () => {
  it("ranks by story count, keeps definition order on ties and drops entities with no stories", async () => {
    const {topEntities, ENTITIES} = await import("./entities");
    const activity = ENTITIES.slice(0, 4).map((entity, i) => ({entity, count: [2, 0, 5, 2][i], stories: []}));
    expect(topEntities(activity, 5).map((a) => a.count)).toEqual([5, 2, 2]);
    expect(topEntities(activity, 5)[1].entity.slug).toBe(ENTITIES[0].slug);
    expect(topEntities(activity, 1)).toHaveLength(1);
  });
});

describe("groupMentionTotals", () => {
  it("sums mentions per group in the fixed group order, keeping empty groups at zero", async () => {
    const {groupMentionTotals, ENTITIES, ENTITY_GROUPS} = await import("./entities");
    const a = ENTITIES.find((e) => e.group === ENTITY_GROUPS[0].key)!;
    const b = ENTITIES.filter((e) => e.group === ENTITY_GROUPS[1].key).slice(0, 2);
    const activity = [{entity: a, count: 3, stories: []}, ...b.map((entity, i) => ({entity, count: i + 1, stories: []}))];
    const totals = groupMentionTotals(activity);
    expect(totals.map((t) => t.key)).toEqual(ENTITY_GROUPS.map((g) => g.key));
    expect(totals[0].total).toBe(3);
    expect(totals[1].total).toBe(b.length === 2 ? 3 : 1);
    expect(totals.slice(2).every((t) => t.total === 0)).toBe(true);
  });
});
