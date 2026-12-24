// Scenes from 2045: AI-generated concept images. None of these places exist; each is an illustration of where
// present-day trends could lead, kept with the exact prompt and model that produced it so it can be reproduced.

export const GALLERY_THEMES = ["cities", "compute", "energy", "robotics", "space", "everyday"] as const;
export type GalleryTheme = typeof GALLERY_THEMES[number];

export const GALLERY_THEME_LABELS: Record<GalleryTheme, string> = {
  cities: "Cities", compute: "Compute", energy: "Energy", robotics: "Robotics", space: "Space", everyday: "Everyday life",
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
};

/** How every scene was made. */
export const GALLERY_PROVENANCE = {
  tool: "Magnific image generator (credit-free mode)",
  model: "Google Nano Banana 2.1",
  created: "2026-12-24",
} as const;

const STYLE = "Realistic cinematic photography, muted graphite and teal palette";
const DAYLIGHT = "Photorealistic, surreal sense of scale, clean minimal composition";

// Ordered for the collage: wide, tall and square images alternate so the columns stay balanced.
export const GALLERY_SCENES: GalleryScene[] = [
  {slug: "desert-city", title: "A datacenter city at twilight", theme: "cities", src: "/images/hero-2045.webp", width: 1376, height: 768,
    caption: "Hyperscale compute halls in the foreground, a solar- and wind-powered skyline behind.",
    prompt: `Wide low-angle aerial photograph at twilight of a 2045 desert city where a massive AI datacenter dominates the foreground: monolithic dark halls with solar roofs and rows of cooling units, beyond it a skyline of futuristic towers powered by solar and wind, endless panels on the desert floor, faint drone light trails in the sky. ${STYLE}, sand and teal palette, dark twilight sky filling the upper half, high detail, no text, no logos, no people.`},
  {slug: "vertical-farm", title: "A farm forty storeys tall", theme: "everyday", src: "/images/2045/vertical-farm.webp", width: 896, height: 1200,
    caption: "Crops grown floor by floor in the city, tended by small drones.",
    prompt: `Vertical farm skyscraper in a 2045 city at night: dozens of glass floors of glowing green crops, small drones tending plants, rain-wet streets far below, faint mist. ${STYLE} with warm accents, high detail, no text, no logos.`},
  {slug: "meadow-monolith", title: "A datacenter in the Alps", theme: "compute", src: "/images/2045/meadow-monolith.webp", width: 896, height: 1200,
    caption: "A white compute tower rising from an alpine meadow into the clouds; hikers and cows for scale.",
    prompt: `A colossal smooth white monolith datacenter tower in the year 2045 rising from a green alpine meadow straight into low clouds, a few hikers tiny at its base, cows grazing. ${DAYLIGHT}, soft natural daylight, crisp detail, editorial photography, no text, no logos.`},
  {slug: "compute-hall", title: "Inside a compute hall", theme: "compute", src: "/images/2045/compute-hall.webp", width: 1376, height: 768,
    caption: "Liquid-cooled racks to the vanishing point, serviced by robot arms on overhead rails.",
    prompt: `Wide photograph inside an immense AI compute hall in the year 2045: endless aisles of liquid-cooled server racks with faint teal status lights, slim robotic maintenance arms on overhead rails, polished concrete floor, haze, deep perspective toward a vanishing point. Realistic cinematic photography, dim moody light, muted graphite and teal palette, lots of dark negative space in the upper half, high detail, no text, no logos, no people.`},
  {slug: "microgrid", title: "A neighbourhood that is its own power plant", theme: "energy", src: "/images/2045/microgrid.webp", width: 1024, height: 1024,
    caption: "Solar roofs, home batteries and small turbines sharing power street by street.",
    prompt: "Top-down aerial photograph of a 2045 neighbourhood microgrid: rooftops covered in dark solar tiles, home battery units, small vertical wind turbines, tree-lined streets with autonomous shuttles, geometric pattern. Realistic photography, muted graphite and teal palette with warm accents, high detail, no text, no logos."},
  {slug: "kneeling-robot", title: "Service day", theme: "robotics", src: "/images/2045/kneeling-robot.webp", width: 1024, height: 1024,
    caption: "A giant humanoid kneels in a sunflower field, wrapped in maintenance scaffolding.",
    prompt: `A giant humanoid robot kneeling in a sunflower field in 2045, wrapped in maintenance scaffolding, two farmers tiny at its feet, a tractor parked nearby, bright summer daylight, blue sky. ${DAYLIGHT}, crisp detail, editorial photography, no text, no logos.`},
  {slug: "robot-caretaker", title: "The morning shop", theme: "robotics", src: "/images/2045/robot-caretaker.webp", width: 896, height: 1200,
    caption: "A humanoid caretaker walks home with the groceries; delivery pods wait at the kerb.",
    prompt: `A humanoid robot caretaker walking down a quiet tree-lined residential street at dawn in 2045, carrying groceries, small autonomous delivery pods parked at the curb, soft fog, solar tiles on the houses. ${STYLE} with warm accents, high detail, no text, no logos.`},
  {slug: "orbit", title: "The night side, from orbit", theme: "space", src: "/images/2045/orbit.webp", width: 1376, height: 768,
    caption: "City lights under the arcs of satellite constellations; an orbital solar array in silhouette.",
    prompt: `Photograph from low Earth orbit in the year 2045: the night side of Earth with city lights, a dense constellation of satellites as fine glowing lines arcing over the horizon, a vast thin space-based solar array in the foreground silhouette. ${STYLE}, deep black space filling the upper half, high detail, no text, no logos.`},
  {slug: "salt-flat-maglev", title: "Across the salt flat", theme: "everyday", src: "/images/2045/salt-flat-maglev.webp", width: 896, height: 1200,
    caption: "A white maglev mirrored in a film of water, pylons running to the horizon.",
    prompt: `A silent white maglev train in the year 2045 gliding above a vast white salt flat at noon, perfect mirror reflection in a thin layer of water, a single line of slender track pylons running to the horizon, enormous empty sky. ${DAYLIGHT}, bright natural daylight, crisp detail, editorial photography, no text, no logos.`},
  {slug: "ring-city", title: "A planned city in the desert", theme: "cities", src: "/images/2045/ring-city.webp", width: 1376, height: 768,
    caption: "Concentric districts laced with solar fields, two solar power towers on the horizon.",
    prompt: "High altitude aerial photograph of a sprawling solar-powered urban metropolis in a desert in the year 2045, seen at blue hour: concentric districts of towers and parks, a giant low datacenter complex the size of a city district with cooling systems venting faint steam, solar canopies over every street, concentrated solar power towers glowing softly on the outskirts. Realistic architectural photography, dark sky across the top third, muted desaturated graphite and teal palette, serious mood, high detail, no text, no logos."},
  {slug: "fusion-hall", title: "A fusion plant at work", theme: "energy", src: "/images/2045/fusion-hall.webp", width: 896, height: 1200,
    caption: "A toroidal reactor ringed with magnets; two engineers on the gantry for scale.",
    prompt: `Interior of a 2045 fusion power plant: an enormous toroidal reactor chamber ringed with superconducting magnets and cables, two engineers tiny for scale on a gantry, soft violet-teal plasma glow through a viewport. ${STYLE}, high detail, no text, no logos.`},
  {slug: "headland-turbine", title: "Taller than the lighthouse", theme: "energy", src: "/images/2045/headland-turbine.webp", width: 1024, height: 1024,
    caption: "A single giant turbine on an Atlantic headland, the old lighthouse dwarfed beside it.",
    prompt: `A single enormous white wind turbine in 2045 with blades longer than skyscrapers standing on a rocky Atlantic headland, an old lighthouse dwarfed beside it, sheep on the grass, clear bright daylight, calm sea. ${DAYLIGHT}, crisp detail, editorial photography, no text, no logos.`},
  {slug: "robot-floor", title: "Where the humanoids are made", theme: "robotics", src: "/images/2045/robot-floor.webp", width: 1376, height: 768,
    caption: "Rows of half-built humanoid robots on gantries in a hazy assembly hall.",
    prompt: `Wide photograph of a humanoid robot assembly floor in the year 2045: long rows of identical half-finished humanoid robots on gantries, precise robotic arms, a few work lamps, dark industrial hall, haze, deep perspective. ${STYLE}, low key lighting, dark negative space in the upper half, high detail, no text, no logos, no humans.`},
  {slug: "space-elevator", title: "The line into the sky", theme: "space", src: "/images/2045/space-elevator.webp", width: 896, height: 1200,
    caption: "A space elevator tether rising from an ocean platform, a climber on its way up.",
    prompt: `A space elevator tether rising from a vast ocean platform straight up through the clouds at dusk in 2045, a climber car ascending, ships around the base, the thin line vanishing into a darkening sky. ${STYLE} with warm accents, high detail, no text, no logos.`},
  {slug: "desert-compute", title: "Compute that runs on sunlight", theme: "energy", src: "/images/2045/desert-compute.webp", width: 1376, height: 768,
    caption: "Data halls in a sea of solar panels, autonomous trucks streaking past at night.",
    prompt: `Aerial photograph at night of a vast desert solar and AI compute complex in the year 2045: endless fields of solar panels reflecting moonlight, long low data halls with faint teal lights, battery storage blocks, a straight road with autonomous trucks leaving light trails, mountains on the horizon. Realistic architectural photography, deep shadows, muted graphite and teal palette, dark sky in the upper half, high detail, no text, no logos.`},
  {slug: "field-robots", title: "Harvest without a driver", theme: "robotics", src: "/images/2045/field-robots.webp", width: 1024, height: 1024,
    caption: "Electric field robots working the rows, a drone swarm overhead.",
    prompt: `Autonomous farming in 2045 at golden hour: slim electric field robots moving in rows through a wheat field, a swarm of small drones above, a distant agri-research station, long shadows. ${STYLE} with warm gold accents, high detail, no text, no logos.`},
  {slug: "coastal-city", title: "A coastal city at blue hour", theme: "cities", src: "/images/2045/coastal-city.webp", width: 1376, height: 768,
    caption: "Towers with vertical gardens, a maglev viaduct, offshore wind on the horizon.",
    prompt: "Aerial photograph of a coastal megacity in the year 2045 at blue hour: slender towers with vertical gardens, a maglev line on a curved viaduct, offshore wind turbines on the horizon, a harbor of autonomous electric ships, drone traffic as faint light trails. Realistic architectural photography, overcast, muted desaturated graphite and grey-teal palette, deep shadows, calm and serious mood, wide shot, high detail, no text, no logos, no people in close-up."},
  {slug: "valley-dome", title: "A village under glass", theme: "cities", src: "/images/2045/valley-dome.webp", width: 1024, height: 1024,
    caption: "A greenhouse dome over a whole highland village and its fields.",
    prompt: `An enormous glass greenhouse dome in 2045 covering an entire highland village and its fields in a green Scottish valley, morning mist, a single road winding in, sheep outside. ${DAYLIGHT}, soft natural daylight, crisp detail, editorial photography, no text, no logos.`},
  {slug: "seabed-datacenter", title: "Servers on the seabed", theme: "compute", src: "/images/2045/seabed-datacenter.webp", width: 896, height: 1200,
    caption: "Sealed datacenter modules cooled by the ocean, fish drifting past.",
    prompt: `Underwater datacenter modules resting on the seabed in 2045: long sealed cylinders with faint teal status lights, cables running into the dark, a school of fish passing, light rays from the surface far above. ${STYLE}, high detail, no text, no logos.`},
  {slug: "photonic-chip", title: "Light instead of electrons", theme: "compute", src: "/images/2045/photonic-chip.webp", width: 1376, height: 768,
    caption: "A photonic chip up close: waveguides carrying light across the silicon.",
    prompt: "Extreme close-up macro photograph of a 2045 photonic AI chip: a silicon wafer surface with intricate microscopic waveguides carrying faint teal light, shallow depth of field, reflections, dark background fading to black at the top. Realistic macro photography, low key lighting, muted graphite and teal palette, high detail, no text, no logos."},
  {slug: "maglev-hall", title: "The morning train", theme: "everyday", src: "/images/2045/maglev-hall.webp", width: 896, height: 1200,
    caption: "A timber-and-glass maglev station; luggage robots follow their travellers.",
    prompt: `A 2045 maglev transit hall: a vast vaulted station of timber ribs and glass, a sleek train gliding in, a few travellers with small luggage robots, early morning light and long shadows. Realistic cinematic architectural photography, muted graphite and teal palette with warm accents, high detail, no text, no logos.`},
  {slug: "drone-murmuration", title: "The morning flock", theme: "everyday", src: "/images/2045/drone-murmuration.webp", width: 896, height: 1200,
    caption: "Delivery drones gather like starlings over an old stone square.",
    prompt: `Hundreds of small delivery drones gathering like a murmuration of starlings above an old European stone plaza on a clear morning in 2045, people on the square looking up, a cathedral in the background. ${DAYLIGHT}, soft natural daylight, crisp detail, editorial photography, no text, no logos.`},
  {slug: "desert-megacity", title: "A city built around its datacenter", theme: "cities", src: "/images/2045/desert-megacity.webp", width: 1376, height: 768,
    caption: "A teal-lit compute campus at the centre, towers ringed around it, a highway of light.",
    prompt: "Night aerial photograph of a 2045 desert megacity built around an enormous AI datacenter campus: grid of glowing data halls with faint teal lights, a ring of skyscrapers with rooftop solar, vast dark solar farms reflecting moonlight, a broad highway of autonomous vehicles leaving long light trails, desert mountains in silhouette. Realistic cinematic photography, very dark night sky in the upper half, muted graphite and teal palette with warm city light accents, high detail, no text, no logos."},
  {slug: "arctic-datacenter", title: "Cooling with the cold", theme: "compute", src: "/images/2045/arctic-datacenter.webp", width: 1376, height: 768,
    caption: "Snow-buried halls venting steam under an aurora at polar night.",
    prompt: "Photograph of an arctic data center campus in the year 2045 at polar night: low dark buildings half buried in snow, heat exchangers venting soft steam, a fjord, a faint green-teal aurora across a deep dark sky that fills the upper half. Realistic architectural photography, quiet and serious mood, muted graphite and teal palette, high detail, no text, no logos, no people."},
  {slug: "tech-campus", title: "A campus with its own star", theme: "energy", src: "/images/2045/tech-campus.webp", width: 1376, height: 768,
    caption: "Data halls with solar roofs beside a glass fusion research dome.",
    prompt: "Aerial photograph of a vast futuristic technology campus in the year 2045 at dusk: rows of modular AI data center halls with solar roofs, cooling towers, a glass fusion research dome, transmission lines, autonomous electric freight vehicles on clean roads, drone corridors. Realistic architectural photography, overcast soft light, muted desaturated graphite and grey-teal palette, deep shadows, wide shot, high detail, calm and serious mood, no text, no logos, no people in close-up."},
];

export function galleryScenes(theme?: string): GalleryScene[] {
  return GALLERY_THEMES.includes(theme as GalleryTheme) ? GALLERY_SCENES.filter((scene) => scene.theme === theme) : GALLERY_SCENES;
}
