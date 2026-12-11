# Heraldry: web companion

The web companion to a printed zine about heraldry. Static site built with Astro, with one
interactive island (the coat of arms builder, in Svelte).

<!-- TODO(liam): [ZINE TITLE], one-line description, live URL. -->

```bash
npm install
npm run dev          # http://localhost:4321
```

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Static build to `dist/` |
| `npm run preview` | Serve `dist/` locally |
| `npm run check` | TypeScript and Astro type check |
| `npm test` | Unit tests (Vitest): blazon, URL state, tincture rule, licence gate, tokens |
| `npm run test:e2e` | Playwright: every page, axe accessibility, keyboard-only builder run |
| `npm run fetch-assets` | Download, licence-check and catalogue charges (see below) |

On macOS 13 and older, Playwright's bundled Chromium won't install. Use your own Chrome instead:
`PW_CHANNEL=chrome npm run test:e2e`.

## Layout

```
src/
  styles/         tokens.css (colours, tinctures, type, space), fonts.css, type.css, layout.css
  site.ts         title, designers, the three-page nav, url() helper for the base path
  layouts/        Base.astro
  components/     LabeledRule, Term (glossary popover), Sidenote, Arms (static shield), Todo
  content/zine/   one .mdx per section/spread
  content/glossary/  one .md per blazon term
  data/           canting.json, charges.json (generated)
  lib/heraldry/   model, blazon, rules, url-state, random, geometry, render, export (pure TS, unit tested)
  islands/Builder/   the /make builder (Svelte 5)
  pages/          index (cover + the whole zine), make (builder + image credits), about (placeholder), 404
scripts/          fetch-assets.mjs, starter-charges.mjs, lib/ (licence gate, Commons client, SVG normaliser)
assets/           fetch-report.md, candidates.md, historical/ (hand-added plates)
public/charges/   normalised charge SVGs, by category
tests/e2e/        Playwright specs
```

## Design system

Everything lives in `src/styles/tokens.css`.

- **Two typefaces.** `--font-display` is MedievalSharp, a medieval face with Lombardic-style
  capitals, for the title and page and section headings. `--font-text` is Source Sans 3 for
  everything else, captions and buttons included. Both are SIL OFL, from
  [google/fonts](https://github.com/google/fonts), subset to Latin with `pyftsubset --layout-features='*'`
  so Source Sans 3 keeps its real small caps and old-style figures.
- **Swap a typeface**: change `--font-display` or `--font-text`, add its `@font-face` to
  `fonts.css` with the woff2 in `src/assets/fonts/`, and its licence to `public/fonts/licenses/`.
- **Colour rules**: vermilion and rose are 3.2:1 and 3.5:1 on paper. Use them for display type
  and fills only. `--vermilion-text` and `--rose-text` are the text-safe versions. `npm test`
  fails if a text pair drops below 4.5:1.
- **Tinctures** (`--or`, `--argent`, `--gules`, …) drive both the site and the builder. The hex
  values are mirrored in `src/lib/heraldry/tinctures.ts` for export, and a test keeps them in step.
- **The display face is display-only.** Large sizes, never body text.

## Adding zine sections

Add `src/content/zine/NN-slug.mdx`:

```mdx
---
title: The grammar of blazon
order: 3                # sort order on the home page
spread: "06–09"         # pages in print
summary: One line, used as the section's description.
images:
  - { src: /images/plate-12.jpg, alt: "…", caption: "…", credit: "Fox-Davies (1909). Public domain." }
credits: ["Photography: …"]
placeholder: false      # true shows a TODO banner
---

Text. A glossary term: <Term id="bend">bend</Term>.
An aside in the margin.<Sidenote>Shown beside the line on wide screens, inline on phones.</Sidenote>
A link that respects the base path: <Link href="/make">Make Your Arms</Link> (or plain [markdown](/make)).
```

`Term`, `Sidenote` and `Link` are available in every section without importing them.
`<Term id="…">` must match a file in `src/content/glossary/`. To add a term, create
`src/content/glossary/<id>.md` with `term`, optional `note`, and an optional `illustration`:
an arms token, the same `?arms=` value the builder puts in its URL.

## The builder

`/make` is one Svelte island over plain TypeScript modules:

- `random.ts`: the Randomize button. Random structure, then tinctures chosen to keep the rule of
  tincture, drawn from the charges the picker is showing (so the licence filter applies).

- `model.ts`: the arms object and which counts and arrangements each layout allows.
- `blazon.ts`: arms → blazon. Order, shared tinctures ("between two mullets Or"), chief and
  bordure last, "on a bend … of the field", the unspoken two-and-one.
- `rules.ts`: rule-of-tincture warnings. They warn and never block.
- `url-state.ts`: arms ⇄ `?arms=1_heater_az_bend.or_mullet.ar.2.f.d`, readable and versioned.
- `render.ts` / `geometry.ts`: one SVG renderer for the builder, static pages and export.
  Shapes, divisions and ordinaries are clipped to the shield; charges are `<use>` of inlined
  `<symbol>`s; tinctures are CSS variables on screen and hex values in exported files.
- `export.ts`: SVG with the blazon and credits in RDF `<metadata>`, and a PNG made from that SVG.

**Reverse mode (stretch, not built yet).** I looked at [`jbowtie/blazonry`](https://github.com/jbowtie/blazonry):
its parser is a 225-line hand-written recursive-descent parser (MIT). The repo was archived in
March 2025, the parser has no error reporting, and it produces its own AST, which we'd have to map
onto our model. Our vocabulary is small and closed, so I'd write a parser against `model.ts`,
borrowing blazonry's token tables (MIT, with credit), and test it as a round trip:
`parse(blazon(arms))` should equal `arms`. TODO(liam): go/no-go.

## Charges: adding and curating

The manifest `src/data/charges.json` is the single source of truth. The builder picker,
the image credits at the foot of `/make` and export attributions are all generated from it.

- **Starter set** (12 geometric charges, CC0, drawn in code): `node scripts/starter-charges.mjs`.
- **Third-party set** (35 charges, public domain, from the
  [SVG redrawings of Fox-Davies's 1909 plates](https://commons.wikimedia.org/wiki/Category:SVG_versions_of_images_from_Complete_Guide_to_Heraldry_(book))
  on Wikimedia Commons): `npm run fetch-assets`.

To curate:

1. `npm run fetch-assets -- --discover` crawls the configured Commons categories and the enabled
   GitHub sources, and writes `assets/candidates.md`: every file with its licence verdict.
2. Add the ones you want to `commons.picks` in `scripts/assets.config.mjs` (slug, name, blazon
   term, category, tags), or delete picks to drop them.
3. `npm run fetch-assets`, then review `assets/fetch-report.md`. ⚑ marks style flags
   (huge files, odd proportions, gradients, nothing to tint) and the manifest's `styleFlag` records them.
4. To hide a charge without deleting it, set `"hidden": true` on its manifest entry. Hand edits to
   `name`, `blazonTerm`, `blazonPlural`, `category`, `tags`, `styleFlag` and `hidden` survive a re-fetch.

The normaliser (SVGO) strips editor data, prefixes ids per charge, and recolours: light fills become
`currentColor` (the part that takes the tincture) and dark fills and strokes become ink. It then
squares the viewBox.

## How licensing is enforced

- **One gate.** `scripts/lib/license.mjs` normalises every licence string. It accepts public domain,
  CC0, CC BY and CC BY-SA. It refuses NC, ND, GPL/GFDL (code and documentation licences), "fair use"
  and anything it doesn't recognise. Unclear means skip and log, never guess. It's unit tested in
  `scripts/lib/license.test.mjs`.
- **Per file, not per repo.** GitHub sources are judged file by file, from metadata inside each SVG.
  A repo's code licence (MIT, GPL) is never assumed to cover its artwork. Status when last checked
  (2026-12-04):
  - **DrawShield**: off. The repo is GPL-3.0 and the charges carry no per-file licence.
  - **blazonry**: off. The README says the art "should be presumed" CC BY-SA. Your call; see
    `scripts/assets.config.mjs`.
  - **Armoria**: scanned file by file. Many of its charges are CC BY-NC-SA and get refused.
- **No asset without an entry.** The manifest writer refuses entries missing source, author,
  licence, licence URL or attribution.
- **ShareAlike.** If an export uses a CC BY-SA charge, the builder says so next to the export
  buttons, and the SVG metadata carries the BY-SA licence. Every entry has `shareAlike` and
  `unrestricted` flags. The builder's "Only drawings with no conditions" checkbox filters to
  public domain and CC0.
- **Never pull from**: the moodboard sheets, DeviantArt, HeraldicArt.org, stock sites, NC-licensed
  manuscript scans (e.g. the Bavarian State Library), or anything AI-generated.
- **Historical plates** are hand-added: see `assets/historical/README.md`.

## Deploying

The site is fully static (`dist/`). `.github/workflows/ci.yml` type-checks, runs the unit and
Playwright tests on every push and PR, and deploys `main` to GitHub Pages.

1. On GitHub: Settings → Pages → Source: **GitHub Actions**.
2. Without a custom domain the site is served from `https://liam-brophy.github.io/heraldry/`, and
   the workflow sets `BASE=/heraldry/` for you.
3. With a custom domain (TODO(liam): `[e.g. heraldry.liam.site]`): add it in Settings → Pages, then
   set repository **variables** `SITE=https://your.domain` and `BASE=/`.

Netlify or Cloudflare Pages work too: build command `npm run build`, output `dist`, and set
`SITE` (and `BASE=/`) as environment variables.

## Open TODOs

`grep -rn "TODO(liam)" --exclude-dir=node_modules .` lists every content decision still to make:
title, designer names, final display face, the interactive reading experience on /about,
cover image, and the licence for arms that use no third-party art.
