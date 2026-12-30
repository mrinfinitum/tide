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
  {slug: "desert-compute", title: "Compute with its own power plant", theme: "energy", src: "/images/2045/desert-compute.webp", width: 1456, height: 816, created: MIDJOURNEY_BATCH, made: MIDJOURNEY,
    caption: "Dark compute halls beside their own power plant on the Texas plains, solar fields around them.",
    prompt: "telephoto photograph across the flat Texas plains at dusk, a colossal far-future data centre campus beside its own power plant, seamless dark compute halls and tall turbine stacks with a thin plume, fields of solar panels and wind turbines stretching away, a farm road and a pickup truck tiny in the foreground, soft haze, muted near-monochrome colours, a few warm lights, matter-of-fact documentary photo, film grain --ar 16:9 --style raw --no text, logos --sref https://cdn.midjourney.com/53c72024-f256-474e-9998-e6ef767baf4a/0_0.png",
    project: {name: "Intersect co-located data center and power parks (Alphabet)", status: "in-the-works",
      note: "Intersect builds data centers next to their own dedicated gas and renewable generation. Alphabet agreed to buy it; the first co-located site with Google is under construction in Haskell County, Texas.",
      sources: [{title: "Alphabet Announces Agreement to Acquire Intersect to Advance U.S. Energy Innovation", publisher: "Alphabet Investor Relations", uri: "https://abc.xyz/investor/news/news-details/2025/Alphabet-Announces-Agreement-to-Acquire-Intersect-to-Advance-U-S--Energy-Innovation-2025-DVIuVDM9wW/", published: "2025-12-22", retrieved_at: RETRIEVED, content_hash: null}]}},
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

// Scenes from the first batch that were pure invention. They are off the wall but stay on the page, with their
// prompts, because they were published here and elsewhere before the gallery moved to real projects only.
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

/** Each distinct tool and model used across the gallery, concepts and retired scenes included, in order of first use. */
export function galleryMakers(): GalleryMaker[] {
  const seen = new Map<string, GalleryMaker>();
  for (const {made} of [...GALLERY_SCENES, ...GALLERY_CONCEPTS, ...RETIRED_SCENES]) seen.set(`${made.tool}|${made.model}`, made);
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
