/**
 * GitHub-hosted SVG collections (DrawShield, blazonry, Armoria).
 *
 * A file is only imported when its licence can be confirmed for that file:
 *  - from the file's own metadata (RDF <cc:license rdf:resource>, a
 *    license="" attribute on <metadata>, or <dc:rights>), or
 *  - from a repo-level statement that the config marks as confirmed by a
 *    human (`artLicense`), with the place it was confirmed (`artLicenseSource`).
 * A repo's code licence (MIT, GPL) is never taken to cover its artwork.
 */
import { normalizeLicense } from './license.mjs';

const UA = { 'User-Agent': 'HeraldryZineAssets/0.1' };

export async function listSvgs({ repo, branch, dir }) {
  const res = await fetch(`https://api.github.com/repos/${repo}/git/trees/${branch}?recursive=1`, { headers: UA });
  if (!res.ok) throw new Error(`GitHub tree ${res.status} for ${repo}`);
  const json = await res.json();
  return json.tree
    .map((t) => t.path)
    .filter((p) => p.startsWith(`${dir}/`) && p.endsWith('.svg'));
}

export function rawUrl({ repo, branch }, path) {
  return `https://raw.githubusercontent.com/${repo}/${branch}/${path}`;
}

export function blobUrl({ repo, branch }, path) {
  return `https://github.com/${repo}/blob/${branch}/${path}`;
}

/** Find a licence and author recorded inside the SVG itself. */
export function embeddedLicense(svg) {
  const fromRdf = /<cc:license[^>]*rdf:resource="([^"]+)"/.exec(svg)?.[1];
  const fromAttr = /<metadata[^>]*\blicense="([^"]+)"/.exec(svg)?.[1];
  const fromRights = /<dc:rights>[\s\S]*?<dc:title>([^<]+)<\/dc:title>/.exec(svg)?.[1];
  const raw = fromRdf ?? fromAttr ?? fromRights ?? null;
  const author =
    /<dc:creator>[\s\S]*?<dc:title>([^<]+)<\/dc:title>/.exec(svg)?.[1]?.trim() ??
    /<metadata[^>]*\bauthor="([^"]+)"/.exec(svg)?.[1] ??
    null;
  const source = /<metadata[^>]*\bsource="([^"]+)"/.exec(svg)?.[1] ?? /<dc:source>([^<]+)<\/dc:source>/.exec(svg)?.[1] ?? null;
  return { raw, author, source };
}

/**
 * Decide on one file. Returns { ok, license, author, reason }.
 */
export function judge(svg, sourceConfig) {
  const found = embeddedLicense(svg);
  if (found.raw) {
    const r = normalizeLicense(found.raw);
    return r.ok
      ? { ok: true, license: r.license, author: found.author, origin: found.source, basis: 'file metadata' }
      : { ok: false, reason: `file metadata: ${r.reason}` };
  }
  if (sourceConfig.artLicense) {
    const r = normalizeLicense(sourceConfig.artLicense);
    return r.ok
      ? { ok: true, license: r.license, author: found.author, origin: found.source, basis: sourceConfig.artLicenseSource }
      : { ok: false, reason: `repo art licence: ${r.reason}` };
  }
  return { ok: false, reason: 'no licence in the file, and no confirmed licence for the artwork in this repo' };
}
