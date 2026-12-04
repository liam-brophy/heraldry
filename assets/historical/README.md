# Historical plates

Scans of historical armorials and pre-1929 book plates, for the zine and for page
imagery (the cover, section openers). **Not** for builder charges: those come
through `scripts/fetch-assets.mjs` and the manifest.

These are added **by hand**. Nothing here is scraped.

## What's allowed

| Source | OK? | Why |
|---|---|---|
| Plates from the Gutenberg titles (Fox-Davies 1909, Eve 1907, St John Hope 1913) | Yes | Published before 1929: public domain in the US. Check the Internet Archive scan's own page for any restriction on the *scan*. |
| Library of Congress scans (Grünenberg, Ortenburg) | Usually | Check the item's "Rights & Access" note. Use only items marked "no known restrictions". |
| Free Library of Philadelphia, Lewis E 17 on OPenn | Check | OPenn states a licence per collection; read it on the manuscript's page before using any image. |
| Bavarian State Library (BSB) scans | **No** | Many are CC BY-NC-SA. NC rules them out (the zine may be sold). |
| Anything with NC or ND, unclear rights, DeviantArt, stock sites, AI-generated images | **No** | |

## How to add one

1. Download the highest-resolution file the source offers.
2. Save it here as `assets/historical/<source>-<short-name>.<ext>`, e.g. `fox-davies-1909-plate-12.jpg`.
3. Add an entry to `assets/historical/plates.json` (create it if it isn't there yet):

   ```json
   {
     "file": "fox-davies-1909-plate-12.jpg",
     "title": "Plate XII: Lions",
     "source": "A. C. Fox-Davies, A Complete Guide to Heraldry (London: T. C. & E. C. Jack, 1909)",
     "url": "https://www.gutenberg.org/ebooks/41617",
     "rights": "Public domain (published 1909)",
     "credit": "Fox-Davies, A Complete Guide to Heraldry (1909), plate XII. Public domain."
   }
   ```

4. To use it on the site, export a web-sized copy to `public/images/` and reference it from a zine
   section's `images` frontmatter, with the same `credit` string.

## Credit line format

> *Title.* Author or maker, *Work* (place: publisher, year), plate/folio. Holding institution, if any. Rights statement.

Examples:

> Plate XII. A. C. Fox-Davies, *A Complete Guide to Heraldry* (1909). Public domain.

> fol. 23r. *Armorial*, Lewis E 17, Free Library of Philadelphia, via OPenn. TODO(liam): licence per OPenn.

## Texture

Engraving and woodcut texture belongs on *images*, not on the interface. If a plate needs cleaning,
keep the line work and drop the paper tone (no parchment backgrounds).
