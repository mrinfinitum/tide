// Scenes from 2045: AI-generated illustrations of real projects, imagined as they might look in 2045. Every scene
// names a project that exists today as a build, a plan or a published concept, with a source fetched on the
// retrieval date (and hashed where the page could be captured), and keeps the exact prompt and model that made it.
// The images are illustrations, never photographs of the real thing.

import {FORECASTS} from "./forecasts";

export const GALLERY_THEMES = ["cities", "compute", "energy", "robotics", "space", "everyday"] as const;
export type GalleryTheme = typeof GALLERY_THEMES[number];

export const GALLERY_THEME_LABELS: Record<GalleryTheme, string> = {
  cities: "Cities", compute: "Compute", energy: "Energy", robotics: "Robotics", space: "Space", everyday: "Everyday life",
};

/** How far along the real project was, as its source described it on the retrieval date. */
export const PROJECT_STATUSES = ["in-the-works", "planned", "concept"] as const;
export type ProjectStatus = typeof PROJECT_STATUSES[number];

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  "in-the-works": "In the works", planned: "Planned", concept: "Concept",
};

/** Same shape as the site's other external observations: who said it, when, when we fetched it, and a hash. */
export type GallerySource = {
  title: string;
  publisher: string;
  uri: string;
  /** Publication date as the source gives it (YYYY, YYYY-MM or YYYY-MM-DD), or null when the page is undated. */
  published: string | null;
  /** When Frontier Drift fetched the source. */
  retrieved_at: string;
  /** SHA-256 of the HTTP response body as retrieved, or null when the page refused an automated fetch. */
  content_hash: string | null;
};

export type GalleryProject = {
  /** The real project's name. */
  name: string;
  status: ProjectStatus;
  /** One or two sentences on what the sources actually say: the facts the illustration starts from. */
  note: string;
  /** The main source first; a second where it adds the current status or a design change. */
  sources: [GallerySource, ...GallerySource[]];
};

export type GalleryScene = {
  slug: string;
  title: string;
  caption: string;
  theme: GalleryTheme;
  src: string;
  width: number;
  height: number;
  prompt: string;
  /** Date the image was generated. */
  created: string;
  /** The tool and model that generated the image. */
  made: GalleryMaker;
  /** What was done to the image after generation (upscaling, retouching, a crop), when anything was. */
  edits?: string;
  project: GalleryProject;
  /** IDs of the forecasts on /horizon-2045 this project bears on, when the scene was made for one. */
  forecasts?: string[];
};

/** Which tool generated an image, and with which model, as shown on the scene's card. */
export type GalleryMaker = {tool: string; model: string};

export const MAGNIFIC: GalleryMaker = {tool: "Magnific image generator (credit-free mode)", model: "Google Nano Banana 2.1"};
/** The far-future restyle: Midjourney with --style raw and one style-reference image (--sref), kept in each prompt. */
export const MIDJOURNEY: GalleryMaker = {tool: "Midjourney", model: "Midjourney V9"};

// Adding a scene, from any tool (Midjourney renders included):
// 1. Pick a real project and cite it: a primary or reputable source, its published date, and the retrieval time
//    with the SHA-256 of the page (null only when the page refuses an automated fetch).
// 2. Keep the exact prompt, the tool and model in `made`, and any retouching or upscaling in `edits`.
// 3. Save the image as WebP in public/images/2045 and give its real width and height; the tests check both.

const FIRST_BATCH = "2026-12-24";
const SECOND_BATCH = "2026-12-25";
const THIRD_BATCH = "2026-12-28";
const MIDJOURNEY_BATCH = "2026-12-29";
const DECEMBER_30_BATCH = "2026-12-30";
const RETRIEVED = "2026-12-25T13:56:00Z";
const RETRIEVED_SECOND = "2026-12-26T00:25:00Z";
const RETRIEVED_THIRD = "2026-12-28T17:25:00Z";

const STYLE = "Realistic cinematic photography, muted graphite and teal palette";
const DAYLIGHT = "Photorealistic, surreal sense of scale, clean minimal composition";

// Ordered for the collage: wide, tall and square images alternate so the columns stay balanced.
export const GALLERY_SCENES: GalleryScene[] = [
  {slug: "desert-city", title: "Abu Dhabi's AI campus, fully grown", theme: "cities", src: "/images/2045/desert-city.webp", width: 1456, height: 816, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "Imagined at full size from a desert ridge: pale compute halls rising into one spire, solar fields to the horizon.",
    prompt: "telephoto photograph from a rocky desert ridge at dusk looking over Abu Dhabi, a colossal far-future AI campus rising at the edge of the ordinary city, vast seamless pale sand-coloured compute halls stepping up into one immense smooth spire, fields of solar panels stretching to the horizon, tiny highways and apartment blocks below for scale, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 16:9 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "UAE–US AI Campus, Abu Dhabi (including Stargate UAE)", status: "in-the-works",
      note: "Khazna Data Centers (G42) has finished the first two buildings, designed for the campus's first 200 MW, and begun commissioning them. Stargate UAE is a planned 1 GW cluster inside a campus planned for 5 GW.",
      sources: [{title: "UAE-US AI Campus: Construction of first 200MW completed, commissioning phase begins", publisher: "Khaleej Times", uri: "https://www.khaleejtimes.com/uae-us-ai-campus-construction-of-first-200mw-completed-commissioning-phase-begins", published: "2026-12-08", retrieved_at: RETRIEVED, content_hash: "088b6ced76ae7f6632564c5885ad8b66b021abdf7dd594d8e1a76657c43f31e0"}]}},
  {slug: "robot-caretaker", title: "The morning shop", theme: "robotics", src: "/images/2045/robot-caretaker.webp", width: 928, height: 1232, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "A home humanoid steps out of the corner shop at dawn with the groceries.",
    prompt: "documentary photograph of an ordinary corner shop on a quiet street at dawn, a sleek far-future home humanoid robot in soft grey fabric with a smooth faceless head stepping out of the door carrying a paper bag of groceries, wet pavement, a parked bicycle, the shopkeeper behind the window, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 3:4 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "NEO home humanoid (1X Technologies)", status: "in-the-works",
      note: "A home humanoid on sale for delivery in the US from 2026, built to fold laundry, tidy, fetch things and keep grocery lists. Tasks it cannot yet do are guided remotely by a 1X operator.",
      sources: [{title: "1X NEO Home Robot", publisher: "1X Technologies", uri: "https://1x.tech/discover/neo-home-robot", published: "2025-10-28", retrieved_at: RETRIEVED, content_hash: "b8e3b6c5083bf6330509cf43c0d059a462a33c14babc923e45a5a9c591c62d19"}]}},
  {slug: "energy-island", title: "An island built for power", theme: "energy", src: "/images/2045/energy-island.webp", width: 1024, height: 1024, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "A ring of white caisson halls far out in the North Sea, wind turbines all around.",
    prompt: "telephoto photograph from a rocky shoreline, far out in the grey North Sea an artificial energy island far larger than any real one, a colossal ring of smooth white concrete caissons with seamless high-voltage halls rising from it, thick cables running into the sea, rows of giant offshore wind turbines fading into haze for scale, a small ferry passing, overcast sky, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 1:1 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "Princess Elisabeth Island (Elia)", status: "in-the-works",
      note: "A six-hectare artificial island 45 km off the Belgian coast, walled by 23 concrete caissons now filled with sand, to collect power from offshore wind farms. Electrical equipment is due from 2029 to 2031; part of the high-voltage design is being reworked after costs rose.",
      sources: [
        {title: "Sand fill completed at Belgium's Princess Elisabeth Island", publisher: "Baird Maritime", uri: "https://www.bairdmaritime.com/offshore/exploration-development/offshore-construction/princess-elisabeth-island-sand-fill", published: "2026-12-15", retrieved_at: RETRIEVED, content_hash: "f23498c8a589114a1adf4314b2b379c2a16ba38b9b3281712acf04fe0585004b"},
        {title: "Belgium to develop alternative concepts for energy island as HVDC costs soar", publisher: "Riviera Maritime Media", uri: "https://www.rivieramm.com/news-content-hub/belgium-to-develop-alternative-concepts-for-energy-island-as-hvdc-costs-soar-85106", published: "2025-06-06", retrieved_at: RETRIEVED, content_hash: "d140249bc7bb37d42ec90370aba1b009349667900766407cf60a19ff4799b6d1"},
      ]}},
  {slug: "compute-hall", title: "Inside a compute hall", theme: "compute", src: "/images/2045/compute-hall.webp", width: 1456, height: 816, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "Liquid-cooled racks in rows too long to see the end of, one technician for scale.",
    prompt: "documentary photograph inside a colossal far-future AI compute hall on the Texas plains, endless rows of smooth white server racks fed by clear liquid-cooling pipes receding for hundreds of metres, a single technician tiny in the aisle, cool daylight from high clerestory windows, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 16:9 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "Crusoe AI data center campus, Abilene, Texas", status: "in-the-works",
      note: "Eight buildings, about 4 million square feet and 1.2 GW, cooled by direct-to-chip liquid cooling in a closed loop that recirculates water instead of evaporating it.",
      sources: [{title: "Crusoe expands AI data center campus in Abilene to 1.2 gigawatts", publisher: "Crusoe", uri: "https://www.crusoe.ai/resources/newsroom/crusoe-expands-ai-data-center-campus-in-abilene-to-1-2-gigawatts", published: "2025-03-18", retrieved_at: RETRIEVED, content_hash: "ed2e334afd15e6144522cb7fc7a1f17243700bca9ff64bbbe1a318148919400d"}]}},
  {slug: "green-steel", title: "Steel made with hydrogen", theme: "energy", src: "/images/2045/green-steel.webp", width: 960, height: 1200, created: DECEMBER_30_BATCH, made: MIDJOURNEY,
    caption: "A hydrogen steel plant in the Lapland forest at blue hour, an ore train passing below.",
    prompt: "telephoto photograph across a snowy pine forest in Swedish Lapland at blue hour in winter, a green steel plant of 2045: long low pale halls, a tall clean hydrogen tower with a thin plume of white steam, rows of electrolyser buildings glowing warm, an electric freight train of ore wagons crossing in the foreground, quiet documentary photograph --ar 4:5 --v 9 --raw --no text, logos, signs, letters",
    project: {name: "Stegra green steel plant, Boden (Sweden)", status: "in-the-works",
      note: "A steel plant under construction in Boden, northern Sweden, where a 690 MW electrolyser will make hydrogen to replace coal in turning iron ore into iron. Stegra expects 2.5 million tonnes of steel a year at first; in April 2026, after rising costs and delays, it raised €1.4 billion to finish building and commissioning it.",
      sources: [
        {title: "Stegra lands funding to complete world’s first major green-steel mill", publisher: "Canary Media", uri: "https://www.canarymedia.com/articles/green-steel/stegra-funding-complete-mill", published: "2026-04-14", retrieved_at: "2026-12-31T05:41:04Z", content_hash: "6178c094f51608a40159b4d0869b7a8216fdf68e0ea9587009a4c316198264c3"},
        {title: "STEGRA: welcoming a new era of green steel production", publisher: "European Climate, Infrastructure and Environment Executive Agency (CINEA)", uri: "https://cinea.ec.europa.eu/featured-projects/stegra-welcoming-new-era-green-steel-production_en", published: null, retrieved_at: "2026-12-31T05:41:03Z", content_hash: "c492fbe0450257aa1c15b06e0c332ca07f19cbff24d03f2e785e3d94eb035792"},
      ]}},
  {slug: "moon-base", title: "A base at the lunar south pole", theme: "space", src: "/images/2045/moon-base.webp", width: 928, height: 1232, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "White habitat modules on a ridge at the lunar south pole, a rover and two astronauts below.",
    prompt: "telephoto photograph from a crater rim at the lunar south pole, a far-future lunar outpost of smooth white habitat modules and a compact fission reactor on a distant ridge, long low sunlight raking across grey regolith, deep black shadows, a rover and two tiny astronauts for scale, Earth low on the black horizon, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 3:4 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "Moon Base (NASA, with international partners)", status: "planned",
      note: "NASA plans a permanent outpost near the lunar south pole in three phases: robotic missions first, then power and logistics from 2029 including a 20 kW fission reactor, then a crewed outpost from 2032 with an Italian-built habitation module and rovers.",
      sources: [{title: "Moon Base Phases", publisher: "NASA", uri: "https://www.nasa.gov/moonbase-phases/", published: null, retrieved_at: RETRIEVED, content_hash: "da99414813586ca0f9c9ff723efaf9ff5881972e4737a94cb109c1fa53f9e8d1"}]}},
  {slug: "microgrid", title: "A neighborhood that is its own power plant", theme: "energy", src: "/images/2045/microgrid.webp", width: 1024, height: 1024, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "A suburb at dusk where every roof is a solar array and every home holds a battery.",
    prompt: "telephoto photograph from a hill over an ordinary Adelaide suburb at dusk, every roof of the modest single-storey homes covered in sleek dark solar tiles, a small glowing home battery beside each door, quiet streets, gum trees, a few warm windows, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 1:1 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "South Australia's Virtual Power Plant", status: "in-the-works",
      note: "Rooftop solar and home batteries on public-housing homes, operated together as one power plant. Tenants of more than 6,500 homes take part; AGL now develops it with the state government.",
      sources: [{title: "South Australia's Virtual Power Plant", publisher: "Department for Energy and Mining, Government of South Australia", uri: "https://energymining.sa.gov.au/consumers/solar-and-batteries/south-australias-virtual-power-plant", published: null, retrieved_at: RETRIEVED, content_hash: "80e255667eb863cc217c55ed903c4c4ae9091efe60d6a9e7531c29d978f21fc3"}]}},
  {slug: "floating-city", title: "A city that floats", theme: "cities", src: "/images/2045/floating-city.webp", width: 1456, height: 816, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "Linked floating platforms in Busan's harbour, the real city's cranes and towers behind.",
    prompt: "telephoto photograph from a coastal hillside in Busan at dusk, a vast far-future floating city of linked hexagonal platforms in the harbour, low seamless white buildings with gardens and walkways, slender bridges joining it to the shore, container cranes and apartment towers of the real city behind, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 16:9 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "OCEANIX Busan", status: "concept",
      note: "A prototype floating city designed for Busan: three linked platforms on 6.3 hectares for about 12,000 residents and visitors, joined to land by bridges and able to grow past 20 platforms. In 2024 Busan officials said it had stalled at the concept stage.",
      sources: [
        {title: "UN-Habitat and partners unveil OCEANIX Busan, the world's first prototype floating city", publisher: "UN-Habitat", uri: "https://unhabitat.org/news/27-apr-2022/un-habitat-and-partners-unveil-oceanix-busan-the-worlds-first-prototype-floating", published: "2022-04-27", retrieved_at: RETRIEVED, content_hash: "5742745ce6e433e4b46035d2b15325d29103d6c3ca06215baa9125c1287476f9"},
        {title: "Busan North Port's world-first floating city project loses momentum after failed Expo bid (in Korean)", publisher: "Newsis", uri: "https://www.newsis.com/view/NISX20241126_0002972969", published: "2024-11-26", retrieved_at: RETRIEVED, content_hash: "de218a003d21d2df20fa009ff320c9598ecf2705a93a917974e924e0d33fdc05"},
      ]}},
  {slug: "fusion-hall", title: "A fusion plant at work", theme: "energy", src: "/images/2045/fusion-hall.webp", width: 928, height: 1232, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "The tokamak as a ring many storeys tall, two engineers on the floor beneath it.",
    prompt: "documentary photograph inside the colossal assembly hall of a far-future fusion power plant in southern France, the giant tokamak a smooth ring of brushed steel and white ceramic many storeys tall wrapped in cables and cryogenic lines, two engineers tiny on a gantry, cool light, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 3:4 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "ITER", status: "in-the-works",
      note: "A tokamak under construction in southern France, aiming for 500 MW of fusion power from 50 MW of heating. The 2024 baseline starts research operation in 2034 and deuterium–tritium operation in 2039.",
      sources: [
        {title: "Press Conference Summary: Summary of Presentation by Pietro Barabaschi, ITER Director-General", publisher: "ITER Organization", uri: "https://iter.org/sites/default/files/media/2024-07/baseline_press_conference_summary_july-2024_b.pdf", published: "2024-07-03", retrieved_at: RETRIEVED, content_hash: "9bcb8cb3350d7c2dfae40f8a1e1573ea1db2f69b75a8084208599ae4f1a4795c"},
        {title: "37th ITER Council press release", publisher: "ITER Organization", uri: "https://www.iter.org/sites/default/files/media/2025-11/ic-37_press_release_final.pdf", published: "2025-11-20", retrieved_at: RETRIEVED, content_hash: "58df675baef8314477a0a47fbcf1f3d088015da74315fc2dfb22b2bc4c2c1103"},
      ]}},
  {slug: "andes-observatory", title: "Rubin, watching the sky", theme: "space", src: "/images/2045/andes-observatory.webp", width: 960, height: 1200, created: DECEMBER_30_BATCH, made: MIDJOURNEY,
    caption: "Rubin's dome open at dusk on a Chilean ridge, with a ring of new domes imagined beside it.",
    prompt: "telephoto photograph at dusk of a high Andean ridge in Chile, the Vera Rubin Observatory dome open on the summit with a new ring of smaller white telescope domes beside it in 2045, last orange light on the mountains below a deep violet sky, thin clouds filling the valleys, documentary photograph --ar 4:5 --v 9 --raw --no text, logos, signs, letters",
    project: {name: "NSF–DOE Vera C. Rubin Observatory, Cerro Pachón (Chile)", status: "in-the-works",
      note: "From a mountaintop in Chile, Rubin began its ten-year Legacy Survey of Space and Time on 30 June 2026. The extra domes in the picture are invented; the observatory has announced no such expansion.",
      sources: [
        {title: "Action! NSF–DOE Vera C. Rubin Observatory Begins Capturing the Greatest Cosmic Movie Ever Made", publisher: "Rubin Observatory", uri: "https://rubinobservatory.org/news/action-rubin-lsst-begins", published: "2026-06-30", retrieved_at: "2026-12-31T05:41:07Z", content_hash: "0fb4d14f145cece741cbb396f1ce634e8ceaeafefc124abd0cdaeb510fb73738"},
      ]}},
  {slug: "autonomous-tractor", title: "Tilling with no one in the cab", theme: "robotics", src: "/images/2045/autonomous-tractor.webp", width: 1024, height: 1024, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "A driverless tractor tilling at dawn, its cab empty, the farm far behind.",
    prompt: "telephoto photograph across flat Midwest farmland at dawn, a far-future driverless tractor with sleek dark bodywork and small camera pods, its cab empty, tilling a vast field with a line of dust behind it, a farmhouse and grain silos small in the distance, low mist, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 1:1 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "John Deere second-generation autonomy (autonomous 9RX tractor)", status: "planned",
      note: "Deere showed a driverless 9RX tillage tractor at CES 2025 with 16 cameras in pods for a 360-degree view, so the farmer can leave it working. The kit is to come factory-fitted or as a retrofit for some existing machines.",
      sources: [{title: "John Deere Reveals New Autonomous Machines and Technology at CES 2025", publisher: "Deere & Company", uri: "https://www.deere.com/en-us/john-deere-news/autonomous-9rx", published: "2025-01-06", retrieved_at: RETRIEVED, content_hash: "88da5c99908b93634487204ed0790c809d12de9b2b9fd1deb64702054425eb68"}]}},
  {slug: "orbit", title: "The night side, from orbit", theme: "space", src: "/images/2045/orbit.webp", width: 1456, height: 816, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "Sheets of solar power satellites catching the sun above the night side of the Earth.",
    prompt: "photograph from low Earth orbit over the night side of Earth, a far-future constellation of vast thin square solar power satellites unfolded like sheets of foil catching the first sunlight, city lights scattered in the darkness far below, the thin blue line of the atmosphere at the horizon, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 16:9 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "Caltech Space Solar Power Project", status: "concept",
      note: "Caltech's 2023 demonstrator beamed power wirelessly in orbit and to a receiver on Earth. The full system, a constellation of modular spacecraft beaming solar power down as microwaves, is still a design.",
      sources: [{title: "In a First, Caltech's Space Solar Power Demonstrator Wirelessly Transmits Power in Space", publisher: "Caltech", uri: "https://www.caltech.edu/about/news/in-a-first-caltechs-space-solar-power-demonstrator-wirelessly-transmits-power-in-space", published: "2023-06-01", retrieved_at: RETRIEVED, content_hash: "b69d3f0d791228eab687a4181da59dd7fd280bf28ae4a134236790e296c3dd38"}]}},
  {slug: "seabed-datacenter", title: "Servers on the seabed", theme: "compute", src: "/images/2045/seabed-datacenter.webp", width: 928, height: 1232, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "Rows of sealed server capsules on the seabed, a diver among them.",
    prompt: "underwater documentary photograph on the seabed off Shanghai, a far-future data centre of smooth white sealed capsules lying in rows, thick subsea power cables running up toward the surface where offshore wind turbines are faintly visible, murky green-grey water, a diver tiny for scale, soft shafts of light, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 3:4 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "Shanghai Lingang undersea data center demonstration project", status: "in-the-works",
      note: "Operating since May 2026 about 10 km off Shanghai, powered directly by an offshore wind farm through subsea cables and cooled by seawater; planned capacity 24 MW.",
      sources: [{title: "Waves with world's first wind power undersea data center", publisher: "Shanghai Municipal People's Government (from China Daily)", uri: "https://english.shanghai.gov.cn/en-Latest-WhatsNew/20260601/89a94ac072f842eeacf82fcf0cce8261.html", published: "2026-06-01", retrieved_at: RETRIEVED, content_hash: "603edca8b49c56d9dbf80cc76e50baef3e20f65b438a36a070b327c47c4e71ce"}]}},
  {slug: "robotaxi-kerb", title: "No one at the wheel", theme: "everyday", src: "/images/2045/robotaxi-kerb.webp", width: 1024, height: 1024, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "A driverless car waits at the kerb on a wet evening street.",
    prompt: "telephoto photograph down an ordinary American city street at dusk, a sleek far-future driverless car with a small roof sensor dome waiting at the kerb, the driver seat empty, a passenger opening the rear door, shop lights, light rain, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 1:1 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "Waymo driverless ride-hailing", status: "in-the-works",
      note: "Waymo went from 5 to 15 US cities with commercial driverless service in 2026, added more than 1,200 square miles of operating area and now serves six major airports.",
      sources: [{title: "From 5 cities to 15: How Waymo scaled in 2026", publisher: "Waymo", uri: "https://waymo.com/blog/2026/12/2026-year-in-review/", published: "2026-12-22", retrieved_at: RETRIEVED, content_hash: "a5ad39d91cb734ed8a0208c62fab1031284050b16a6e770cbb6dc2053f5920f0"}]}},
  {slug: "floating-solar", title: "Solar that floats", theme: "energy", src: "/images/2045/floating-solar.webp", width: 960, height: 1200, created: DECEMBER_30_BATCH, made: MIDJOURNEY,
    caption: "Floating solar islands follow the shoreline of a misty reservoir; a fishing boat slips down the channel.",
    prompt: "aerial telephoto photograph of a vast floating solar farm covering a misty tropical reservoir in West Java in 2045, dark blue islands of panels following the shoreline, a small wooden fishing boat in a channel of open water, green terraced hills fading into haze, overcast morning, documentary photograph --ar 4:5 --v 9 --raw --no text, logos, signs, letters",
    project: {name: "Cirata floating solar plant (Masdar and PLN), West Java", status: "in-the-works",
      note: "A 145 MW floating solar plant on the Cirata Reservoir in West Java, operating since 2023 and supplying enough power for about 50,000 homes. In April 2025 Masdar and PLN agreed to expand it to a total of 500 MW.",
      sources: [
        {title: "Cirata solar plant on track, gaining global attention: UAE's Masdar", publisher: "ANTARA News", uri: "https://mataram.antaranews.com/berita/520765/cirata-solar-plant-on-track-gaining-global-attention-uaes-masdar", published: "2026-01-14", retrieved_at: "2026-12-31T05:42:23Z", content_hash: "f296300a8ffed98018d575046d56f1ad69e6118805c1bab2a08609c1c5043d3c"},
        {title: "Masdar, PLN NP in deal to expand Cirata floating solar plant in Indonesia by 500MW", publisher: "Gulf News", uri: "https://gulfnews.com/business/energy/masdar-pln-np-in-deal-to-expand-cirata-floating-solar-plant-in-indonesia-by-500mw-1.98348058", published: "2023-09-26", retrieved_at: "2026-12-31T05:41:11Z", content_hash: "3ea64e6171f060cbe72436b7ad8dde181e139e9fb151614f7f3ddc01399e235f"},
      ]}},
  {slug: "ring-city", title: "A planned city in the desert", theme: "cities", src: "/images/2045/ring-city.webp", width: 1456, height: 816, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "One tall tower and rings of green districts, built from nothing in the desert.",
    prompt: "telephoto photograph from a high desert ridge in the American West at dusk, a colossal far-future planned city rising out of empty desert, one immense slender central tower surrounded by rings of low green terraced districts, solar fields and a single highway leading in, distant mountains, dusty air, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 16:9 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "Telosa", status: "concept",
      note: "A proposed new US city for 1 million people within 10–20 years and 5 million within 40, on land held by an endowment. It has no site yet: the project says it is still scouting.",
      sources: [{title: "Telosa", publisher: "City of Telosa", uri: "https://cityoftelosa.com/", published: null, retrieved_at: RETRIEVED, content_hash: "49e0e8c997f756f150c6b5b35e9525b9b25d0968359c06f0ab5c85dc55d81bf5"}]}},
  {slug: "drone-delivery", title: "The parcel comes down on a line", theme: "everyday", src: "/images/2045/drone-delivery.webp", width: 928, height: 1232, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "A small drone lowers a parcel on a line into a backyard.",
    prompt: "documentary photograph of a suburban backyard in Texas on an overcast afternoon, a small light delivery drone about the size of a bird hovering high above the roofline lowering a small cardboard parcel on a long thin line to the lawn, a family watching from the porch, neighbouring houses and trees, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 3:4 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "Wing drone delivery from Walmart stores", status: "in-the-works",
      note: "Wing flies light drones from Walmart stores, carrying up to five pounds at up to 60 mph, and is expanding toward more than 270 stores, adding Denver and Seattle in 2027.",
      sources: [{title: "Wing and Walmart name new metros to expand the nation's largest drone delivery network", publisher: "Wing", uri: "https://wing.com/news/wing-walmart-new-metros-nations-largest-drone-delivery-network", published: "2026-10-05", retrieved_at: RETRIEVED, content_hash: "80838534941f377f6180aec31c5291ed388b2f75eae91617ead5057ba91a983f"}]}},
  {slug: "robot-floor", title: "Where the humanoids are made", theme: "robotics", src: "/images/2045/robot-floor.webp", width: 1456, height: 816, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "Humanoids standing in rows down a production line, robot arms finishing them.",
    prompt: "documentary photograph inside a vast far-future humanoid robot factory, long production lines of identical white humanoid robots standing in rows while robotic arms assemble them, receding far into the distance, a single engineer tiny in the aisle, high windows with cool light, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 16:9 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "BotQ humanoid robot factory (Figure AI)", status: "in-the-works",
      note: "Figure's first production line is built to make up to 12,000 humanoids a year, with a supply chain it says can scale to 100,000 robots in four years.",
      sources: [{title: "BotQ: A High-Volume Manufacturing Facility for Humanoid Robots", publisher: "Figure AI", uri: "https://figure.ai/news/botq", published: "2025-03-15", retrieved_at: RETRIEVED, content_hash: "651f723bd4d55c91bf423efe60037394ed98e342f411bec93d91cea03667f887"}]}},
  {slug: "maglev-hall", title: "The morning train", theme: "everyday", src: "/images/2045/maglev-hall.webp", width: 928, height: 1232, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "A maglev leaves a mountain tunnel onto a guideway over rice fields.",
    prompt: "telephoto photograph from a hillside over the Japanese countryside in the morning, a far-future white superconducting maglev train emerging from a mountain tunnel onto a long elevated guideway over rice fields and a small town, mist lying in the valleys, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 3:4 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "Chuo Shinkansen (JR Central)", status: "in-the-works",
      note: "A superconducting maglev line from Tokyo to Nagoya and later Osaka, about 438 km at up to 505 km/h. It is under construction but late: there is no official opening year, and 2036 is the earliest date being discussed.",
      sources: [
        {title: "Can Japan's Maglev Line Project Stay on Track for 2036?", publisher: "Nippon.com", uri: "https://www.nippon.com/en/japan-data/h02838/", published: "2026-07-30", retrieved_at: RETRIEVED, content_hash: "f002129f0fb062dd0cc630a9b6e7f05ef39f9ecfd22b3a0465676c7710dac79f"},
        {title: "Notice Concerning Total Construction Costs for the Chuo Shinkansen Section between Shinagawa and Nagoya", publisher: "Central Japan Railway Company", uri: "https://global.jr-central.co.jp/en/news/_pdf/2025/0008.pdf", published: "2025-10-29", retrieved_at: RETRIEVED, content_hash: "9215d3fc0f5454fa21109541529c956869b4729e06f55ddf6d60fcece2b7e7ff"},
      ]}},
  {slug: "vineyard-solar", title: "Shade for the vines", theme: "everyday", src: "/images/2045/vineyard-solar.webp", width: 960, height: 1200, created: DECEMBER_30_BATCH, made: MIDJOURNEY,
    caption: "Grape pickers at work under solar panels raised high over the vines.",
    prompt: "photograph of a vineyard in the south of France in late summer 2045, rows of vines under slim solar panels raised high on tall poles, sunlight falling through in stripes, two workers harvesting grapes into crates, cypress trees and dry hills behind, soft afternoon light, documentary photograph --ar 4:5 --v 9 --raw --no text, logos, signs, letters",
    project: {name: "Sun'Agri dynamic agrivoltaics in French vineyards", status: "in-the-works",
      note: "Sun'Agri, a French company, mounts solar panels high over crops and tilts them through the day to shade vines from heat and drought. In one early pilot, 280 panels set 4.2 m above grenache vines covered 600 m² and were moved in real time by the company's software.",
      sources: [
        {title: "A good year for solar: Agrivoltaics in vineyards", publisher: "pv magazine", uri: "https://www.pv-magazine.com/2020/03/31/a-good-year-for-solar-agrivoltaics-in-vineyards/", published: "2020-03-31", retrieved_at: "2026-12-31T05:41:13Z", content_hash: "f2f959402d44497062a724e55874fff1f345fa09e9fb1ef14e62d23100a80dc3"},
        {title: "Sun'Agri, pionnier de l'agrivoltaïsme au service des cultures", publisher: "Sun'Agri", uri: "https://sunagri.fr/en/", published: null, retrieved_at: "2026-12-31T05:41:13Z", content_hash: "1db15cf5835fd8e728c31b357b8201411dd23b46e1a965b7470ed913e3686e38"},
      ]}},
  {slug: "desert-compute", title: "Compute with its own power plant", theme: "energy", src: "/images/2045/desert-compute.webp", width: 1456, height: 816, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "Dark compute halls beside their own power plant on the Texas plains, solar fields around them.",
    prompt: "telephoto photograph across the flat Texas plains at dusk, a colossal far-future data centre campus beside its own power plant, seamless dark compute halls and tall turbine stacks with a thin plume, fields of solar panels and wind turbines stretching away, a farm road and a pickup truck tiny in the foreground, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 16:9 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "Intersect co-located data center and power parks (Alphabet)", status: "in-the-works",
      note: "Intersect, part of Alphabet since March 2026, builds data centers next to their own dedicated gas and renewable generation. At its first announced site with Google, in Haskell County, Texas, the solar and battery storage began running in June 2026; the data center was still under construction in October 2026.",
      sources: [
        {title: "Alphabet Announces Agreement to Acquire Intersect to Advance U.S. Energy Innovation", publisher: "Alphabet Investor Relations", uri: "https://abc.xyz/investor/news/news-details/2025/Alphabet-Announces-Agreement-to-Acquire-Intersect-to-Advance-U-S--Energy-Innovation-2025-DVIuVDM9wW/", published: "2025-12-22", retrieved_at: RETRIEVED, content_hash: null},
        {title: "Alphabet Completes $4.75 Billion Acquisition of Intersect Power", publisher: "Cleary Gottlieb", uri: "https://www.clearygottlieb.com/news-and-insights/news-listing/alphabet-completes-4-75-billion-acquisition-of-intersect-power", published: "2026-03-12", retrieved_at: "2027-01-02T04:21:57Z", content_hash: "e86132fb7154ca1b592c1d97a6995509d77e75ec894a5d19d3c0f52dd934e79f"},
        {title: "Quantum", publisher: "Intersect", uri: "https://www.intersect.com/portfolio/quantum", published: null, retrieved_at: "2027-01-02T04:22:11Z", content_hash: "182611e9cfbeb6dfb70d96298a4d187f02d145f25855afcf51aee354bc8c02aa"},
        {title: "Google data centers reshape rural life in Haskell County TX", publisher: "The Dallas Morning News", uri: "https://www.dallasnews.com/business/energy/article/google-data-centers-haskell-county-texas-22470393.php", published: "2026-11-19", retrieved_at: "2027-01-02T04:22:11Z", content_hash: "2c87b9282726c29852e19d2770fc617e610020fe560e8a6997ff468d630d4e44"},
      ]}},
  {slug: "photonic-chip", title: "Light instead of electrons", theme: "compute", src: "/images/2045/photonic-chip.webp", width: 1456, height: 816, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "A switch chip ringed by optical fibres: light where electrons used to be.",
    prompt: "macro documentary photograph of a far-future photonic network switch on a circuit board, a dark silicon package ringed by hair-thin optical fibres glowing faint white where light enters, a gloved fingertip at the edge for scale, shallow depth of field, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 16:9 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "NVIDIA Spectrum-X and Quantum-X Photonics", status: "in-the-works",
      note: "Network switches with the optics packaged next to the switch chip instead of in plug-in transceivers. NVIDIA says Spectrum-X Photonics is in full production.",
      sources: [{title: "NVIDIA Silicon Photonics", publisher: "NVIDIA", uri: "https://www.nvidia.com/en-us/networking/products/silicon-photonics/", published: null, retrieved_at: RETRIEVED, content_hash: "66bdf865be86ca7770765315873077f3c661b3a261660e95acfeabbdbe51f1ec"}]}},
  {slug: "arctic-datacenter", title: "Cooling with the cold", theme: "compute", src: "/images/2045/arctic-datacenter.webp", width: 1456, height: 816, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "A dark monolith in the mountain above a fjord town, venting steam into the cold.",
    prompt: "telephoto photograph from a snowy mountainside at polar night above a Norwegian fjord town, a colossal far-future data center built into the opposite mountain, one seamless smooth dark monolith many times taller than the town, soft steam rising from long vents along its face, faint green aurora, tiny lit houses, a harbour and a road along the fjord for scale, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 16:9 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "Nscale Narvik campus (announced as Stargate Norway)", status: "in-the-works",
      note: "Announced in 2025 near Narvik as 230 MW rising to 520 MW, on hydropower with closed-loop liquid cooling. In 2026 the venture was folded into Nscale, which plans to rent the capacity to Microsoft from 2027.",
      sources: [
        {title: "Introducing Stargate Norway", publisher: "OpenAI", uri: "https://openai.com/index/introducing-stargate-norway", published: "2025-07-31", retrieved_at: RETRIEVED, content_hash: "ed89bf98e6e4f0b517fce44301a479b4176f5acbdf2f19e30e5180c32c13f4c0"},
        {title: "Has another OpenAI Stargate project hit the rocks?", publisher: "ITPro", uri: "https://www.itpro.com/uk/infrastructure/has-another-openai-stargate-project-hit-the-rocks", published: "2026-04-15", retrieved_at: RETRIEVED, content_hash: "50dacbc60cf52bcd92a5ef47ad3951a3db5efc5cd399b8be366777767d4d64a7"},
      ]}},
  {slug: "tech-campus", title: "A campus with its own star", theme: "energy", src: "/images/2045/tech-campus.webp", width: 1456, height: 816, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "A domed fusion plant by a river in Virginia, steam rising, farmland around it.",
    prompt: "telephoto photograph from a wooded hillside in Virginia at dusk, a far-future fusion power plant beside a river, a smooth white domed reactor hall and low seamless buildings, a soft plume of steam, transmission lines running toward a data centre campus beyond, ordinary farmland and trees, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 16:9 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "ARC fusion power plant (Commonwealth Fusion Systems), with Google offtake", status: "planned",
      note: "CFS plans its first ARC plant in Chesterfield County, Virginia, to put about 400 MW on the grid in the early 2030s. Google agreed to buy 200 MW of it. Fusion electricity has not yet been shown anywhere.",
      sources: [
        {title: "ARC: Putting fusion energy on the grid", publisher: "Commonwealth Fusion Systems", uri: "https://cfs.energy/technology/arc", published: null, retrieved_at: RETRIEVED, content_hash: "b37c5cb0c6084a731759ae85f92b3aa8c06e136c32806cf387f940deea93e173"},
        {title: "Our latest bet on a fusion-powered future", publisher: "Google", uri: "https://blog.google/outreach-initiatives/sustainability/our-latest-bet-on-a-fusion-powered-future/", published: "2025-06-30", retrieved_at: RETRIEVED, content_hash: "2853aca18c83b771015a754198eeeb8d72bdc087edc577e0f6c223552e9dcc96"},
      ]}},
  {slug: "battery-park", title: "Sunset, stored", theme: "energy", src: "/images/2045/battery-park.webp", width: 960, height: 1200, created: DECEMBER_30_BATCH, made: MIDJOURNEY,
    caption: "Rows of battery containers in the Nevada desert at sunset, power lines running off into the dust.",
    prompt: "telephoto photograph across a desert plain in Nevada at sunset in 2045, a grid battery park of hundreds of white storage containers in long precise rows, a substation with tall transmission towers, bare mountains in haze, warm dust in the air, documentary photograph --ar 4:5 --v 9 --raw --no text, logos, signs, letters",
    project: {name: "Gemini Solar + Storage (Primergy and Quinbrook), Clark County, Nevada", status: "in-the-works",
      note: "1.8 million solar panels (690 MW AC) on federal land in Clark County, paired with 380 MW of four-hour battery storage, about 1,400 MWh for after sunset. Fully online since July 2024, it can supply about 10% of Nevada's peak power demand.",
      sources: [
        {title: "The US's largest co-located solar + battery storage project is online", publisher: "Electrek", uri: "https://electrek.co/2024/07/23/us-largest-co-located-solar-battery-storage-project-is-now-online/", published: "2024-07-23", retrieved_at: "2026-12-31T05:42:22Z", content_hash: "b74bee5cfe6b49310dfa5595896302f97bcdc9830a7a725bf50a9b8f76a08d08"},
        {title: "1-GWDC Gemini Solar + Storage project now connected to US grid", publisher: "Solar Power World", uri: "https://www.solarpowerworldonline.com/2024/07/1-gwdc-gemini-solar-storage-project-now-connected-to-us-grid/", published: "2024-07-18", retrieved_at: "2026-12-31T05:42:21Z", content_hash: "b33b5129a2ba548d0a231f2e0b7da7229c6b963ae65892f3fd56d5276662e413"},
      ]}},
  {slug: "woven-city", title: "A town built to test how people move", theme: "cities", src: "/images/2045/woven-city.webp", width: 1456, height: 816, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "Tree-lined streets of low timber and glass, Mount Fuji in the haze behind.",
    prompt: "telephoto photograph from a hillside near Mount Fuji at dusk, a far-future test town of low timber-and-glass buildings on a grid of tree-lined streets, small autonomous pods moving along a dedicated lane, Mount Fuji faint in the haze behind, warm windows, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 16:9 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "Toyota Woven City", status: "in-the-works",
      note: "Toyota's test town on a former car plant in Susono, Shizuoka, officially opened on 25 September 2025, when its first residents, mostly Toyota Group staff and their families, moved in. Phase 1 is expected to house about 300 people; later phases are planned.",
      sources: [
        {title: "Toyota Woven City Officially Launches as a Test Course for the Future of Mobility", publisher: "Toyota Motor Corporation", uri: "https://global.toyota/en/newsroom/corporate/43347785.html", published: "2025-09-25", retrieved_at: RETRIEVED_SECOND, content_hash: "ca295188664a086f7535aa9d14875f8ee4e0a0ab9577bfa4753e306121d7b4f7"},
      ]}},
  {slug: "humanoid-line", title: "A humanoid on the car line", theme: "robotics", src: "/images/2045/humanoid-line.webp", width: 928, height: 1232, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "A humanoid fitting parts on the car line, robot arms around it.",
    prompt: "documentary photograph inside a far-future car factory in Georgia, a sleek humanoid robot working beside the assembly line fitting a part into a car body, rows of car bodies on the line receding into the distance, robotic arms, cool industrial light, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 3:4 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "Boston Dynamics Atlas at Hyundai Motor Group Metaplant America", status: "planned",
      note: "Hyundai says Atlas humanoids will start on factory work such as parts sequencing from 2028 and move to component assembly by 2030. Boston Dynamics opened a center to train them at the Georgia plant on 21 September 2026.",
      sources: [
        {title: "Hyundai Motor Group Announces AI Robotics Strategy to Lead Human-Centered Robotics Era at CES 2026", publisher: "Hyundai Motor Group", uri: "https://www.hyundaimotorgroup.com/en/news/hyundai-motor-group-announces-ai-robotics-strategy--to-lead-human-centered-robotics-era-at-ces-2026", published: "2026-01-05", retrieved_at: RETRIEVED_SECOND, content_hash: "cd054cb6fee092ce985ad354e11a822893c25161dd422015ec0efb29e74366bc"},
        {title: "Boston Dynamics Opens Robotics Metaplant Application Center to Train Humanoid Robots for Manufacturing Tasks", publisher: "Boston Dynamics", uri: "https://bostondynamics.com/news/boston-dynamics-opens-robotics-metaplant-application-center-to-train-humanoid-robots-for-manufacturing-tasks/", published: "2026-09-21", retrieved_at: RETRIEVED_SECOND, content_hash: "62ff1e9ca6e25f8295e76e979334a80562027c0f487fe88e45b65ab83fe58bba"},
      ]}},
  {slug: "air-taxi", title: "A taxi from the airport roof", theme: "everyday", src: "/images/2045/air-taxi.webp", width: 1024, height: 1024, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "An air taxi lifts off a rooftop vertiport, Dubai's skyline in the haze.",
    prompt: "telephoto photograph across Dubai at dusk, a sleek far-future electric air taxi with tilting rotors lifting off from a vertiport on an airport rooftop, the city skyline behind in dusty haze, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 1:1 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "Dubai air taxi service (Joby Aviation with Dubai's Roads and Transport Authority)", status: "in-the-works",
      note: "Joby flew the first piloted flights between its vertiports at Dubai International Airport and Dubai Marina on 14 December 2026, about ten minutes each. Paid passenger service waits on final regulatory approvals, and no start date has been given.",
      sources: [
        {title: "Joby Brings Dubai's Air Taxi Network to Life With First Flights Between Dubai International Airport and Marina Vertiports", publisher: "Joby Aviation", uri: "https://www.jobyaviation.com/news/joby-brings-dubais-air-taxi-network-to-life-with-first-flights-between-dubai-international-airport-and-marina-vertiports", published: "2026-12-14", retrieved_at: RETRIEVED_SECOND, content_hash: "edf7b2cc276d124bf26e1560edc92db33c5a59578339da36f60a0bbb3f83efa8"},
      ]}},
  {slug: "smr-plant", title: "Small reactors in a row", theme: "energy", src: "/images/2045/smr-plant.webp", width: 1456, height: 816, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "Four small reactors in a row on the lakeshore, houses in the foreground.",
    prompt: "telephoto photograph from the Lake Ontario shore at dusk, a far-future nuclear site with four small modular reactor buildings in a row, smooth white cylinders over low halls, transmission lines, the grey lake calm, ordinary houses and trees in the foreground, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 16:9 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "Darlington New Nuclear Project (Ontario Power Generation, GE Vernova Hitachi BWRX-300)", status: "in-the-works",
      note: "The first of four planned 300 MW small modular reactors is under construction at the Darlington nuclear site in Clarington, Ontario. In November 2026 OPG said it would miss its October 2030 target and its cost estimate; a new schedule is due by mid-2027.",
      sources: [
        {title: "OPG set to revise timeline and cost of first SMR unit", publisher: "World Nuclear News", uri: "https://www.world-nuclear-news.org/articles/opg-to-revise-timeline-and-cost-of-first-smr-unit", published: "2026-11-11", retrieved_at: RETRIEVED_SECOND, content_hash: "0016b16293b1470283f0cea45a36823da480c618e7a2816f6231c89ba830712c"},
        {title: "Darlington New Nuclear Project", publisher: "Canadian Nuclear Safety Commission", uri: "https://www.cnsc-ccsn.gc.ca/eng/reactors/new-reactor-power-plant-projects/new-reactor-power-plant-facilities/darlington-new-nuclear-project/", published: null, retrieved_at: RETRIEVED_SECOND, content_hash: "7436965047ce8252e3d202575c8d327dcdd8017bf47ed33c64a4e2e840163394"},
      ]}},
  {slug: "pumped-hydro", title: "A battery made of water", theme: "energy", src: "/images/2045/pumped-hydro.webp", width: 960, height: 1200, created: DECEMBER_30_BATCH, made: MIDJOURNEY,
    caption: "A high reservoir in the Snowy Mountains on a frosty morning. The real power station is 800 m underground; the one in the picture is imagined.",
    prompt: "telephoto photograph across the Snowy Mountains in Australia on a cold clear morning in 2045, a high reservoir held by a curved concrete dam, a pale pumped-hydro powerhouse set into the hillside, twisted snow gums in the foreground, light frost on the grass, documentary photograph --ar 4:5 --v 9 --raw --no text, logos, signs, letters",
    project: {name: "Snowy 2.0 (Snowy Hydro), New South Wales", status: "in-the-works",
      note: "Links two existing reservoirs, Tantangara and Talbingo, through 27 km of tunnels to a 2,200 MW power station about 800 m underground, with six reversible turbines that pump water back uphill to store energy. First promised for 2021, it has run years late and billions of dollars over its first budget.",
      sources: [
        {title: "About Snowy 2.0", publisher: "Snowy Hydro", uri: "https://www.snowyhydro.com.au/snowy-20/", published: null, retrieved_at: "2026-12-31T05:41:17Z", content_hash: "c40cff2baea2a000c8b0d677bc1d2985e44d2aac92e8ba87f3334c6880da0349"},
        {title: "Snowy Hydro finally fesses up on delays to Snowy 2.0, and for Kurri Kurri too", publisher: "RenewEconomy", uri: "https://reneweconomy.com.au/snowy-hydro-finally-fesses-up-on-delays-to-snowy-2-0-and-for-kurri-kurri-too/", published: "2023-02-09", retrieved_at: "2026-12-31T05:43:11Z", content_hash: "9cef4ffc0e74aefa0a0b4d0f84a894c6ef9dc3fa8a6bbc012dc691d615762c68"},
      ]}},
  {slug: "space-station", title: "A private station in orbit", theme: "space", src: "/images/2045/space-station.webp", width: 928, height: 1232, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "A single-module station with a domed window, the Earth curving below.",
    prompt: "photograph in low Earth orbit, a far-future private space station, a single smooth white cylindrical module with a large domed window glowing warm, solar arrays spread wide, a crew member visible at the window, the curve of the Earth and thin atmosphere below, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 3:4 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "Haven-1 (Vast)", status: "in-the-works",
      note: "Vast's single-module station, 10.1 m tall with a 1.1 m domed window, room for four crew and 13.2 kW of solar power, is in final integration in Long Beach, California. Vast targets a launch in 2027; it has not flown yet.",
      sources: [
        {title: "Haven-1", publisher: "Vast", uri: "https://www.vastspace.com/haven-1", published: null, retrieved_at: RETRIEVED_SECOND, content_hash: "37c45cbdb7d2730985cc0818e311c7062f9332e3bbab687439b773e43d0d148a"},
      ]}},
  {slug: "sea-tunnel", title: "Under the Baltic by road and rail", theme: "everyday", src: "/images/2045/sea-tunnel.webp", width: 1024, height: 1024, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "Road and rail slope down into the tunnel portal on the Danish coast, turbines offshore.",
    prompt: "telephoto photograph from the Danish coast at Rodbyhavn on a grey day, a far-future tunnel portal of smooth concrete sloping down beneath the Baltic, a road and a railway with a sleek train disappearing into it, wind turbines offshore, a few gulls, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 1:1 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "Fehmarnbelt Tunnel (Femern A/S)", status: "in-the-works",
      note: "An 18 km immersed road and rail tunnel between Lolland in Denmark and Fehmarn in Germany, built from 89 concrete elements cast at Rødbyhavn. The first special element was placed on 18 December 2026; Femern says opening in 2029 is no longer realistic and has not set a new date.",
      sources: [
        {title: "First special element for the Fehmarnbelt Tunnel immersed", publisher: "Femern A/S", uri: "https://femern.com/press/news/first-special-element/", published: "2026-12-18", retrieved_at: RETRIEVED_SECOND, content_hash: "531826c0dcdc2623d6305e78abcd55e9df61f4b581bd756d6adfba7008feaf38"},
        {title: "Preparations underway for immersing tunnel elements into the Fehmarnbelt", publisher: "Femern A/S", uri: "https://femern.com/press/news/preparations-underway-for-immersing-tunnel-elements-into-the-fehmarnbelt/", published: "2026-01-21", retrieved_at: RETRIEVED_SECOND, content_hash: "1837d0b5d62c4e021025af4b086334223cc7fd31d79b7e436fd9e1f4d2a7c62e"},
      ]}},
  {slug: "ai-science-lab", title: "A lab where AI runs the experiments", theme: "robotics", src: "/images/2045/ai-science-lab.webp", width: 928, height: 1232, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "Glass workcells where robots run the experiments, one scientist watching.",
    prompt: "documentary photograph inside a vast far-future robotic science laboratory, rows of sealed glass workcells where robot arms handle samples, the benches empty of people, one scientist tiny watching from a walkway above, cool light, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 3:4 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    forecasts: ["FC-2045-06", "FC-2030-07"],
    project: {name: "AI Science Factories (Lila Sciences)", status: "in-the-works",
      note: "Lila Sciences runs labs in the Boston area where AI directs experiments and robots carry them out. In March 2026 it said a 200,000-square-foot lab in Cambridge, Massachusetts, was due to open in the third quarter of 2026; we found no confirmation that it has opened. Lila has raised $550 million.",
      sources: [
        {title: "AI is not going to solve all the problems in the energy sector. But it might fix this one.", publisher: "Lila Sciences", uri: "https://www.lila.ai/news/ai-is-not-going-to-solve-all-the-problems-in-the-energy-sector-but-it-might-fix-this-one", published: "2026-03-20", retrieved_at: RETRIEVED_THIRD, content_hash: "b7986bbb3b0b85e47c5e97b5ed2d12a3c8f0a74a95f3e8c33f6a685df8026a20"},
        {title: "Announcing Lila's $350M Series A and Incredible Partners on Our Mission", publisher: "Lila Sciences", uri: "https://www.lila.ai/news/announcing-the-close-of-our-series-a", published: "2025-10-10", retrieved_at: RETRIEVED_THIRD, content_hash: "9f48492568dc5b8b00fb804faa20ef7da254a90a3c82ecb54cedf22dbe224405"},
      ]}},
  {slug: "quantum-hall", title: "A hall of quantum computers", theme: "compute", src: "/images/2045/quantum-hall.webp", width: 1456, height: 816, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "Modular cryostats lined up down a long hall, one engineer for scale.",
    prompt: "documentary photograph inside a far-future quantum computing data centre in New York State, a long hall of identical modular rectangular cryostats in smooth white and brushed metal linked by cables, receding into the distance, a single engineer tiny in the aisle, cool light, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 16:9 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    forecasts: ["FC-2035-10", "FC-2045-02"],
    project: {name: "IBM Quantum Starling", status: "in-the-works",
      note: "IBM plans to deliver Starling, a fault-tolerant quantum computer designed to run 100 million operations on 200 logical qubits, in 2029 at a new quantum data center in Poughkeepsie, New York, built from modular rectangular cryostats. IBM's November 2026 update keeps the 2029 date but does not say whether Kookaburra, the step planned for 2026, has been shown.",
      sources: [
        {title: "IBM Sets the Course to Build World's First Large-Scale, Fault-Tolerant Quantum Computer at New IBM Quantum Data Center", publisher: "IBM", uri: "https://newsroom.ibm.com/2025-06-10-IBM-Sets-the-Course-to-Build-Worlds-First-Large-Scale,-Fault-Tolerant-Quantum-Computer-at-New-IBM-Quantum-Data-Center", published: "2025-06-10", retrieved_at: RETRIEVED_THIRD, content_hash: "04ca968558ab1d4ddfaf27d722a70d2f10c55756931e4673c9e552c6c368952a"},
        {title: "Tracking progress on the path to IBM Quantum Starling", publisher: "IBM Quantum", uri: "https://www.ibm.com/quantum/blog/path-to-ibm-quantum-starling", published: "2026-11-11", retrieved_at: RETRIEVED_THIRD, content_hash: "491c06240a88e7c322f4dcbe1cf54dd11a859c33df96fed40484e1e5d6566da7"},
      ]}},
  {slug: "sail-port", title: "Sails come back to port", theme: "everyday", src: "/images/2045/sail-port.webp", width: 960, height: 1200, created: DECEMBER_30_BATCH, made: MIDJOURNEY,
    caption: "Automated cranes in morning fog and a container ship carrying tall wing sails.",
    prompt: "telephoto photograph across a harbour in morning fog in 2045, an automated container terminal with rows of tall pale cranes, driverless electric carriers moving between plain stacked containers, a large container ship with tall rigid wing sails moored alongside, documentary photograph --ar 4:5 --v 9 --raw --no text, logos, signs, letters",
    edits: "A ship name the model had lettered on the hull was painted out.",
    project: {name: "Oceanbird wing sail (Alfa Laval and Wallenius) and Rotterdam World Gateway", status: "in-the-works",
      note: "In June 2026 Oceanbird fitted its first wing sail to an in-service ship, the car carrier Tirranna, at Damen Shipyard in Rotterdam; harbour and sea acceptance tests were complete by 1 July. Rotterdam World Gateway runs a highly automated container terminal in the same port. Wing sails on container ships are the picture's invention.",
      sources: [
        {title: "Testing Begins for First Wing-Sail Installed on a Car Carrier", publisher: "The Maritime Executive", uri: "https://maritime-executive.com/index.php/article/testing-begins-for-first-wing-sail-installed-on-a-car-carrier", published: "2026-07-02", retrieved_at: "2026-12-31T05:41:43Z", content_hash: "739866ece906a2d5ef202f222c97a4b263a74245c6166cafe1b58765b2350707"},
        {title: "Rotterdam World Gateway (in Dutch)", publisher: "Rotterdam World Gateway", uri: "https://www.rwg.nl/", published: null, retrieved_at: "2026-12-31T05:41:43Z", content_hash: "0eb01a6da5dbee13fd1c7297f54eefcfcbba9d31fc4f84032ff99ac9bad80fec"},
      ]}},
  {slug: "quantum-safe-payments", title: "Payments signed against quantum attack", theme: "compute", src: "/images/2045/quantum-safe-payments.webp", width: 1024, height: 1024, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "A central bank operator watching payment flows at night over an old city.",
    prompt: "documentary photograph inside a quiet far-future central bank operations room at night, one operator at a desk watching screens of abstract payment flows, a large window over an old European city behind, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 1:1 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    forecasts: ["FC-2035-10"],
    project: {name: "Project Leap (BIS Innovation Hub)", status: "in-the-works",
      note: "Two technical experiments with European central banks have shown that payment systems can move to quantum-safe cryptography. In the second, with the Bank of Italy, Bank of France, Deutsche Bundesbank, Nexi-Colt and Swift, post-quantum signatures replaced traditional ones on liquidity transfers. BIS lists the project as ongoing and has announced no further phase.",
      sources: [
        {title: "Project Leap", publisher: "Bank for International Settlements", uri: "https://www.bis.org/project/leap", published: null, retrieved_at: RETRIEVED_THIRD, content_hash: "f48ac9ea0c7fee43f3abbe77d0cfd59f5454fbc466f59faecb7b1ae0d5814936"},
      ]}},
  {slug: "digital-euro", title: "Paying for bread with a digital euro", theme: "everyday", src: "/images/2045/digital-euro.webp", width: 928, height: 1232, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "Bread paid for with a phone at a bakery counter at dawn.",
    prompt: "documentary photograph inside an ordinary European bakery at dawn, a customer paying for a loaf of bread by holding a phone to a small sleek terminal on the counter, the baker behind, bread on wooden shelves, light through the window, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 3:4 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    forecasts: ["FC-2035-04", "FC-2035-10"],
    project: {name: "Digital euro (European Central Bank)", status: "in-the-works",
      note: "The ECB is building the digital euro and plans a pilot with 36 payment providers in the second half of 2027; EU lawmakers reached a political agreement on the law in December 2026. The ECB has said a first issuance could come during 2029, and an ECB board member said in December 2026 that it would be quantum-safe from the start.",
      sources: [
        {title: "Progress on the digital euro", publisher: "European Central Bank", uri: "https://www.ecb.europa.eu/euro/digital_euro/progress/html/index.en.html", published: null, retrieved_at: RETRIEVED_THIRD, content_hash: "f370b03b1a1f6a17533969bbf690018af423973702ee80cecb97730b3f023920"},
        {title: "Eurosystem moving to next phase of digital euro project", publisher: "European Central Bank", uri: "https://www.ecb.europa.eu/press/pr/date/2025/html/ecb.pr251030~8c5b5beef0.en.html", published: "2025-10-30", retrieved_at: RETRIEVED_THIRD, content_hash: "aa4fe81e910907fb50a3c8a6b64c5ffd7c50922997e2100309dd9d097367ac06"},
        {title: "ECB considers 'cryptographic agility' to protect digital euro", publisher: "The Star (Reuters)", uri: "https://www.thestar.com.my/tech/tech-news/2026/12/11/ecb-considers-039cryptographic-agility039-to-protect-digital-euro", published: "2026-12-11", retrieved_at: RETRIEVED_THIRD, content_hash: "fb578ab13675976b5eead61430d348513a0cda72d4c68ce369d9fcdd5c75e1f6"},
      ]}},
  {slug: "lynetteholm", title: "An island off Copenhagen", theme: "cities", src: "/images/2045/lynetteholm.webp", width: 1456, height: 816, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "Terraced green districts on reclaimed land, a long bridge back to the old city's spires.",
    prompt: "telephoto photograph from a rooftop in Copenhagen at dusk looking out over the harbour, a far-future artificial island district built on reclaimed land, low seamless pale buildings and green terraces along a protective sea wall, a slender bridge and a metro line joining it to the old city, sailboats and church spires in the foreground, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 16:9 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "Lynetteholm (By & Havn / Danish state)", status: "in-the-works",
      note: "Artificial island in Copenhagen harbour, presented in 2018 as storm-surge protection, new building land and a traffic fix (later also a place to deposit surplus soil), planned to be finished in 2070. Its roughly 7 km stone perimeter ring was closed in June 2026, and By & Havn began filling phase 2 with soil on 14 August 2026.",
      sources: [
        {title: "Lynetteholm", publisher: "Lex (Den Store Danske)", uri: "https://lex.dk/Lynetteholm", published: "2026-06-29", retrieved_at: "2026-12-30T01:19:21Z", content_hash: "655a9fc98a9d1648eee47fbb3e97bb7b754239dc33199c3ba06343645eeaf03d"},
        {title: "Orienteringsnotat om Lynetteholms fase 2 - Opstart af jordfyldning", publisher: "Københavns Kommune", uri: "https://www.kk.dk/sites/default/files/2026-08/13.08.26%20-%20Orienteringsnotat%20om%20Lynetteholms%20fase%202%20-%20Opstart%20af%20jordopfyldning_1.pdf", published: "2026-08-13", retrieved_at: "2026-12-30T01:19:22Z", content_hash: "2cf4f0ba58d9c88eb25163a862996cd63440b0915fe5c5efb104ad215d1e10c6"},
      ]}},
  {slug: "the-line", title: "A city in a single line", theme: "cities", src: "/images/2045/the-line.webp", width: 928, height: 1232, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "A mirrored wall running straight across the desert, the hills reflected in its face, as first designed.",
    prompt: "telephoto photograph from a rocky desert hillside in northwest Saudi Arabia at dusk, a far-future linear city, a colossal mirrored wall many hundreds of metres tall running straight across the desert toward the Red Sea, its face reflecting the mountains and sky, a few warm windows high up, a lone road and a small truck tiny in the foreground, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 3:4 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "The Line (NEOM)", status: "planned",
      note: "Planned linear city of twin mirrored skyscrapers about 170 km long in NEOM, Saudi Arabia; NEOM's own page now says it is being developed in phases based on demand. Semafor reported in May 2026 that further work is delayed until at least after 2030, the towers are being significantly redesigned, and NEOM's 2030 population target is now up to 100,000 (once 1.5 million).",
      sources: [
        {title: "THE LINE: A New Urban Future", publisher: "NEOM", uri: "https://www.neom.com/en-us/regions/theline", published: null, retrieved_at: "2026-12-30T01:19:25Z", content_hash: "44d28993af236c2f78ac5a046702d30b7acb18c59549a667fc3c17621c94f58b"},
        {title: "Saudi’s NEOM halts work on The Line until after 2030", publisher: "Semafor", uri: "https://www.semafor.com/article/05/22/2026/saudis-neom-halts-work-on-the-line-until-after-2030", published: "2026-05-22", retrieved_at: "2026-12-30T01:19:25Z", content_hash: "3b1a559c73761bb24ff0e6c918506395f81a87a5ba7df739aa931d13f74de18a"},
      ]}},
  {slug: "kelp-farm", title: "A farm at sea", theme: "everyday", src: "/images/2045/kelp-farm.webp", width: 960, height: 1200, created: DECEMBER_30_BATCH, made: MIDJOURNEY,
    caption: "Lines of orange buoys run to the horizon as a work boat tends the kelp.",
    prompt: "telephoto photograph across a grey northern sea in 2045, an offshore kelp farm with long lines of orange buoys in neat rows to the horizon, a small electric work boat hauling up a long rope of brown kelp, gulls overhead, low cloud and soft light, documentary photograph --ar 4:5 --v 9 --raw --no text, logos, signs, letters",
    project: {name: "Ocean Rainforest offshore kelp farms", status: "in-the-works",
      note: "Ocean Rainforest grows seaweed on open-ocean lines in the Faroe Islands. In September 2026 it cleared the last major regulatory hurdle for a 2,000-acre kelp farm in federal waters about four miles off Ventura County, California.",
      sources: [
        {title: "Final regulatory obstacle removed for 2,000-acre US seaweed farm", publisher: "Fish Farming Expert", uri: "https://www.fishfarmingexpert.com/california-coastal-commission-giant-kelp-ocean-rainforest/final-regulatory-obstacle-removed-for-2000-acre-us-seaweed-farm/2180925", published: "2026-09-14", retrieved_at: "2026-12-31T05:42:20Z", content_hash: "642982873389ec728e15b20e38baecfd21444ee1240fdd86640413127d1bcbee"},
        {title: "Ocean Rainforest foresees a bright future for ocean plants, and not just in Asia", publisher: "Global Seafood Alliance", uri: "https://www.globalseafood.org/advocate/ocean-rainforest-bright-future-ocean-plants-not-just-asia/", published: "2018-12-17", retrieved_at: "2026-12-31T05:41:45Z", content_hash: "e3390b529ec1af8d5be8fabc55240f1062f8ff0df2537388bb19040ad1edce92"},
      ]}},
  {slug: "masdar-city", title: "A shaded street in Masdar", theme: "cities", src: "/images/2045/masdar-city.webp", width: 1024, height: 1024, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "A cool pedestrian street of latticed walls and palms, a wind tower at the end, a driverless shuttle passing.",
    prompt: "documentary photograph of a shaded pedestrian street in a far-future desert eco city in Abu Dhabi, low sand-coloured buildings with latticed facades, a tall wind tower, palm trees and quiet walkways, a small driverless pod passing, warm late afternoon light, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 1:1 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "Masdar City (Abu Dhabi)", status: "in-the-works",
      note: "Sustainability-focused district of Abu Dhabi whose free zone hosts over 2,500 organisations, with tenants such as IRENA, Masdar and MBZUAI. In September 2026 an Aldar–Mubadala venture bought Masdar City Square: seven LEED Platinum office buildings with over 47,000 sqm of leasable space, completed in Q1 2026 and 99% occupied; the venture's 1,400+ homes there are fully occupied.",
      sources: [
        {title: "Aldar and Mubadala JV Expands Investment in Masdar City with Acquisition of Masdar City Square", publisher: "Mubadala", uri: "https://www.mubadala.com/en/news/aldar-and-mubadala-jv-expands-investment-in-masdar-city-with-acquisition-of-masdar-city-square", published: "2026-09-16", retrieved_at: "2026-12-30T01:19:26Z", content_hash: "b56a3af219e74acb074b4239ce31afb8a2d9e330a6574b36c0b6ce0123d57ef8"},
      ]}},
  {slug: "tengah", title: "A town grown in a forest", theme: "cities", src: "/images/2045/tengah.webp", width: 1456, height: 816, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "Slender towers with sky gardens rising out of an unbroken forest corridor.",
    prompt: "telephoto photograph from a hill in Singapore in the morning, a far-future forest town of slender white apartment towers rising out of a dense green forest corridor, sky gardens and rooftop solar, a quiet road with a small autonomous bus, humid haze, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 16:9 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "Tengah forest town (HDB, Singapore)", status: "in-the-works",
      note: "HDB's 24th town, unveiled in 2016: 700 hectares and about 42,000 homes when fully developed, with some 20 per cent of the land kept as green space and town-wide smart and eco features (solar panels, rainwater harvesting, pneumatic waste conveyance, centralised cooling). Residents have moved in since August 2023, and HDB's milestone list runs to new neighbourhood-centre shops opening from 1Q 2026.",
      sources: [
        {title: "Annex B: Smart and Sustainable Tengah", publisher: "Housing & Development Board (HDB)", uri: "https://www.hdb.gov.sg/-/media/hdb-pulse/news/2024/four-tengah-bto-projects-awarded-top-tier-active-beautiful-clean-waters-certification/Annex-B.pdf", published: null, retrieved_at: "2026-12-30T01:19:26Z", content_hash: "bfb41ef8c3abf1ffa09d4bc6bbab0ef4abc32e88f2a65119d6e120a9901c006b"},
        {title: "Annex: Building up Tengah Town: Progress Milestones at a Glance", publisher: "Housing & Development Board (HDB)", uri: "https://www.hdb.gov.sg/-/media/hdb-pulse/news/2025/supermarket-food-court-and-wellness-trail-to-open-at-tengahs-newest-neighbourhood-centre-in-1q-2026/20251206-Annex.pdf", published: "2025-12", retrieved_at: "2026-12-30T01:19:26Z", content_hash: "4b9977ea04822d98e761d41b54ef091978838743a9121915f76e11f6fc713c92"},
      ]}},
  {slug: "colossus", title: "A supercomputer by the river", theme: "compute", src: "/images/2045/colossus.webp", width: 1456, height: 816, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "Long glowing compute halls over a Memphis rail yard at dusk.",
    prompt: "telephoto photograph from a levee by the Mississippi River in Memphis at dusk, a colossal far-future AI supercomputer campus in a former industrial district, vast seamless grey halls with long rows of cooling units, banks of battery containers, transmission lines, ordinary warehouses and a rail yard in the foreground, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 16:9 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "Colossus supercomputer (xAI, now SpaceXAI), Memphis", status: "in-the-works",
      note: "AI supercomputer sites in Memphis, Tennessee, with chips now listed as owned by SpaceXAI. Colossus 1, built from April 2024 by retrofitting a former Electrolux building, runs at about 340 MW; the larger Colossus 2 is operational at about 1,246 MW of IT power with two more buildings under construction, and gas turbines installed across the state line in Mississippi.",
      sources: [
        {title: "Colossus 1 | AI data centers", publisher: "Epoch AI", uri: "https://epoch.ai/data/ai-data-centers/directory/colossus-1", published: "2026-06-16", retrieved_at: "2026-12-30T01:19:27Z", content_hash: "704c7b783b0935dfc9ba6010805230c09bcde068d39be482b57d62ad230ff604"},
        {title: "Colossus 2 | AI data centers", publisher: "Epoch AI", uri: "https://epoch.ai/data/ai-data-centers/directory/colossus-2", published: "2026-11-27", retrieved_at: "2026-12-30T01:19:27Z", content_hash: "68d3cf9ba54f479b84e481e8f789585dd7282c2ba3851c2c95a40f14ee3c7f87"},
      ]}},
  {slug: "hyperion", title: "A data centre in the cane fields", theme: "compute", src: "/images/2045/hyperion.webp", width: 1456, height: 816, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "A low white compute campus in Louisiana farmland, its power plant on the horizon.",
    prompt: "telephoto photograph across flat Louisiana farmland at dusk, a colossal far-future AI data centre campus stretching for kilometres, low seamless pale halls beside a gas power plant with thin plumes, transmission towers, cane fields and a farm road with a pickup truck tiny in the foreground, humid haze, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 16:9 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "Hyperion AI data center (Meta), Richland Parish, Louisiana", status: "in-the-works",
      note: "Meta's AI data center campus at Holly Ridge, Richland Parish, Louisiana; in July 2026 the state said Meta's investment had grown to more than $50 billion for a nearly 10 million sq ft campus of 5 GW IT capacity. Epoch AI (November 2026) reports buildings 1–3 of nine complete, with Entergy gas plants planned next to the campus and full buildout projected for 2029.",
      sources: [
        {title: "Meta Commits More Than $50 Billion for North Louisiana Project, Becoming One of the Largest Data Centers in History", publisher: "Louisiana Economic Development", uri: "https://www.opportunitylouisiana.gov/news/meta-commits-more-than-50-billion-for-north-louisiana-project-becoming-one-of-the-largest-data-centers-in-history", published: "2026-07-13", retrieved_at: "2026-12-30T01:19:27Z", content_hash: "850bcac75c0c844a5c6c0d163d94b2f2ed3c1e7be24802e43bd2b26896a5ebee"},
        {title: "Meta Hyperion | AI data centers", publisher: "Epoch AI", uri: "https://epoch.ai/data/ai-data-centers/directory/meta-hyperion", published: "2026-11-27", retrieved_at: "2026-12-30T01:19:28Z", content_hash: "f020f4c17d64a52d01c47ef89b9a7305a8f52a0e541f38430f4461cd39bb8286"},
      ]}},
  {slug: "cargo-airship", title: "Freight by airship", theme: "everyday", src: "/images/2045/cargo-airship.webp", width: 960, height: 1200, created: "2027-01-01", made: MIDJOURNEY,
    caption: "A cargo airship moored over a snowy Arctic town at sunset, lowering a container.",
    prompt: "telephoto photograph of a long silver cargo airship moored to a tall mast at the edge of a small Arctic town in winter 2045, colourful wooden houses with snow on the roofs, a container being lowered on cables to the snow, low sun and a soft pink sky, documentary photograph --ar 4:5 --v 9 --raw --no text, logos, signs, letters",
    edits: "redrawn on 1 January 2027 with Midjourney's edit tool, starting from the picture this prompt made on 30 December 2026, for a longer, sleeker airship with no propellers or loose cables; two faint marks on the container at the far left were then painted out",
    project: {name: "LCA60T cargo airship (Flying Whales)", status: "planned",
      note: "A rigid helium airship designed to carry heavy, bulky loads of up to 60 tonnes to hard-to-reach places. When fetched, the company's own Q&A planned assembly of the first airship in early 2027, a first flight in 2027 and commercial operations from 2029.",
      sources: [
        {title: "Flying Whales — Q&A", publisher: "Flying Whales", uri: "https://www.flying-whales.com/en/faq/", published: null, retrieved_at: "2026-12-31T05:41:46Z", content_hash: "f8f3227d3ab71867eb2aae6f82d5718c40a6fe5c068432237912f20a17eb2e78"},
      ]}},
  {slug: "fairwater", title: "Two storeys of compute", theme: "compute", src: "/images/2045/fairwater.webp", width: 928, height: 1232, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "Racks on two levels down a hall too long to see the end of, a technician on the walkway above.",
    prompt: "documentary photograph inside a colossal far-future AI datacenter in Wisconsin, a two-storey hall of dense dark server racks linked by bundles of fibre and closed-loop liquid cooling pipes, receding far into the distance, a single technician tiny on the upper walkway, cool light, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 3:4 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "Fairwater AI datacenter (Microsoft), Mount Pleasant, Wisconsin", status: "in-the-works",
      note: "Microsoft's Fairwater AI datacenter in Mount Pleasant, Wisconsin, built to hold hundreds of thousands of NVIDIA GPUs, with closed-loop liquid cooling for over 90 percent of the facility. Microsoft said in June 2026 that the first facility is fully operational, and a second facility next to it is under construction for completion in 2028.",
      sources: [
        {title: "Made in Wisconsin: The world’s most powerful AI datacenter", publisher: "Microsoft On the Issues", uri: "https://blogs.microsoft.com/on-the-issues/2025/09/18/made-in-wisconsin-the-worlds-most-powerful-ai-datacenter/", published: "2025-09-18", retrieved_at: "2026-12-30T01:19:28Z", content_hash: "c9177112b552a553b9fc4ffb0f90ba4376386bf22f0ed6f68b59437e40cea120"},
        {title: "Microsoft completes construction on first datacenter facility in Mount Pleasant, Wisconsin", publisher: "Microsoft Source", uri: "https://news.microsoft.com/source/2026/06/23/microsoft-completes-construction-on-first-datacenter-facility-in-mount-pleasant-wisconsin/", published: "2026-06-23", retrieved_at: "2026-12-30T01:19:28Z", content_hash: "4e43b5935d8c19dceeb154a6a1dc635784bdcff30a9996fc3e5748d2a624a588"},
      ]}},
  {slug: "natrium", title: "A reactor beside the coal plant", theme: "energy", src: "/images/2045/natrium.webp", width: 1456, height: 816, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "A smooth white reactor hall next to an old coal plant on the Wyoming plains.",
    prompt: "telephoto photograph across the high sagebrush plains of Wyoming at dusk, a far-future sodium-cooled nuclear plant beside an old coal power station, a smooth white reactor building and low seamless molten salt storage tanks, transmission lines running away, distant mountains, a ranch fence in the foreground, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 16:9 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "Natrium reactor, Kemmerer Unit 1 (TerraPower)", status: "in-the-works",
      note: "TerraPower's first Natrium plant at Kemmerer, Wyoming: a 345 MW sodium-cooled fast reactor with molten-salt energy storage that can boost output to 500 MW at peak demand. The NRC granted the construction permit in March 2026 and construction began that spring; in September 2026 Bechtel left as lead contractor, and TerraPower says completion is still targeted for 2030 with commercial operation in 2031.",
      sources: [
        {title: "NRC Approves the Natrium® Reactor Construction Permit", publisher: "TerraPower", uri: "https://www.terrapower.com/NRC-Approves-Natrium-Reactor-Construction-Permit", published: "2026-03-04", retrieved_at: "2026-12-30T01:19:28Z", content_hash: "282fd3fcfb5c9d6f280faa0c678d76ef1832aa74e9a7d2015760f06d83324984"},
        {title: "TerraPower, Bechtel part ways on Natrium project", publisher: "American Nuclear Society (Nuclear Newswire)", uri: "https://www.ans.org/news/2026-09-21/article-8417/terrapower-bechtel-part-ways-on-natrium-project/", published: "2026-09-21", retrieved_at: "2026-12-30T01:19:29Z", content_hash: "7054332a24fdec8697d977cdd5e63224f6f2b06e9fa3725536252fd1ad277499"},
      ]}},
  {slug: "cape-station", title: "Heat from deep under the desert", theme: "energy", src: "/images/2045/cape-station.webp", width: 1456, height: 816, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "Geothermal plants spread across a Utah valley, steam drifting off each one.",
    prompt: "telephoto photograph across a high desert valley in Utah at dusk, a far-future geothermal power field, rows of small sleek drilling pads and low white power plant halls with soft plumes of steam, pipelines running between them, red hills and a dirt road in the foreground, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 16:9 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "Cape Station enhanced geothermal (Fervo Energy), Utah", status: "in-the-works",
      note: "Fervo Energy's enhanced geothermal plant in Beaver County, Utah. Phase I is about 100 MW from three 33 MW GeoBlocks: the first reached commercial operation on 30 September 2026 and the other two on 23 December 2026; Phase II adds 400 MW (GeoBlocks 4–11), under construction for 2028.",
      sources: [
        {title: "Fervo Energy Declares Commercial Operation at Cape Station Ahead of Schedule, Leading the Race for Next-Generation Geothermal Energy", publisher: "Fervo Energy", uri: "https://fervoenergy.com/fervo-energy-declares-commercial-operation-at-cape-station-ahead-of-schedule-leading-the-race-for-next-generation-geothermal-energy/", published: "2026-10-01", retrieved_at: "2026-12-30T01:19:29Z", content_hash: "43bf4e1d1880ce6ec85c3e9e26d61db6a7224aade11ba31850a20098022b420e"},
        {title: "Fervo Energy Hits Another Landmark Milestone at Cape Station — Declares Commercial Operation of GeoBlocks 2 and 3 Ahead of Schedule", publisher: "Fervo Energy", uri: "https://fervoenergy.com/fervo-energy-hits-another-landmark-milestone-at-cape-station-declares-commercial-operation-of-geoblocks-2-and-3-ahead-of-schedule/", published: "2026-12-28", retrieved_at: "2026-12-30T01:19:29Z", content_hash: "9eb8bed2e32b4c3dc3be8961bdb1c28c1276e56fc2a7057107daa211bec99b14"},
      ]}},
  {slug: "dogger-bank", title: "A wind farm out of sight of land", theme: "energy", src: "/images/2045/dogger-bank.webp", width: 1024, height: 1024, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "Turbines in rows into the haze, an offshore platform standing in the grey sea.",
    prompt: "photograph from the deck of a service ship far out in the grey North Sea, a far-future offshore wind farm of colossal turbines in endless rows fading into the haze, a smooth white offshore substation platform close by, a few gulls, overcast sky, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 1:1 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "Dogger Bank Wind Farm (SSE, Equinor, Vårgrønn)", status: "in-the-works",
      note: "A 3.6 GW offshore wind farm about 130 km off north-east England, built in three 1.2 GW phases (A, B and C); Dogger Bank C alone has 87 turbines, and a second installation vessel joins its turbine campaign in Q3 2027. Upstream reported in October 2026 that the original schedule (whole farm by 2026) has slipped significantly amid repairs to its GE Vernova Haliade-X turbines.",
      sources: [
        {title: "Dogger Bank Wind Farm signs Cadeler contract for second turbine installation vessel", publisher: "Dogger Bank Wind Farm", uri: "https://doggerbank.com/construction/dogger-bank-wind-farm-signs-cadeler-contract-for-second-turbine-installation-vessel/", published: "2026-11-04", retrieved_at: "2026-12-30T01:19:30Z", content_hash: "8cfc35d2828e2f4abe29d0e41117709dd6fe26adf9b8818c25b5ed7bf2e4a774"},
        {title: "World's biggest offshore wind farm battles deadline as turbine troubles weigh", publisher: "Upstream", uri: "https://www.upstreamonline.com/energy-transition/worlds-biggest-offshore-wind-farm-battles-deadline-as-turbine-troubles-weigh/2-1-2061758", published: "2026-10-21", retrieved_at: "2026-12-30T01:19:30Z", content_hash: "491ea4e23158cdde26dfefd5d0dea96d395dccf52b901f346a901e8656b13c27"},
      ]}},
  {slug: "mars-greenhouse", title: "A garden on Mars", theme: "space", src: "/images/2045/mars-greenhouse.webp", width: 960, height: 1200, created: DECEMBER_30_BATCH, made: MIDJOURNEY,
    caption: "Greenhouse domes glowing on a Mars plain at dawn, a rover parked outside.",
    prompt: "photograph on Mars at dawn, a cluster of low pressurised greenhouse domes half-buried in rust-red ground, green plants glowing through frosted panels, a small rover parked outside, dusty pink sky and distant cliffs, quiet and realistic, imagined 2045 --ar 4:5 --v 9 --raw --no text, logos, signs, letters",
    project: {name: "Lunar-Mars Greenhouse (University of Arizona CEAC)", status: "concept",
      note: "The University of Arizona's Controlled Environment Agriculture Center has developed greenhouse systems to produce food, oxygen and water on the Moon and Mars since 2004, with three rounds of NASA funding between 2008 and 2018. No greenhouse has yet been sent to Mars.",
      sources: [
        {title: "CEAC research could help advance technology for upcoming NASA Artemis missions", publisher: "University of Arizona, Biosystems Engineering", uri: "https://be.arizona.edu/news/ceac-research-could-help-advance-technology-upcoming-nasa-artemis-missions", published: "2026-04-20", retrieved_at: "2026-12-31T05:41:47Z", content_hash: "3b95dc6abd12afac32338d0dd2ea027f0d1119c04b603506ea21a009bff82a84"},
      ]}},
  {slug: "mammoth-dac", title: "Pulling carbon from the air", theme: "energy", src: "/images/2045/mammoth-dac.webp", width: 1456, height: 816, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "A wall of fans on an Icelandic lava field, geothermal steam behind.",
    prompt: "telephoto photograph across a mossy lava field in Iceland on a grey day, a far-future direct air capture plant, long rows of large smooth grey fan-faced collector units stacked in modules, a low pale processing hall, steam from a geothermal plant behind, mountains in low cloud, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 16:9 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "Mammoth direct air capture plant (Climeworks), Iceland", status: "in-the-works",
      note: "Climeworks' direct air capture plant at Hellisheidi, Iceland, designed to capture up to 36,000 tons of CO₂ a year, which storage partner Carbfix injects into basalt to mineralise. In September 2026 Climeworks reported throughput more than doubled on two upgraded collector containers and planned to roll the upgrade out to all 12 containers of one plant module by the end of 2026.",
      sources: [
        {title: "Mammoth", publisher: "Puro.earth", uri: "https://puro.earth/cdr-credit-suppliers/facilities/mammoth/", published: null, retrieved_at: "2026-12-30T01:19:31Z", content_hash: "a44484149d73c1dca86220f7da57c80123941e80b555a594215275f0297f6796"},
        {title: "Climeworks Hits New DAC Milestone, Achieving Major CO2 Capture Increase At Lower Costs", publisher: "Carbon Herald", uri: "https://carbonherald.com/climeworks-hits-new-dac-milestone-achieving-major-co2-capture-increase-at-lower-costs/", published: "2026-09-11", retrieved_at: "2026-12-30T01:19:32Z", content_hash: "001a1e803397be53569ffdbf03f363cd75e6564296f1261e1dd801591affc876"},
      ]}},
  {slug: "helion-orion", title: "Fusion power sold in advance", theme: "energy", src: "/images/2045/helion-orion.webp", width: 928, height: 1232, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "A long fusion machine of steel rings filling a hall, two engineers beside it.",
    prompt: "documentary photograph inside a far-future fusion power plant in rural Washington State, a long linear fusion machine of white and brushed-steel rings with thick copper cabling running down the centre of the hall, two engineers tiny beside it, cool light from high windows, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 3:4 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "Orion fusion power plant (Helion, for Microsoft), Malaga, Washington", status: "in-the-works",
      note: "Helion's Orion plant in Malaga, Chelan County, Washington, designed to deliver at least 50 MW to Microsoft under a 2023 power purchase agreement, with initial operations planned for 2028. Site construction began in July 2025; in June 2026 Helion received two Washington state licences, and earthwork on the generator building began in spring 2026.",
      sources: [
        {title: "Helion | Orion", publisher: "Helion Energy", uri: "https://helionenergy.com/orion", published: null, retrieved_at: "2026-12-30T01:19:32Z", content_hash: "6dd41f521e6323842485f1f78a6f9d9c52056a2fbac15c374c32e05895c546c4"},
        {title: "Helion secures new licenses from Washington", publisher: "American Nuclear Society (Nuclear Newswire)", uri: "https://www.ans.org/news/2026-06-23/article-8140/helion-secures-new-licenses-from-washington/", published: "2026-06-23", retrieved_at: "2026-12-30T01:19:32Z", content_hash: "a841d172dc6f611facc2640ec6a1f37892002dca94fdc4868db5265dc31fd699"},
      ]}},
  {slug: "digit-warehouse", title: "A humanoid on the warehouse shift", theme: "robotics", src: "/images/2045/digit-warehouse.webp", width: 1024, height: 1024, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "A two-legged robot carries a tote down the aisle past a worker.",
    prompt: "documentary photograph inside an ordinary distribution warehouse, a slim far-future bipedal humanoid robot carrying a grey plastic tote between tall shelves, a conveyor belt and a worker nearby, cool fluorescent light, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 1:1 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "Digit humanoid robots at GXO warehouses (Agility Robotics)", status: "in-the-works",
      note: "Agility Robotics' Digit humanoids have worked at GXO's Flowery Branch, Georgia site since a late-2023 pilot, placing totes onto conveyors and moving more than 100,000 of them. In October 2026 the companies announced Digit deployments at GXO sites in Statesville, North Carolina, and Lebanon, Tennessee, from early 2027, starting with Digit 4 and moving to Digit 5.",
      sources: [
        {title: "GXO and Agility Robotics Expand Partnership to Accelerate Deployment of Humanoids in U.S. Operations", publisher: "Agility Robotics", uri: "https://www.agilityrobotics.com/content/gxo-and-agility-robotics-expand-partnership-to-accelerate-deployment-of-humanoids-in-u-s-operations", published: "2026-10-26", retrieved_at: "2026-12-30T01:19:33Z", content_hash: "da123469a917d0f34d0c2efce909030f151688dc9364da28ee79308a3c2620bb"},
      ]}},
  {slug: "amazon-vulcan", title: "A robot that picks by touch", theme: "robotics", src: "/images/2045/amazon-vulcan.webp", width: 928, height: 1232, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "A robot arm reaching into towering storage racks, a worker at a station below.",
    prompt: "documentary photograph inside a vast far-future fulfilment centre, tall grey storage pods in rows, a slender robotic arm with a soft gripper picking an item from a fabric bin, a worker at a station in the background, cool light, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 3:4 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "Vulcan robot (Amazon)", status: "in-the-works",
      note: "Amazon's first robot with a sense of touch: an arm with force-feedback sensors that picks and stows items in fabric storage pods with compartments about a foot square, handling about 75% of the item types Amazon stores. It works at fulfillment centers in Spokane, Washington, and Hamburg, Germany, and Amazon plans to deploy it at sites across Europe and the U.S. over the next couple of years.",
      sources: [
        {title: "Introducing Vulcan: Amazon's first robot with a sense of touch", publisher: "About Amazon", uri: "https://www.aboutamazon.com/news/operations/amazon-vulcan-robot-pick-stow-touch", published: "2025-05-07", retrieved_at: "2026-12-30T01:19:33Z", content_hash: "6a924010f1bc16757cb5d64832953a1fff59a370140b3dfc18639c34454a9aa0"},
      ]}},
  {slug: "saildrone", title: "A boat with no one aboard", theme: "robotics", src: "/images/2045/saildrone.webp", width: 1456, height: 816, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "An uncrewed sail drone pushing through a grey Pacific swell.",
    prompt: "photograph at sea in the grey Pacific, a far-future uncrewed ocean drone with a tall rigid orange-and-white wing sail cutting through a swell, small instrument masts, no one aboard, a container ship faint on the horizon, spray and low cloud, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 16:9 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "Saildrone uncrewed surface vessels (Saildrone)", status: "in-the-works",
      note: "Saildrone runs four classes of uncrewed surface vessels (Explorer, Voyager, Surveyor and Spectre), including the 7-metre Explorer; it will operate more than 75 worldwide in 2026, with 10 Explorers on a NOAA hurricane mission from July to November. It opened an EU headquarters in Copenhagen in August 2026, with build contracts including a first European-built 52-metre Spectre in the Netherlands.",
      sources: [
        {title: "Saildrone Launches 2026 Hurricane Mission to Support NOAA Rapid Intensification Research", publisher: "Saildrone", uri: "https://www.saildrone.com/media-room/press-releases/2026-noaa-hurricane-mission-launch", published: "2026-05-21", retrieved_at: "2026-12-30T01:19:33Z", content_hash: "dd114dedc1fda9c24d44ecf7bc0b3db95b8b8fb697577ccfba8e9a75ded8f692"},
        {title: "Saildrone Expands European Footprint for a Permanent Operational Presence in Europe", publisher: "Saildrone", uri: "https://www.saildrone.com/news/saildrone-expands-european-footprint-permanent-operational-presence-in-europe", published: "2026-08-18", retrieved_at: "2026-12-30T01:19:34Z", content_hash: "fe5b7a1a2ffabb59cb3b4cf792099c4ca77899c30c99a5edf6ceb72ef9281c85"},
      ]}},
  {slug: "starbase", title: "A row of rockets on the beach", theme: "space", src: "/images/2045/starbase.webp", width: 1456, height: 816, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "Steel rockets and launch towers standing along the Texas shore in the sea mist.",
    prompt: "telephoto photograph from a beach on the Texas Gulf coast at dawn, a far-future launch site, a gleaming stainless-steel rocket many storeys tall on its launch mount beside a tall launch tower, more rockets standing in a row, dunes and a beach road in the foreground, sea mist, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 16:9 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "Starbase and Starship (SpaceX), Texas", status: "in-the-works",
      note: "SpaceX launches Starship from Starbase, Texas. On Flight 16 (21–22 December 2026) the launch tower caught the first V3 Super Heavy booster minutes after liftoff and then caught the Ship after about 22 hours in orbit, the first time SpaceX recovered both stages; SpaceX expects its first Starship flight from Florida as soon as January 2027.",
      sources: [
        {title: "Starship Flight 16 Lifts Off, Booster Returns for a Catch", publisher: "SpacePolicyOnline.com", uri: "https://spacepolicyonline.com/news/starship-flight-16-lifts-off-booster-returns-for-a-catch/", published: "2026-12-21", retrieved_at: "2026-12-30T01:19:34Z", content_hash: "28967fd58b2f7c05340eab666b1b0ff06bca37f5a0a5f189c8eb89a4424da257"},
        {title: "SpaceX recovers its entire Starship launch vehicle for the first time", publisher: "Engadget", uri: "https://www.engadget.com/2354936/spacex-recovers-starship-launch-vehicle-first-time", published: "2026-12-22", retrieved_at: "2026-12-30T01:19:34Z", content_hash: "d81cefd70349ed1971e3f9e0a603cfcc8478b76895784d4119ce14376c3b9fda"},
      ]}},
  {slug: "ska", title: "A telescope of thousands of antennas", theme: "space", src: "/images/2045/ska.webp", width: 1456, height: 816, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "Antennas spread across the outback to the horizon, one survey truck on the track.",
    prompt: "telephoto photograph across the red outback of Western Australia at dusk, a far-future radio telescope of tens of thousands of small antennas like metal trees spread to the horizon in clusters, a lone white survey vehicle on a dirt track, spinifex, a vast sky, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 16:9 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "Square Kilometre Array (SKA Observatory)", status: "in-the-works",
      note: "Two radio telescopes under construction: SKA-Low in Western Australia, with about 70 stations of 256 antennas each installed by January 2026, and SKA-Mid in South Africa's Northern Cape, which reached first fringes with two 15 m dishes in January 2026 and will have 197 dishes including MeerKAT. Science verification is planned to begin in 2027.",
      sources: [
        {title: "SKAO's telescope in South Africa 'comes alive' with first fringes milestone", publisher: "SKA Observatory", uri: "https://www.skao.int/en/news/693/ska-mid-milestone", published: "2026-01-07", retrieved_at: "2026-12-30T01:19:35Z", content_hash: "4e722ba07abb5a2d88d0ba53c489dd5f51f85bcc12f05689afa1ce2cc90c7acd"},
      ]}},
  {slug: "axiom-station", title: "A commercial station in orbit", theme: "space", src: "/images/2045/axiom-station.webp", width: 928, height: 1232, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "A chain of white modules with a large window, the Earth below.",
    prompt: "photograph in low Earth orbit, a far-future commercial space station of several smooth white cylindrical modules joined together, a large observation window glowing warm, solar arrays spread wide, a crew capsule docking, the curve of the Earth below, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 3:4 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "Axiom Station (Axiom Space)", status: "in-the-works",
      note: "Axiom Space's commercial station begins with a Payload Power Thermal Module that first berths to the ISS, then is joined by Habitat One (four crew quarters), an airlock, Habitat Two and a research and manufacturing module with a windowed Earth observatory; Thales Alenia Space is welding the first module's primary structures. Peggy Whitson said in January 2026 the first module is slated for early 2028, with the habitat module months later.",
      sources: [
        {title: "Axiom Station", publisher: "Axiom Space", uri: "https://www.axiomspace.com/axiom-station", published: null, retrieved_at: "2026-12-30T01:19:35Z", content_hash: "f9c63b0c50c6efe16c164d892ebfe597d326c4b5dc785961a938f7451106966f"},
        {title: "Q&A: Axiom’s Peggy Whitson on space station assembly", publisher: "Aerospace America (AIAA)", uri: "https://aerospaceamerica.aiaa.org/qa-axioms-peggy-whitson-on-space-station-assembly/", published: "2026-01-12", retrieved_at: "2026-12-30T01:19:35Z", content_hash: "65fa1d15ed7f3fae05520dd5ed749dced0c3f48c39e73da27e1e09866eebf973"},
      ]}},
  {slug: "brightline-west", title: "A fast train down the interstate", theme: "everyday", src: "/images/2045/brightline-west.webp", width: 1456, height: 816, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "A high-speed train runs between the highway lanes through the Mojave at dusk.",
    prompt: "telephoto photograph from a desert hillside in the Mojave at dusk, a far-future sleek white high-speed train racing along a track in the median of a busy interstate highway, Joshua trees and mountains, car headlights in the lanes beside it, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 16:9 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "Brightline West high-speed rail (Brightline)", status: "in-the-works",
      note: "Planned 218-mile all-electric high-speed line from Las Vegas to Rancho Cucamonga, with stations in Apple Valley and Hesperia, at up to 200 mph and about 2 hours end to end. Early construction has started, but in October 2026 the company said it was still finalising a $6 billion federal loan before moving into full-scale construction; it still targets opening in 2029.",
      sources: [
        {title: "Go car-free, care-free", publisher: "Brightline West", uri: "https://www.brightlinewest.com/", published: null, retrieved_at: "2026-12-30T01:19:36Z", content_hash: "193dc4d1604f906e160737e9d2e11f74a9ada556a42bf6e4d5e15f214b66afe6"},
        {title: "Brightline West still waiting on federal funding for Las Vegas high-speed rail project", publisher: "FOX5 Las Vegas", uri: "https://www.fox5vegas.com/2026/10/27/brightline-west-still-waiting-federal-funding-las-vegas-high-speed-rail-project/", published: "2026-10-27", retrieved_at: "2026-12-30T01:19:36Z", content_hash: "cc42d91fcb4e0ed151addbf0485ee5bb40ee02ebd31ae0dc8605e6fd92924d56"},
      ]}},
  {slug: "autoflow-road", title: "A conveyor road for freight", theme: "everyday", src: "/images/2045/autoflow-road.webp", width: 1456, height: 816, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "Driverless freight carts running in a covered lane down the middle of the expressway.",
    prompt: "telephoto photograph from a hillside beside a Japanese expressway at dusk, a far-future automated freight lane running down the median, an endless line of small sleek driverless cargo carts carrying pallets in a covered track, trucks and cars in the lanes beside it, rice fields and a small town, mist in the valley, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 16:9 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "Autoflow Road (Tokyo–Osaka)", status: "planned",
      note: "Japan's transport ministry plans a dedicated lane in road space where unmanned, automated carriers move standardised freight around the clock between hubs on the Tokyo–Osaka corridor, aiming for trials on an under-construction stretch of the Shin-Tomei Expressway by FY2027 and a first pilot route in operation by the mid-2030s. For now it is at the test stage: seven selected companies and consortia ran FY2026 trials from October to December 2026 at a research test track in Tsukuba and at Narita Airport.",
      sources: [
        {title: "令和８年度自動物流道路の社会実装に向けた実証実験について～10月28日（水）より実証実験を開始します！～", publisher: "Ministry of Land, Infrastructure, Transport and Tourism (MLIT)", uri: "https://www.mlit.go.jp/report/press/road01_hh_002159.html", published: "2026-10-20", retrieved_at: "2026-12-30T01:23:37Z", content_hash: "f3b5b77b9254d831f3db74576a0060202415e0d777d504860c179ab9d4ac916b"},
        {title: "自動物流道路について", publisher: "Ministry of Land, Infrastructure, Transport and Tourism (MLIT)", uri: "https://www.mlit.go.jp/policy/shingikai/content/002050075.pdf", published: null, retrieved_at: "2026-12-30T01:23:37Z", content_hash: "9e2b6bb54e1642609ca6054b7ab44de1de31a367d310bf264fedfd49376fd50d"},
      ]}},
];

/** An AI-generated concept for a part of the forecast that no single real project stands for. It shows no real project. */
export type ConceptScene = Omit<GalleryScene, "project" | "forecasts" | "theme"> & {
  /** The section of /horizon-2045 it pictures: its anchor ID there and its heading. */
  pictures: {anchor: string; label: string};
};

// Concepts for the forecast's own sections (early sightings, arguments on the radar, the year slider and other
// people's forecasts). Kept apart from the wall, which shows only real projects, and labelled as concepts.
export const GALLERY_CONCEPTS: ConceptScene[] = [
  {slug: "concept-early-signs", title: "First lights", src: "/images/2045/concept-early-signs.webp", width: 1456, height: 816, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "Thousands of lamps still dark and a few already lit: early sightings of what each forecast says to watch for, with two clusters starting to spread.",
    prompt: "telephoto photograph at blue hour across a vast dark plain covered with thousands of small unlit lamps on thin posts stretching to the horizon, a few scattered lamps already glowing warm, two small clusters of lit lamps spreading outward, low mist, faint first light on the horizon, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 16:9 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    pictures: {anchor: "early-signs", label: "Early signs"}},
  {slug: "concept-radar", title: "Faint blips at the edge", src: "/images/2045/concept-radar.webp", width: 1024, height: 1024, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "A radar sweep with a few faint blips at its rim: arguments that several independent voices are making but that are not yet forecasts.",
    prompt: "documentary photograph of a quiet radar room at night, a large round radar screen with a slow sweep line, the centre empty and calm, a few faint blips just appearing at the outer edge, two operators in silhouette seen from behind, dim instrument lights, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 1:1 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    pictures: {anchor: "radar", label: "On the radar"}},
  {slug: "concept-pick-a-year", title: "A door for every year", src: "/images/2045/concept-pick-a-year.webp", width: 928, height: 1232, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "Doorways in a line, clear nearby and fading into fog: each year from now to 2045, where anything after today is a projection.",
    prompt: "telephoto photograph of a long straight line of tall open glass doorways standing in a calm shallow sea, the nearest sharp, each further one softer until the last dissolve into bright fog, one small figure walking along the line seen from behind, still water reflecting the frames, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 3:4 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    pictures: {anchor: "pick-a-year", label: "Pick a year"}},
  {slug: "concept-others", title: "Every sign points somewhere else", src: "/images/2045/concept-others.webp", width: 1024, height: 1024, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "Dozens of blank signposts aimed at different points on the horizon: other people's published forecasts out to 2047, which disagree with one another.",
    prompt: "telephoto photograph of a grassy hilltop at dawn crowded with dozens of old and new signposts, every arm blank, each pointing toward a slightly different spot on a wide hazy horizon, a valley of mist below, long soft shadows, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 1:1 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    pictures: {anchor: "others", label: "What others expect"}},
];

/** A scene taken off the wall because it shows no real project. Kept, with its prompt, because it was published. */
export type RetiredScene = Omit<GalleryScene, "project">;

/** The date the retired scenes came off the wall. */
export const GALLERY_RETIRED_ON = "2026-12-25";

// Scenes from the first batch that were pure invention. They were published here and elsewhere before the gallery
// moved to real projects only. They are no longer shown on the page (taken off on 2026-12-29), but each keeps its
// record, prompt and image file here so what was published stays on the record.
export const RETIRED_SCENES: RetiredScene[] = [
  {slug: "vertical-farm", title: "A farm forty stories tall", theme: "everyday", src: "/images/2045/vertical-farm.webp", width: 896, height: 1200, created: FIRST_BATCH, made: MAGNIFIC,
    caption: "Crops grown floor by floor in the city, tended by small drones.",
    prompt: `Vertical farm skyscraper in a 2045 city at night: dozens of glass floors of glowing green crops, small drones tending plants, rain-wet streets far below, faint mist. ${STYLE} with warm accents, high detail, no text, no logos.`},
  {slug: "meadow-monolith", title: "A datacenter in the Alps", theme: "compute", src: "/images/2045/meadow-monolith.webp", width: 896, height: 1200, created: FIRST_BATCH, made: MAGNIFIC,
    caption: "A white compute tower rising from an alpine meadow into the clouds; hikers and cows for scale.",
    prompt: `A colossal smooth white monolith datacenter tower in the year 2045 rising from a green alpine meadow straight into low clouds, a few hikers tiny at its base, cows grazing. ${DAYLIGHT}, soft natural daylight, crisp detail, editorial photography, no text, no logos.`},
  {slug: "kneeling-robot", title: "Service day", theme: "robotics", src: "/images/2045/kneeling-robot.webp", width: 1024, height: 1024, created: FIRST_BATCH, made: MAGNIFIC,
    caption: "A giant humanoid kneels in a sunflower field, wrapped in maintenance scaffolding.",
    prompt: `A giant humanoid robot kneeling in a sunflower field in 2045, wrapped in maintenance scaffolding, two farmers tiny at its feet, a tractor parked nearby, bright summer daylight, blue sky. ${DAYLIGHT}, crisp detail, editorial photography, no text, no logos.`},
  {slug: "salt-flat-maglev", title: "Across the salt flat", theme: "everyday", src: "/images/2045/salt-flat-maglev.webp", width: 896, height: 1200, created: FIRST_BATCH, made: MAGNIFIC,
    caption: "A white maglev mirrored in a film of water, pylons running to the horizon.",
    prompt: `A silent white maglev train in the year 2045 gliding above a vast white salt flat at noon, perfect mirror reflection in a thin layer of water, a single line of slender track pylons running to the horizon, enormous empty sky. ${DAYLIGHT}, bright natural daylight, crisp detail, editorial photography, no text, no logos.`},
  {slug: "headland-turbine", title: "Taller than the lighthouse", theme: "energy", src: "/images/2045/headland-turbine.webp", width: 1024, height: 1024, created: FIRST_BATCH, made: MAGNIFIC,
    caption: "A single giant turbine on an Atlantic headland, the old lighthouse dwarfed beside it.",
    prompt: `A single enormous white wind turbine in 2045 with blades longer than skyscrapers standing on a rocky Atlantic headland, an old lighthouse dwarfed beside it, sheep on the grass, clear bright daylight, calm sea. ${DAYLIGHT}, crisp detail, editorial photography, no text, no logos.`},
  {slug: "space-elevator", title: "The line into the sky", theme: "space", src: "/images/2045/space-elevator.webp", width: 896, height: 1200, created: FIRST_BATCH, made: MAGNIFIC,
    caption: "A space elevator tether rising from an ocean platform, a climber on its way up.",
    prompt: `A space elevator tether rising from a vast ocean platform straight up through the clouds at dusk in 2045, a climber car ascending, ships around the base, the thin line vanishing into a darkening sky. ${STYLE} with warm accents, high detail, no text, no logos.`},
  {slug: "field-robots", title: "Harvest without a driver", theme: "robotics", src: "/images/2045/field-robots.webp", width: 1024, height: 1024, created: FIRST_BATCH, made: MAGNIFIC,
    caption: "Electric field robots working the rows, a drone swarm overhead.",
    prompt: `Autonomous farming in 2045 at golden hour: slim electric field robots moving in rows through a wheat field, a swarm of small drones above, a distant agri-research station, long shadows. ${STYLE} with warm gold accents, high detail, no text, no logos.`},
  {slug: "coastal-city", title: "A coastal city at blue hour", theme: "cities", src: "/images/2045/coastal-city.webp", width: 1376, height: 768, created: FIRST_BATCH, made: MAGNIFIC,
    caption: "Towers with vertical gardens, a maglev viaduct, offshore wind on the horizon.",
    prompt: "Aerial photograph of a coastal megacity in the year 2045 at blue hour: slender towers with vertical gardens, a maglev line on a curved viaduct, offshore wind turbines on the horizon, a harbor of autonomous electric ships, drone traffic as faint light trails. Realistic architectural photography, overcast, muted desaturated graphite and grey-teal palette, deep shadows, calm and serious mood, wide shot, high detail, no text, no logos, no people in close-up."},
  {slug: "valley-dome", title: "A village under glass", theme: "cities", src: "/images/2045/valley-dome.webp", width: 1024, height: 1024, created: FIRST_BATCH, made: MAGNIFIC,
    caption: "A greenhouse dome over a whole highland village and its fields.",
    prompt: `An enormous glass greenhouse dome in 2045 covering an entire highland village and its fields in a green Scottish valley, morning mist, a single road winding in, sheep outside. ${DAYLIGHT}, soft natural daylight, crisp detail, editorial photography, no text, no logos.`},
  {slug: "drone-murmuration", title: "The morning flock", theme: "everyday", src: "/images/2045/drone-murmuration.webp", width: 896, height: 1200, created: FIRST_BATCH, made: MAGNIFIC,
    caption: "Delivery drones gather like starlings over an old stone square.",
    prompt: `Hundreds of small delivery drones gathering like a murmuration of starlings above an old European stone plaza on a clear morning in 2045, people on the square looking up, a cathedral in the background. ${DAYLIGHT}, soft natural daylight, crisp detail, editorial photography, no text, no logos.`},
  {slug: "desert-megacity", title: "A city built around its datacenter", theme: "cities", src: "/images/2045/desert-megacity.webp", width: 1376, height: 768, created: FIRST_BATCH, made: MAGNIFIC,
    caption: "A teal-lit compute campus at the center, towers ringed around it, a highway of light.",
    prompt: "Night aerial photograph of a 2045 desert megacity built around an enormous AI datacenter campus: grid of glowing data halls with faint teal lights, a ring of skyscrapers with rooftop solar, vast dark solar farms reflecting moonlight, a broad highway of autonomous vehicles leaving long light trails, desert mountains in silhouette. Realistic cinematic photography, very dark night sky in the upper half, muted graphite and teal palette with warm city light accents, high detail, no text, no logos."},
];

/** "2025-03-18" → "18 Mar 2025"; "2025-03" → "Mar 2025"; null → "undated". */
export function formatSourceDate(date: string | null): string {
  if (!date) return "undated";
  const [year, month, day] = date.split("-");
  if (!month) return year;
  const name = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][Number(month) - 1];
  return day ? `${Number(day)} ${name} ${year}` : `${name} ${year}`;
}

/** Each distinct tool and model used for the scenes and concepts on the page, in order of first use. */
export function galleryMakers(): GalleryMaker[] {
  const seen = new Map<string, GalleryMaker>();
  for (const {made} of [...GALLERY_SCENES, ...GALLERY_CONCEPTS]) seen.set(`${made.tool}|${made.model}`, made);
  return [...seen.values()];
}

/** The retired scenes, filtered by theme the same way as the wall. */
export function retiredScenes(theme?: string): RetiredScene[] {
  return GALLERY_THEMES.includes(theme as GalleryTheme) ? RETIRED_SCENES.filter((scene) => scene.theme === theme) : RETIRED_SCENES;
}

/** The forecasts a scene bears on, with the claim and year to link them by. Unknown IDs are dropped (the tests catch them). */
export function sceneForecasts(scene: GalleryScene): {id: string; claim: string; horizon: number}[] {
  return (scene.forecasts ?? []).flatMap((id) => {
    const forecast = FORECASTS.find((item) => item.id === id);
    return forecast ? [{id, claim: forecast.claim, horizon: forecast.horizon}] : [];
  });
}

export function galleryScenes(theme?: string): GalleryScene[] {
  return GALLERY_THEMES.includes(theme as GalleryTheme) ? GALLERY_SCENES.filter((scene) => scene.theme === theme) : GALLERY_SCENES;
}
