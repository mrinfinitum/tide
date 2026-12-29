// One illustration per forecast, for its card under "Every forecast, by year". AI-generated and labelled as such:
// they picture the forecast as a scenario, never an observation. Each keeps the exact prompt and the tool that made
// it. A forecast without an image shows its card without one.

import {MAGNIFIC, type GalleryMaker} from "./gallery";

export type ForecastArt = {
  /** The forecast it illustrates (FC-…). */
  id: string;
  /** What the picture shows, for screen readers. */
  alt: string;
  prompt: string;
  /** Set once the image is generated and saved as /images/forecasts/<id>.webp. */
  image?: {src: string; width: number; height: number; created: string; made: GalleryMaker; edits?: string};
};

/** Shared by every prompt, so the set reads as one series. */
export const FORECAST_ART_STYLE = "Realistic cinematic photography, wide 16:9 frame, muted graphite and teal palette with one warm accent, soft volumetric light, calm and quiet, shallow depth of field, no text, no letters, no logos, no recognisable real people";

/** Every image in this set: generated on 29 Dec 2026 in Magnific's credit-free mode, 1376 × 768, saved as WebP. */
const MADE = {width: 1376, height: 768, created: "2026-12-29", made: MAGNIFIC, edits: "Converted from PNG to WebP (quality 82); no other changes"};

const art = (id: string, alt: string, scene: string): ForecastArt =>
  ({id, alt, prompt: `${scene}. ${FORECAST_ART_STYLE}.`, image: {src: `/images/forecasts/${id}.webp`, ...MADE}});

export const FORECAST_ART: ForecastArt[] = [
  // 01 · From browsing to delegation
  art("FC-2030-01", "A person at a kitchen table while a soft glowing assistant panel quietly completes errands for them",
    "Year 2030, a calm apartment kitchen at morning: a person drinks coffee while a translucent glowing panel above the table quietly works through a stack of routine errands, small floating cards for groceries, a doctor's appointment and a bill sliding into a finished pile"),
  art("FC-2035-01", "Robotic hands reading a sealed, stamped card at a building's door instead of peering through the windows",
    "Year 2035, a sleek service robot standing at the glass front door of a modern building, reading a small illuminated sealed card mounted beside the door that lists what the building offers, while the windows behind stay dark and untouched"),
  art("FC-2045-01", "A quiet public library of web pages, people browsing at leisure under high windows",
    "Year 2045, a vast quiet library hall where each tall shelf is a softly lit web page with layered panels, a few people strolling and reading at leisure, an auditor with a magnifying lens inspecting one page, high windows with afternoon light"),
  // 02 · Identity, storage and canonical resolution
  art("FC-2030-02", "A hand showing a glowing card that reveals only one line, the rest blurred",
    "Close up of a hand holding a translucent glass identity card to a scanner at a café counter; only one line on the card glows clearly as a single checkmark while everything else on the card is frosted and unreadable"),
  art("FC-2035-02", "Three luminous threads from a signpost, a fingerprint seal and a key converging on one document",
    "A dark archive room in 2035 where three luminous threads, one from a brass signpost, one from a glowing wax seal and one from an old key, converge and lock onto a single floating document, each thread a different shade of teal"),
  art("FC-2035-03", "A home safe that answers a question through a small hatch instead of opening its door",
    "A modern home data vault set into a living room wall, its heavy door closed; a small hatch opens and passes out a single glowing answer card to a courier robot waiting politely outside, the rest of the vault sealed"),
  art("FC-2045-02", "Engineers replacing old padlocks on a long chain of links with new crystalline locks",
    "Year 2045, a long suspension chain of glowing links stretching across a dark hall; engineers on lifts replace old rusted padlocks on the links with new crystalline locks, half the chain already done, half still old"),
  // 03 · Infrastructure, economics and fragmentation
  art("FC-2030-03", "A highway toll gate where streams of small delivery drones pay as they pass",
    "Night view of an elegant toll gantry over a data highway where streams of small glowing machine couriers pass through, each tapping a tiny light at the gate as it pays, a server hall visible beyond"),
  art("FC-2035-04", "Two small robots exchanging tiny coins of light at a market stall",
    "Year 2035, a futuristic covered market at dusk where two small service robots exchange tiny glowing coins at a stall, a regulated payment terminal with a soft teal light between them, people shopping in the background"),
  art("FC-2035-10", "A bank vault door being refitted with a new lattice-patterned lock",
    "A grand bank vault door in 2035 being refitted by technicians with a new lattice-patterned crystalline lock mechanism, the old round lock resting on a cart beside it, clean cold light"),
  art("FC-2045-03", "One lighthouse seen through three different windows, each showing a slightly different view",
    "Year 2045, a single lighthouse on a coast seen through three tall windows of a dark observation room, each window tinted differently and showing the same lighthouse from a slightly different angle, an observer comparing them"),
  // 04 · What breaks first
  art("FC-2030-04", "A key handed down a line of robots, each one widening the doorway it opens",
    "A long corridor of doors in 2030 where a line of service robots pass a glowing key hand to hand, and each door down the corridor is wider than the last, the final one opening onto a vault"),
  art("FC-2035-05", "A footbridge whose far end has crumbled away, a citation plaque still pointing across",
    "A misty canyon in 2035 with an elegant footbridge whose far end has crumbled away into fog, a brass plaque at the near end still pointing confidently across the gap, a person stopping at the edge"),
  art("FC-2045-04", "A hall of mirrors reflecting one light endlessly, with a single original document under glass",
    "Year 2045, a dark hall of mirrors where a single glowing ribbon of light is reflected endlessly into the distance, while in the foreground one original paper document, its surface blank and seen at a low angle, rests under a glass case with a lamp over it"),
  // 05 · Machines become software
  art("FC-2030-05", "Crates of batteries and magnets under customs seals at a port",
    "A container port at dusk in 2030 where stacked crates of batteries, rare-earth magnets and power chips are held behind a customs barrier with glowing seals, an inspector with a tablet, cranes in the background"),
  art("FC-2035-06", "Delivery robots, tractors and cars in a depot all receiving an overnight update",
    "Year 2035, a large depot at night where delivery robots, an autonomous tractor and parked electric cars glow faintly as they all receive the same overnight software update, thin lines of light reaching them from above"),
  art("FC-2035-07", "A robot picking a sensor module off a shelf like a spare part",
    "A clean parts store in 2035 where a robot technician lifts a compact camera and lidar perception module from a shelf of identical boxed modules, ready to fit it to a farm machine waiting outside"),
  art("FC-2045-05", "Humanoid robots in a test hall recording their own practice runs",
    "Year 2045, a vast test hall where humanoid robots practice tasks at many stations, folding cloth, stacking boxes, opening doors, each station logging glowing streams of recorded data that flow up to the ceiling"),
  // 06 · Agents do the work, including building AI
  art("FC-2030-06", "An office worker at a desk directing a ring of small glowing agent panels",
    "Year 2030, an ordinary office at midday where one worker at a desk calmly directs a ring of small floating translucent panels, each a different agent working on a task, a coffee cup and notebook beside them"),
  art("FC-2030-07", "Robot arms assembling a glowing neural model inside a lab",
    "A laboratory in 2030 where robotic arms and automated instruments assemble a glowing lattice representing a new AI model, a lone engineer watching from behind glass with a clipboard"),
  art("FC-2035-08", "A single human hand pressing a seal on a long queue of machine documents",
    "Year 2035, a quiet regulated sign-off room where a long conveyor of machine-prepared documents waits in line, and a single human hand presses an official seal on one, a guard and a clock on the wall"),
  art("FC-2035-09", "A company floor with a few people and hundreds of glowing agent workstations",
    "A wide open-plan company floor in 2035 with a handful of people at desks and hundreds of small glowing workstations stretching into the distance, each one an AI agent at work"),
  art("FC-2045-06", "A research campus at night where robotic labs run experiments in every window",
    "Year 2045, a research campus at night where every lit window shows automated laboratories running experiments on their own, a few scientists walking between buildings reviewing results on tablets"),
];

export const forecastArt = (id: string) => FORECAST_ART.find((entry) => entry.id === id);
