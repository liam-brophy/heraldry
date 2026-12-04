/**
 * Types and helpers for the charge manifest (src/data/charges.json),
 * which scripts/fetch-assets.mjs writes and humans curate.
 */
import type { ChargeLookup } from './blazon';
import { pluralizeTerm } from './blazon';

export type LicenseId = 'PD' | 'CC0' | 'CC BY' | 'CC BY-SA';

export interface ChargeEntry {
  slug: string;
  name: string;
  /** Singular blazon term, e.g. "lion rampant". */
  blazonTerm: string;
  /** Plural; derived from blazonTerm when omitted. */
  blazonPlural?: string;
  category: string;
  tags: string[];
  /** Path under public/, e.g. "charges/beasts/lion-rampant.svg". */
  file: string;
  sourceUrl: string;
  author: string;
  /** Normalised short licence, e.g. "CC BY-SA 4.0" or "Public domain". */
  license: string;
  licenseUrl: string;
  /** Ready-to-print credit line. */
  attribution: string;
  /** True when our pipeline changed the drawing (recoloured, cleaned). */
  modified: boolean;
  /** Exports that use this asset must be shared alike. */
  shareAlike: boolean;
  /** Public domain or CC0: usable with no conditions at all. */
  unrestricted: boolean;
  /** Free text set by the pipeline or by hand for curation, e.g. "heavy hatching". */
  styleFlag?: string | null;
  /** Hidden from the builder picker without deleting the entry. */
  hidden?: boolean;
}

export interface ChargeManifest {
  generated: string;
  charges: ChargeEntry[];
}

export function chargeLookup(entries: ChargeEntry[]): ChargeLookup {
  const map = new Map(entries.map((e) => [e.slug, e]));
  return (id) => {
    const e = map.get(id);
    if (!e) return undefined;
    return { singular: e.blazonTerm, plural: e.blazonPlural ?? pluralizeTerm(e.blazonTerm) };
  };
}

export interface ChargeSymbol {
  viewBox: string;
  /** Inner SVG markup (no outer <svg>). */
  body: string;
}

/** Pull the viewBox and inner markup out of a normalised charge SVG file. */
export function parseChargeSvg(svg: string): ChargeSymbol {
  const viewBox = /viewBox="([^"]+)"/.exec(svg)?.[1] ?? '0 0 100 100';
  const body = svg
    .replace(/^[\s\S]*?<svg[^>]*>/, '')
    .replace(/<\/svg>\s*$/, '')
    .trim();
  return { viewBox, body };
}
