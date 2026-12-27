// Gallery images chosen by hand from each entity's stored Wikimedia Commons images, in the order shown. Only
// these appear on the Tracker: the profile script gathers images by name, which also brings in pictures of other
// people, unrelated buildings, logos, charts and AI-generated art. Each choice was checked by eye on 2026-12-27:
// it shows the entity itself (the person, the company's own sites or products, the model's own interface), and
// politically charged event photos, family photos and images whose caption does not match the picture were left out.
// Entities with no suitable stored image have no entry, and so no gallery. Values are file names in
// public/entities/gallery/.

export const GALLERY_CURATED_AT="2026-12-27";

export const CURATED_GALLERY:Record<string,readonly string[]>={
  "elon-musk":["elon-musk-62f86863c6.webp","elon-musk-3ceca926b3.webp","elon-musk-f8b232aa79.webp","elon-musk-8f198a2bcc.webp","elon-musk-2937cbe1fb.webp"],
  "jeff-bezos":["jeff-bezos-9a90bf8b70.webp","jeff-bezos-e13e496213.webp","jeff-bezos-0fb0952f7c.webp","jeff-bezos-1375f0677f.webp"],
  "mark-zuckerberg":["mark-zuckerberg-a4a786832e.webp","mark-zuckerberg-7f8647146e.webp","mark-zuckerberg-dc5dc9b54a.webp"],
  "sam-altman":["sam-altman-a9a2b3591a.webp","sam-altman-22c085a375.webp","sam-altman-ac84116650.webp","sam-altman-c55f1c51a9.webp"],
  "sundar-pichai":["sundar-pichai-adbbb59b08.webp","sundar-pichai-6416b18b96.webp","sundar-pichai-b619142185.webp","sundar-pichai-acf911aab5.webp"],
  "dario-amodei":["dario-amodei-6431caf8b8.webp","dario-amodei-16226660ee.webp","dario-amodei-bc7f048326.webp"],
  "jensen-huang":["jensen-huang-b386b9928c.webp","jensen-huang-467b4e5b4f.webp","jensen-huang-f717c2f6fc.webp"],
  "satya-nadella":["satya-nadella-2583092421.webp","satya-nadella-eb8500d973.webp","satya-nadella-d3a0d69d5a.webp","satya-nadella-02751994a5.webp","satya-nadella-db1e363189.webp"],
  "spacex":["spacex-8edab41b07.webp","spacex-8766cba87b.webp","spacex-b8224bd072.webp","spacex-6b4f96c315.webp","spacex-c5c96edb61.webp","spacex-c9c8b32502.webp"],
  "tesla":["tesla-828d0e19ea.webp","tesla-feaaec3371.webp","tesla-91fa98e641.webp","tesla-195ab67e39.webp","tesla-5d7ac33965.webp","tesla-6124bc2778.webp","tesla-b6c824d3c1.webp"],
  "nvidia":["nvidia-d713a5d5d5.webp","nvidia-91fdaa12f2.webp","nvidia-ce3fd5bc9d.webp","nvidia-671aaba523.webp","nvidia-cb64f2b17f.webp"],
  "microsoft":["microsoft-3312f7a926.webp","microsoft-c0e360c457.webp","microsoft-b60c4cce84.webp","microsoft-e9f99a17dc.webp","microsoft-24a4da26f5.webp"],
  "google":["google-667abdacd1.webp","google-616ba0bb18.webp","google-e221bf2338.webp","google-b5cc64f077.webp","google-c0998095c4.webp"],
  "amazon":["amazon-76a37a7af7.webp","amazon-f3e6552bf4.webp","amazon-e9034271a9.webp","amazon-e1eb11fbee.webp","amazon-bbe0e06be0.webp"],
  "apple":["apple-e74c1d560a.webp","apple-79f3da51ae.webp","apple-1865aef272.webp","apple-d9db03ff06.webp","apple-f28b6ddc70.webp","apple-3afc6f7ada.webp"],
  "meta":["meta-a0542f9c69.webp","meta-a1e63e23f1.webp","meta-e332191f01.webp","meta-4507fce8c7.webp","meta-b2aa4dc240.webp"],
  "openai":["openai-be91b28a03.webp","openai-2bd05d8372.webp","openai-f5fe838bf2.webp","openai-a7b4a62a88.webp"],
  "anthropic":["anthropic-80951d6c6e.webp","anthropic-157dd74975.webp"],
  "xai":["xai-a7e2819e83.webp"],
  "oracle":["oracle-28017ddf49.webp","oracle-d821dd945e.webp","oracle-8cbe60cb17.webp","oracle-2bc900a2da.webp","oracle-ee284f3378.webp"],
  "alibaba":["alibaba-000e553f3e.webp","alibaba-8a849338b2.webp","alibaba-aadd13ba1c.webp","alibaba-5c20524afd.webp","alibaba-15729fdfe3.webp"],
  "tencent":["tencent-3b58f79417.webp","tencent-b71a38689f.webp"],
  "cloudflare":["cloudflare-1f6b6337a7.webp","cloudflare-5e7f05726e.webp","cloudflare-3e0b317587.webp"],
  "character-ai":["character-ai-d71ed179e9.webp"],
  "blue-origin":["blue-origin-fff882c0db.webp","blue-origin-349de957e9.webp","blue-origin-093def4ea4.webp","blue-origin-688bbf66e8.webp","blue-origin-dd7861361a.webp"],
  "grok":["grok-ce7f6073e9.webp","grok-b8f22d357e.webp"],
  "claude":["claude-131d983f30.webp","claude-4dba26c200.webp"],
  "chatgpt":["chatgpt-1f3e94e22b.webp","chatgpt-37c42627f1.webp","chatgpt-831bf84327.webp"],
  "gemini":["gemini-c5399b1a98.webp"],
  "llama":["llama-c4a594bfb4.webp"],
  "deepseek":["deepseek-ac92ff45bc.webp","deepseek-a5546a8cf0.webp"],
  "mistral":["mistral-6decb82da3.webp","mistral-cd1d4072b3.webp"],
  "qwen":["qwen-4005adc83e.webp"],
  "stablecoins":["stablecoins-5a68caea46.webp"],
  "bitcoin":["bitcoin-b583a43947.webp","bitcoin-78622834f3.webp","bitcoin-f595eada5e.webp","bitcoin-e4fd740d1a.webp"],
  "ethereum":["ethereum-d8c5250b82.webp","ethereum-32cabefbfd.webp","ethereum-ba709ee8c8.webp"],
  "optimus":["optimus-bed30a5856.webp","optimus-0d413ca052.webp","optimus-b96173f4ae.webp","optimus-91cd5ca37e.webp","optimus-58e05f3f0e.webp"],
  "tesla-fsd":["tesla-fsd-7369d84bac.webp","tesla-fsd-1a79b175aa.webp","tesla-fsd-992b2ac577.webp","tesla-fsd-6ef4f350c3.webp"],
  "waymo":["waymo-2e2a5355aa.webp","waymo-8efdb08114.webp","waymo-69fb00e061.webp","waymo-4bfb504072.webp","waymo-fab5aa6a54.webp","waymo-ad6f72fee2.webp"],
  "boston-dynamics":["boston-dynamics-80fc5c1aef.webp","boston-dynamics-aee1eca2dc.webp","boston-dynamics-9ddb2b0bd3.webp"],
  "unitree":["unitree-e244d64830.webp","unitree-731be32349.webp","unitree-7fe9ca391c.webp","unitree-83a0873940.webp"],
  "humanoids":["humanoids-b9530b06d5.webp","humanoids-9faa1e13d3.webp","humanoids-0054152645.webp"],
  "holographic-displays":["holographic-displays-9ad7cd94b0.webp","holographic-displays-d23975a405.webp","holographic-displays-c23b095abd.webp","holographic-displays-075c093fa1.webp","holographic-displays-59b81c4dfc.webp"],
  "kardashev-scale":["kardashev-scale-008b4fd37a.webp","kardashev-scale-0e98ece683.webp","kardashev-scale-dff1766545.webp"],
  "oklo":["oklo-a516f35182.webp"],
  "helion":["helion-6a6c3c182c.webp"],
  "commonwealth-fusion":["commonwealth-fusion-fccaa267bd.webp","commonwealth-fusion-c9fec3ab6e.webp"],
  "terrapower":["terrapower-7e3326ed25.webp"],
  "nuscale":["nuscale-76910234ca.webp","nuscale-dde6610200.webp","nuscale-dfbceb134b.webp","nuscale-d8dc532555.webp"],
  "kairos-power":["kairos-power-1ec34a5359.webp"],
  "fervo":["fervo-593ddba925.webp","fervo-b8eb97d0cb.webp","fervo-6bf2a7d78a.webp"],
};
