/**
 * The licence gate. Every asset passes through normalizeLicense(); anything it
 * returns `null` for is skipped and logged. Unknown or ambiguous means no.
 *
 * Allowed: Public domain, CC0, CC BY, CC BY-SA (any version).
 * Refused: anything NonCommercial (NC) or NoDerivatives (ND), GFDL-only,
 * GPL (written for code, not artwork), "fair use", and anything unrecognised.
 */

const BY_URL = (v) => `https://creativecommons.org/licenses/by/${v}/`;
const BY_SA_URL = (v) => `https://creativecommons.org/licenses/by-sa/${v}/`;

/**
 * @typedef {{ id: 'PD'|'CC0'|'CC BY'|'CC BY-SA', label: string, url: string,
 *   shareAlike: boolean, unrestricted: boolean, attributionRequired: boolean }} License
 * @typedef {{ ok: true, license: License } | { ok: false, reason: string }} LicenseResult
 */

/**
 * @param {string | undefined | null} raw  e.g. "CC BY-SA 4.0", "Public domain",
 *   "https://creativecommons.org/licenses/by/3.0", "cc-by-sa-3.0"
 * @returns {LicenseResult}
 */
export function normalizeLicense(raw) {
  if (!raw || !String(raw).trim()) return { ok: false, reason: 'no licence stated' };
  const s = String(raw).trim().toLowerCase().replace(/_/g, ' ');

  // Hard refusals first, so "CC BY-NC-SA" never matches "CC BY-SA".
  if (/\bnc\b|non-?commercial|by-nc/.test(s)) return { ok: false, reason: `NonCommercial licence (${raw})` };
  if (/\bnd\b|no-?deriv|by-nd/.test(s)) return { ok: false, reason: `NoDerivatives licence (${raw})` };
  if (/\bgpl\b|gfdl|lgpl/.test(s) && !/cc|creative ?commons|public domain/.test(s)) {
    return { ok: false, reason: `software/documentation licence, not an art licence (${raw})` };
  }
  if (/fair use|non-free|all rights reserved|copyright(ed)? ?(by|©)/.test(s)) {
    return { ok: false, reason: `not freely licensed (${raw})` };
  }

  if (/cc0|publicdomain\/zero|cc-zero/.test(s)) {
    return ok('CC0', 'CC0 1.0', 'https://creativecommons.org/publicdomain/zero/1.0/', false, true, false);
  }
  if (/^(pd|public domain)\b|publicdomain\/mark|^pd-/.test(s)) {
    return ok('PD', 'Public domain', 'https://creativecommons.org/publicdomain/mark/1.0/', false, true, false);
  }

  const version = /(\d\.\d)/.exec(s)?.[1] ?? '4.0';
  if (/by-sa|by sa|attribution-sharealike|attribution share ?alike/.test(s)) {
    return ok('CC BY-SA', `CC BY-SA ${version}`, BY_SA_URL(version), true, false, true);
  }
  if (/cc[ -]by\b|licenses\/by\/|^attribution\b|creative commons attribution(?! ?-?share)/.test(s)) {
    return ok('CC BY', `CC BY ${version}`, BY_URL(version), false, false, true);
  }

  return { ok: false, reason: `unrecognised licence (${raw})` };
}

function ok(id, label, url, shareAlike, unrestricted, attributionRequired) {
  return { ok: true, license: { id, label, url, shareAlike, unrestricted, attributionRequired } };
}

/** "Lion passant by Jane Doe, CC BY-SA 4.0, via Wikimedia Commons (modified)" */
export function attributionLine({ name, author, license, via, modified }) {
  const who = author && author !== 'Unknown' ? ` by ${author}` : '';
  const how = license.id === 'PD' ? 'public domain' : license.label;
  return `${name}${who}, ${how}${via ? `, via ${via}` : ''}${modified ? ' (recoloured and cleaned)' : ''}`;
}
