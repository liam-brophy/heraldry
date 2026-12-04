/**
 * A small, polite Wikimedia Commons API client: descriptive User-Agent,
 * serial requests with a delay, maxlag, and an on-disk cache.
 * https://www.mediawiki.org/wiki/API:Etiquette
 */
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ROOT } from './manifest.mjs';

const API = 'https://commons.wikimedia.org/w/api.php';
const CACHE_DIR = join(ROOT, 'scripts', '.cache', 'commons');
const DELAY_MS = 250;

// TODO(liam): put a contact address here or in COMMONS_CONTACT if you want one
// beyond the repo URL. Wikimedia asks for a way to reach the operator.
const CONTACT = process.env.COMMONS_CONTACT ?? 'https://github.com/liam-brophy/heraldry';
export const USER_AGENT = `HeraldryZineAssets/0.1 (${CONTACT}) node/${process.versions.node}`;

let last = 0;
async function throttle() {
  const wait = last + DELAY_MS - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  last = Date.now();
}

async function cached(key, fn, { refresh = false } = {}) {
  const file = join(CACHE_DIR, `${createHash('sha1').update(key).digest('hex')}.json`);
  if (!refresh) {
    try {
      return JSON.parse(await readFile(file, 'utf8'));
    } catch {}
  }
  const value = await fn();
  await mkdir(CACHE_DIR, { recursive: true });
  await writeFile(file, JSON.stringify(value));
  return value;
}

export async function api(params, opts) {
  const qs = new URLSearchParams({ format: 'json', formatversion: '2', maxlag: '5', ...params });
  const url = `${API}?${qs}`;
  return cached(url, async () => {
    for (let attempt = 0; attempt < 4; attempt++) {
      await throttle();
      const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT, 'Api-User-Agent': USER_AGENT } });
      if (res.status === 429 || res.headers.get('retry-after')) {
        const wait = Number(res.headers.get('retry-after') ?? 5) * 1000;
        await new Promise((r) => setTimeout(r, wait));
        continue;
      }
      if (!res.ok) throw new Error(`Commons API ${res.status} for ${url}`);
      const json = await res.json();
      if (json.error?.code === 'maxlag') {
        await new Promise((r) => setTimeout(r, 5000));
        continue;
      }
      if (json.error) throw new Error(`Commons API error: ${json.error.info}`);
      return json;
    }
    throw new Error(`Commons API gave up after retries: ${url}`);
  }, opts);
}

/** All files in a category, optionally recursing into subcategories (depth-limited). */
export async function categoryFiles(category, { depth = 0, seen = new Set() } = {}) {
  if (seen.has(category)) return [];
  seen.add(category);
  const files = [];
  const subcats = [];
  let cont = {};
  do {
    const json = await api({
      action: 'query',
      list: 'categorymembers',
      cmtitle: category,
      cmlimit: '500',
      cmtype: depth > 0 ? 'file|subcat' : 'file',
      ...cont,
    });
    for (const m of json.query.categorymembers) {
      if (m.ns === 6) files.push(m.title);
      else if (m.ns === 14) subcats.push(m.title);
    }
    cont = json.continue ?? null;
  } while (cont);
  for (const sub of subcats) files.push(...(await categoryFiles(sub, { depth: depth - 1, seen })));
  return [...new Set(files)];
}

const strip = (html) =>
  String(html ?? '')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&#039;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * imageinfo + extmetadata for up to 50 titles per request.
 * @returns {Promise<Map<string, {title, url, descriptionUrl, mime, size, license, licenseUrl, artist, credit, attributionRequired, usageTerms}>>}
 */
export async function fileInfo(titles, opts = {}) {
  const out = new Map();
  for (let i = 0; i < titles.length; i += 50) {
    const batch = titles.slice(i, i + 50);
    const json = await api({
      action: 'query',
      titles: batch.join('|'),
      prop: 'imageinfo',
      iiprop: 'url|extmetadata|size|mime|sha1',
      iiextmetadatafilter: 'LicenseShortName|LicenseUrl|Artist|Credit|AttributionRequired|UsageTerms|Copyrighted',
    }, opts);
    for (const page of json.query.pages) {
      const ii = page.imageinfo?.[0];
      if (!ii) continue;
      const m = ii.extmetadata ?? {};
      out.set(page.title, {
        title: page.title,
        url: ii.url,
        descriptionUrl: ii.descriptionurl,
        mime: ii.mime,
        size: ii.size,
        sha1: ii.sha1,
        license: strip(m.LicenseShortName?.value),
        licenseUrl: strip(m.LicenseUrl?.value),
        artist: strip(m.Artist?.value),
        credit: strip(m.Credit?.value),
        attributionRequired: m.AttributionRequired?.value === 'true',
        usageTerms: strip(m.UsageTerms?.value),
      });
    }
  }
  return out;
}

export async function download(url) {
  // upload.wikimedia.org rate-limits harder than the API: go slower, back off on 429.
  for (let attempt = 0; attempt < 6; attempt++) {
    await throttle();
    await new Promise((r) => setTimeout(r, 1000));
    const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
    if (res.status === 429 || res.status === 503) {
      const wait = Number(res.headers.get('retry-after')) * 1000 || 2 ** attempt * 3000;
      console.log(`  wait  ${res.status} from Wikimedia, retrying in ${Math.round(wait / 1000)}s`);
      await new Promise((r) => setTimeout(r, wait));
      continue;
    }
    if (!res.ok) throw new Error(`Download ${res.status} for ${url}`);
    return res.text();
  }
  throw new Error(`Download gave up after retries: ${url}`);
}
