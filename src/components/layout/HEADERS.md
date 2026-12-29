# Page header standard

Every section page opens with one header, built with `PageHero` (`page-hero.tsx`). Record pages, tracker
profiles, the threat index and the home page have their own headers, but they follow the same rules below.
Don't build a header by hand. If a page needs something `PageHero` can't do, add that to `PageHero`.

## 1. The panel

- It is a dark glow panel in both themes (`glow-panel glow-soft hero-frame`), with corner ticks and a faint grid.
- Its colour tone (`tone`) belongs to the page and never carries a meaning:
  - blue: news, money and energy;
  - violet: people, tools and the arts;
  - teal: verified records;
  - amber: forecasts;
  - green: reference pages.
- Inside the panel, the status colours keep their site-wide meanings:
  - teal: verified;
  - amber: scenario;
  - rust: risk or stale.
- The panel is full width, `rounded-panel`, and has nothing above it but the site navigation.

## 2. The left column: the words

In order:

1. **Eyebrow** (`kicker`): a dot in the tone colour, then what the page is, with a live count where there is one
   ("373 threat-relevant stories · 27 publishers · last 7 days").
2. **Title** (`display`, clamp 2.3–3.75rem, weight 300). Two to four words, in sentence case.
3. **Lede**: one or two sentences, at most about 45 words, in `text-inverse-muted`. It says what the page covers and
   where its data comes from.
4. **Stats** (optional, at most three): figures the page is about. They sit in ruled columns on one baseline from
   `sm`, and as label-and-value rows on phones. Never put a decorative number here.
5. **Actions** (optional): one or two pills or a search form.
6. **Note** (optional): when the data was checked, and anything stale, in rust (`#ff8a9a`).
7. **Collage strip**: only when the right side holds a chart (see 4).

## 3. The right column: one visual

Use one of these, in this order of preference:

- **An instrument.** The page's own data as a chart, ring or dial. For example:
  - the news desk's stories per day;
  - the Arts ring of every tool by medium;
  - the energy grid gauge;
  - the economics ring;
  - the forecast countdown.

  An instrument:
  - draws only figures computed outside the component (in `src/lib`, with tests);
  - labels its units;
  - has a text alternative (an `sr-only` table, or an SVG `<title>`);
  - has a one-line caption saying what it counts.
- **A collage.** For a page whose data has no headline picture, `collage="<page>"` layers three or four
  AI-generated 2045 scenes on the right. They are cut into an arch, a circle, a tilted card and a pill, tinted
  toward the tone colour, with a halftone field and an orbit line.
- **Nothing.** Legal and settings pages get the compact header, with words only.

## 4. Imagery and its label (the collage)

- Images come only from the 2045 gallery's live wall (`GALLERY_SCENES` in `src/lib/frontier/gallery.ts`), never
  from its retired scenes, which were pure invention. The gallery records:
  - each image's prompt;
  - the model and date that made it;
  - the real project it illustrates, with sources.

  Pick scenes per page in `HERO_COLLAGES` (`src/lib/frontier/hero-collage.ts`). The tests check that every scene
  exists, records how it was made, and appears on only one page, so neighbouring pages look different.
- Every collage says so in its own caption: "Concept images of 2045, AI-generated". It names each scene, and each
  name links to the scene's gallery entry. Never use a collage without that caption, never crop the caption off,
  and never hide it on phones.
- Choose scenes that belong to the page's subject:
  - energy scenes for Energy;
  - payments and compute for Markets.

  If the gallery has nothing that fits, make the scene for the gallery first, with its prompt and sources. Never
  borrow an unrelated one.
- Never use an AI image on a page whose point is that nothing on it is imagined. That means Records, record pages,
  the Threat index, the Taxonomy and the Releases. Use an instrument there. The News desk gets none either, because its
  stories are never given a stand-in picture.
- Never use another maker's work (for example, a tool's sample output) as header art.
- With an instrument on the right, the collage becomes the small strip under the text: three cut-outs, with the
  same caption and links.

## 5. Phones (below `lg`)

- One column: the words, then the visual. A page whose chart is the headline can set `leadVisual` to put it above
  the title (the tracker ring).
- Stats become label-and-value rows.
- Chart text must stay at least 11px once the SVG is scaled down. Raise SVG label sizes under `max-sm:` rather than
  shrinking the chart.
- Nothing scrolls sideways at 320px. Check with the overflow sweep at 320, 375, 768, 1024 and 1440.

## 6. What follows the header

The first block after the header must not look like the header. Use a light surface (`card`), not another dark
glow panel. The news desk's front page is the model: a light card, the lead story set in type, and "Also just in"
beside it.

## Checklist before shipping a header

- [ ] Built with `PageHero`; tone chosen from the list above.
- [ ] Eyebrow, title and lede within the limits above; stats are real figures with units.
- [ ] One visual: an instrument (data from `src/lib`, tested, with a text alternative) or a collage (gallery
      scenes, with the AI-generated caption and links).
- [ ] Stale data is marked in rust.
- [ ] Checked at 1440 and 375 in light and dark, with no sideways scroll at 320.
