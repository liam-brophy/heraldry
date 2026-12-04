/**
 * What fetch-assets pulls, and from where. This file is the curation surface:
 * add a Commons file to `picks` to import it, delete it to drop it.
 *
 * Run `npm run fetch-assets -- --discover` to list every licence-clean file in
 * the Commons categories (written to assets/candidates.md) and pick from there.
 */

export const commons = {
  /** Crawled by --discover. */
  categories: [
    { title: 'Category:SVG versions of images from Complete Guide to Heraldry (book)', depth: 0 },
    { title: 'Category:SVG coat of arms elements - charges', depth: 1 },
    { title: 'Category:SVG coat of arms elements - fur', depth: 0 },
  ],

  /**
   * The curated set. Mostly one consistent series: Fox-Davies's 1909 plates,
   * redrawn as SVG on Commons ("Coa Illustration Elements …"), public domain.
   * blazonTerm is the singular term used in blazon.
   */
  picks: [
    // Beasts
    { file: 'Coa Illustration Elements Animal Lion Passant.svg', slug: 'lion-passant', name: 'Lion passant', blazonTerm: 'lion passant', category: 'beasts', tags: ['lion', 'leo', 'lyon', 'leon', 'cat'] },
    { file: 'Coa Illustration Elements Animal Wolf Passant.svg', slug: 'wolf-passant', name: 'Wolf passant', blazonTerm: 'wolf passant', category: 'beasts', tags: ['wolf', 'wolfe', 'lupus', 'lowe'] },
    { file: 'Coa Illustration Elements Animal Bear Passant.svg', slug: 'bear-passant', name: 'Bear passant', blazonTerm: 'bear passant', category: 'beasts', tags: ['bear', 'baer', 'bjorn', 'barnard'] },
    { file: 'Coa Illustration Elements Animal Boar Passant.svg', slug: 'boar-passant', name: 'Boar passant', blazonTerm: 'boar passant', category: 'beasts', tags: ['boar', 'swine', 'hogg'] },
    { file: 'Coa Illustration Elements Animal Stag Trippant.svg', slug: 'stag-trippant', name: 'Stag trippant', blazonTerm: 'stag trippant', category: 'beasts', tags: ['stag', 'hart', 'deer', 'hirsch'] },
    { file: 'Coa Illustration Elements Animal Talbot Passant.svg', slug: 'talbot-passant', name: 'Talbot passant', blazonTerm: 'talbot passant', category: 'beasts', tags: ['dog', 'hound', 'talbot'] },
    { file: 'Coa Illustration Elements Animal Fox Passant.svg', slug: 'fox-passant', name: 'Fox passant', blazonTerm: 'fox passant', category: 'beasts', tags: ['fox', 'fuchs', 'todd'] },
    { file: 'Coa Illustration Elements Animal Rabbit Couchant.svg', slug: 'coney-couchant', name: 'Coney couchant', blazonTerm: 'coney couchant', category: 'beasts', tags: ['rabbit', 'coney', 'cunningham'] },
    // Monsters
    { file: 'Coa Illustration Elements Animal Dragon Passant.svg', slug: 'dragon-passant', name: 'Dragon passant', blazonTerm: 'dragon passant', category: 'monsters', tags: ['dragon', 'drake'] },
    { file: 'Coa Illustration Elements Animal Wyvern Rampant.svg', slug: 'wyvern', name: 'Wyvern', blazonTerm: 'wyvern', category: 'monsters', tags: ['wyvern', 'dragon'] },
    { file: 'Coa Illustration Elements Animal Griffin Passant.svg', slug: 'griffin-passant', name: 'Griffin passant', blazonTerm: 'griffin passant', category: 'monsters', tags: ['griffin', 'griffith', 'gryphon'] },
    { file: 'Coa Illustration Elements Animal Pegasus Passant.svg', slug: 'pegasus', name: 'Pegasus', blazonTerm: 'pegasus', blazonPlural: 'pegasi', category: 'monsters', tags: ['horse', 'winged'] },
    { file: 'Coa Illustration Elements Phoenix.svg', slug: 'phoenix', name: 'Phoenix', blazonTerm: 'phoenix', category: 'monsters', tags: ['fire', 'bird', 'rebirth'] },
    // Birds
    { file: 'Coa Illustration Elements Animal Eagle Displayed with Wings Inverted.svg', slug: 'eagle-displayed', name: 'Eagle displayed', blazonTerm: 'eagle displayed', category: 'birds', tags: ['eagle', 'adler', 'arnold'] },
    { file: 'Coa Illustration Elements Animal Double-Headed Eagle Displayed.svg', slug: 'double-headed-eagle', name: 'Double-headed eagle', blazonTerm: 'double-headed eagle displayed', blazonPlural: 'double-headed eagles displayed', category: 'birds', tags: ['eagle', 'empire'] },
    { file: 'Coa Illustration Elements Animal Raven.svg', slug: 'raven', name: 'Raven', blazonTerm: 'raven', category: 'birds', tags: ['raven', 'corbie', 'crow', 'corbett', 'rabe'] },
    { file: 'Coa Illustration Elements Animal Owl Close Guardant.svg', slug: 'owl', name: 'Owl', blazonTerm: 'owl', category: 'birds', tags: ['owl', 'eule', 'howlett'] },
    { file: 'Coa Illustration Elements Animal Pelican in her Piety.svg', slug: 'pelican-in-her-piety', name: 'Pelican in her piety', blazonTerm: 'pelican in her piety', blazonPlural: 'pelicans in their piety', category: 'birds', tags: ['pelican'] },
    // Sea
    { file: 'Coa Illustration Elements Animal Dolphin Naiant.svg', slug: 'dolphin-naiant', name: 'Dolphin naiant', blazonTerm: 'dolphin naiant', category: 'sea', tags: ['dolphin', 'fish', 'dauphin'] },
    { file: 'Coa Illustration Elements Animal Escallop.svg', slug: 'escallop', name: 'Escallop', blazonTerm: 'escallop', category: 'sea', tags: ['shell', 'scallop', 'pilgrim', 'shelley'] },
    // Plants
    { file: 'Coa Illustration Elements Plant Rose.svg', slug: 'rose', name: 'Rose', blazonTerm: 'rose', category: 'plants', tags: ['rose', 'rosa', 'ross', 'rosen'] },
    { file: 'Coa Illustration Elements Plant Thistle.svg', slug: 'thistle', name: 'Thistle', blazonTerm: 'thistle', category: 'plants', tags: ['thistle', 'scotland'] },
    { file: 'Coa Illustration Elements Plant Cinquefoil.svg', slug: 'cinquefoil', name: 'Cinquefoil', blazonTerm: 'cinquefoil', category: 'plants', tags: ['flower', 'five'] },
    { file: 'Coa Illustration Elements Plant Trefoil.svg', slug: 'trefoil', name: 'Trefoil', blazonTerm: 'trefoil', category: 'plants', tags: ['clover', 'shamrock'] },
    { file: 'Coa Illustration Elements Plant Garb of Wheat.svg', slug: 'garb', name: 'Garb', blazonTerm: 'garb', category: 'plants', tags: ['wheat', 'sheaf', 'baker', 'farmer'] },
    { file: 'Coa Illustration Elements Plant Oak Tree Fructed and Eradicated.svg', slug: 'oak-tree', name: 'Oak tree eradicated', blazonTerm: 'oak tree eradicated', blazonPlural: 'oak trees eradicated', category: 'plants', tags: ['oak', 'tree', 'eich', 'oakley'] },
    // Celestial
    { file: 'Coa Illustration Elements Planet Sun in his Splendor.svg', slug: 'sun-in-splendour', name: 'Sun in splendour', blazonTerm: 'sun in splendour', blazonPlural: 'suns in splendour', category: 'celestial', tags: ['sun', 'sonne', 'soleil', 'day'] },
    // Objects
    { file: 'Coa Illustration Elements Building Tower 1.svg', slug: 'tower', name: 'Tower', blazonTerm: 'tower', category: 'objects', tags: ['tower', 'castle', 'turm', 'towers'] },
    { file: 'Coa Illustration Elements Chess Rook.svg', slug: 'chess-rook', name: 'Chess rook', blazonTerm: 'chess rook', category: 'objects', tags: ['rook', 'chess', 'castle'] },
    { file: 'Coa Illustration Elements Hunting Horn Stringed.svg', slug: 'hunting-horn', name: 'Hunting horn', blazonTerm: 'hunting horn stringed', blazonPlural: 'hunting horns stringed', category: 'objects', tags: ['horn', 'hunter', 'horne'] },
    { file: 'Coa Illustration Elements Lymphad with Oars Shipped.svg', slug: 'lymphad', name: 'Lymphad', blazonTerm: 'lymphad', category: 'objects', tags: ['ship', 'boat', 'galley', 'shipman'] },
    { file: 'Coa Illustration Elements Anchor.svg', slug: 'anchor', name: 'Anchor', blazonTerm: 'anchor', category: 'objects', tags: ['anchor', 'sea', 'hope'] },
    { file: 'Coa Illustration Elements Arms Sword v2.svg', slug: 'sword', name: 'Sword', blazonTerm: 'sword', category: 'objects', tags: ['sword', 'schwert', 'swordsman'] },
    { file: 'Coa Illustration Elements Arms Pheon Arrowhead.svg', slug: 'pheon', name: 'Pheon', blazonTerm: 'pheon', category: 'objects', tags: ['arrow', 'arrowhead', 'archer', 'fletcher'] },
    { file: 'Coa Illustration Elements Tool Bell.svg', slug: 'bell', name: 'Bell', blazonTerm: 'bell', category: 'objects', tags: ['bell', 'bellamy', 'glocke'] },
  ],
};

/**
 * GitHub sources. Each is off until a human has confirmed how its artwork is
 * licensed. Notes record what we found when we checked (2026-12-04).
 */
export const github = [
  {
    id: 'drawshield',
    repo: 'drawshield/Drawshield-Code',
    branch: 'stable',
    dir: 'svg/charges',
    enabled: false,
    note: 'Repo licence is GPL-3.0; charge SVGs carry no per-file licence or credit in their metadata. Nothing can be confirmed, so nothing is imported. TODO(liam): if DrawShield publishes per-artist credits, add them and enable.',
    artLicense: null,
  },
  {
    id: 'blazonry',
    repo: 'jbowtie/blazonry',
    branch: 'main',
    dir: 'charges',
    enabled: false,
    note: 'README says the SVGs "should be presumed" CC BY-SA 4.0 unless their metadata says otherwise, and warns that its output does not yet preserve the attributions of the component parts. Presumed is not confirmed. TODO(liam): decide; to accept, set artLicense: "CC BY-SA 4.0" and enabled: true.',
    artLicense: null,
    artLicenseSource: 'https://github.com/jbowtie/blazonry/blob/main/README.md#license',
  },
  {
    id: 'armoria',
    repo: 'Azgaar/Armoria',
    branch: 'master',
    dir: 'static/charges',
    enabled: true,
    note: 'Code is MIT, but each charge SVG records its own source and licence in <metadata license="…">. Many are CC BY-NC-SA (from WappenWiki) and are refused by the gate.',
    artLicense: null,
  },
];
