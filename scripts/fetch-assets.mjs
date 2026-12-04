#!/usr/bin/env node
/**
 * Download, licence-check, normalise and catalogue heraldic charges.
 *
 *   npm run fetch-assets               import the curated picks (assets.config.mjs)
 *   npm run fetch-assets -- --discover list every candidate and its licence verdict
 *   npm run fetch-assets -- --dry-run  check licences, write nothing
 *   npm run fetch-assets -- --refresh  ignore the API cache
 *
 * Licensing is the hard constraint: see scripts/lib/license.mjs. Anything not
 * clearly PD, CC0, CC BY or CC BY-SA is skipped and written to the report.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { commons, github } from './assets.config.mjs';
import { categoryFiles, download, fileInfo } from './lib/commons.mjs';
import { judge, listSvgs, rawUrl } from './lib/github-source.mjs';
import { attributionLine, normalizeLicense } from './lib/license.mjs';
import { ROOT, readManifest, upsertManifest, MANIFEST_PATH } from './lib/manifest.mjs';
import { normalizeSvg } from './lib/normalize.mjs';

const args = new Set(process.argv.slice(2));
const DISCOVER = args.has('--discover');
const DRY = args.has('--dry-run');
const REFRESH = args.has('--refresh');

const log = (...m) => console.log(...m);
const imported = [];
const skipped = [];

function skip(source, item, reason) {
  skipped.push({ source, item, reason });
  log(`  skip  ${item}: ${reason}`);
}

async function importCommonsPicks() {
  log(`Commons: checking ${commons.picks.length} picks…`);
  const titles = commons.picks.map((p) => `File:${p.file}`);
  const infos = await fileInfo(titles, { refresh: REFRESH });
  const entries = [];

  for (const pick of commons.picks) {
    const info = infos.get(`File:${pick.file}`);
    if (!info) {
      skip('commons', pick.file, 'file not found on Commons');
      continue;
    }
    if (info.mime !== 'image/svg+xml') {
      skip('commons', pick.file, `not an SVG (${info.mime})`);
      continue;
    }
    const verdict = normalizeLicense(info.license);
    if (!verdict.ok) {
      skip('commons', pick.file, verdict.reason);
      continue;
    }
    const license = verdict.license;
    if (license.attributionRequired && !info.artist) {
      skip('commons', pick.file, `${license.label} needs attribution but no author is recorded`);
      continue;
    }
    if (DRY) {
      log(`  ok    ${pick.file} (${license.label})`);
      continue;
    }

    let raw;
    try {
      raw = await download(info.url);
    } catch (err) {
      skip('commons', pick.file, `download failed (${err.message}); run again later`);
      continue;
    }
    const { svg, flags } = normalizeSvg(raw, pick.slug);
    const file = `charges/${pick.category}/${pick.slug}.svg`;
    const path = join(ROOT, 'public', file);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, svg);

    const author = info.artist || 'Unknown';
    const entry = {
      slug: pick.slug,
      name: pick.name,
      blazonTerm: pick.blazonTerm,
      ...(pick.blazonPlural ? { blazonPlural: pick.blazonPlural } : {}),
      category: pick.category,
      tags: pick.tags ?? [],
      file,
      sourceUrl: info.descriptionUrl,
      author,
      license: license.label,
      licenseUrl: info.licenseUrl || license.url,
      attribution: attributionLine({ name: pick.name, author, license, via: 'Wikimedia Commons', modified: true }),
      modified: true,
      shareAlike: license.shareAlike,
      unrestricted: license.unrestricted,
      styleFlag: ['Fox-Davies line art (Coa Illustration series)', ...flags].join('; '),
      origin: 'commons',
    };
    entries.push(entry);
    imported.push({ source: 'commons', item: pick.file, license: license.label, flags });
    log(`  ok    ${pick.slug} (${license.label})${flags.length ? `  ⚑ ${flags.join('; ')}` : ''}`);
  }

  if (!DRY && entries.length) await upsertManifest(entries);
}

async function discover() {
  const lines = ['# Asset candidates', '', `Generated ${new Date().toISOString()} by \`npm run fetch-assets -- --discover\`.`, ''];
  const picked = new Set(commons.picks.map((p) => p.file));

  for (const cat of commons.categories) {
    log(`Commons: crawling ${cat.title} (depth ${cat.depth})…`);
    const files = (await categoryFiles(cat.title, { depth: cat.depth })).filter((t) => /\.svg$/i.test(t));
    const infos = await fileInfo(files, { refresh: REFRESH });
    const ok = [];
    const refused = [];
    for (const t of files) {
      const info = infos.get(t);
      const v = normalizeLicense(info?.license);
      if (v.ok) ok.push([t, v.license.label, info.artist]);
      else refused.push([t, v.reason]);
    }
    lines.push(`## ${cat.title}`, '', `${ok.length} allowed, ${refused.length} refused.`, '');
    lines.push('| | File | Licence | Author |', '|---|---|---|---|');
    for (const [t, l, a] of ok) lines.push(`| ${picked.has(t.replace(/^File:/, '')) ? '✓' : ''} | ${t.replace(/^File:/, '')} | ${l} | ${(a || '').slice(0, 60)} |`);
    if (refused.length) {
      lines.push('', '<details><summary>Refused</summary>', '');
      for (const [t, r] of refused) lines.push(`- ${t.replace(/^File:/, '')}: ${r}`);
      lines.push('', '</details>');
    }
    lines.push('');
  }

  for (const src of github) {
    lines.push(`## GitHub: ${src.repo}`, '', `_${src.note}_`, '');
    if (!src.enabled) {
      lines.push('Disabled: not scanned.', '');
      continue;
    }
    log(`GitHub: scanning ${src.repo}/${src.dir}…`);
    const paths = await listSvgs(src);
    const tally = new Map();
    const okFiles = [];
    for (const p of paths) {
      const res = await fetch(rawUrl(src, p));
      const verdict = judge(await res.text(), src);
      const key = verdict.ok ? `allowed: ${verdict.license.label}` : verdict.reason;
      tally.set(key, (tally.get(key) ?? 0) + 1);
      if (verdict.ok) okFiles.push(`${p} (${verdict.license.label}, ${verdict.author ?? 'author unknown'})`);
    }
    lines.push(`${paths.length} files scanned.`, '');
    for (const [k, n] of [...tally].sort((a, b) => b[1] - a[1])) lines.push(`- ${n} × ${k}`);
    if (okFiles.length) lines.push('', 'Allowed files:', '', ...okFiles.map((f) => `- ${f}`));
    lines.push('');
  }

  const out = join(ROOT, 'assets', 'candidates.md');
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, `${lines.join('\n')}\n`);
  log(`Wrote ${out}`);
}

async function writeReport() {
  const manifest = await readManifest();
  const lines = [
    '# Asset fetch report',
    '',
    `Last run ${new Date().toISOString()}. The manifest (\`${MANIFEST_PATH.replace(`${ROOT}/`, '')}\`) has ${manifest.charges.length} charges.`,
    '',
    '## Imported this run',
    '',
    ...(imported.length ? imported.map((i) => `- ${i.item}: ${i.license}${i.flags.length ? `. ⚑ ${i.flags.join('; ')}` : ''}`) : ['None.']),
    '',
    '## Skipped',
    '',
    ...(skipped.length ? skipped.map((s) => `- [${s.source}] ${s.item}: ${s.reason}`) : ['None.']),
    '',
    '## Sources not imported',
    '',
    ...github.map((g) => `- **${g.repo}**: ${g.note}`),
    '',
  ];
  await mkdir(join(ROOT, 'assets'), { recursive: true });
  await writeFile(join(ROOT, 'assets', 'fetch-report.md'), lines.join('\n'));
}

try {
  if (DISCOVER) await discover();
  else {
    await importCommonsPicks();
    if (!DRY) await writeReport();
    log(`\n${imported.length} imported, ${skipped.length} skipped.`);
  }
} catch (err) {
  console.error(err);
  process.exitCode = 1;
}
