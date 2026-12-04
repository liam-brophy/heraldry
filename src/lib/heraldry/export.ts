/**
 * Export: a self-contained SVG with the blazon and every third-party credit
 * in its metadata, and a PNG rasterised from that SVG.
 */
import type { Arms } from './model';
import type { ChargeEntry, ChargeSymbol } from './charges';
import { renderArms, escapeXml } from './render';
import { TINCTURE_INFO } from './tinctures';

export interface ExportCredits {
  /** Third-party assets used. */
  assets: ChargeEntry[];
  /** The export must be shared under CC BY-SA. */
  shareAlike: boolean;
  /** Plain-language lines for the UI and <desc>. */
  lines: string[];
  licenseUrl: string | null;
}

const BY_SA = 'https://creativecommons.org/licenses/by-sa/4.0/';

export function exportCredits(arms: Arms, entries: ChargeEntry[]): ExportCredits {
  const used = arms.charge ? entries.filter((e) => e.slug === arms.charge!.id) : [];
  const assets = used.filter((e) => !e.unrestricted);
  const shareAlike = assets.some((e) => e.shareAlike);
  const lines = used.map((e) => e.attribution);
  if (shareAlike) {
    lines.push(
      'This image adapts CC BY-SA artwork, so it is licensed CC BY-SA 4.0: you can share and adapt it, with credit, under the same licence.',
    );
  } else if (assets.length) {
    lines.push('Credit the artists above when you share this image.');
  } else {
    // TODO(liam): decide the licence for arms made only from our own drawings (CC0 suggested).
    lines.push('No third-party artwork used.');
  }
  return { assets, shareAlike, lines, licenseUrl: shareAlike ? BY_SA : null };
}

function rdf(blazonText: string, credits: ExportCredits, sourceUrl: string): string {
  const contributors = credits.assets
    .map(
      (a) =>
        `<cc:Agent><dc:title>${escapeXml(a.author)}</dc:title><dc:description>${escapeXml(a.attribution)}</dc:description><dc:source>${escapeXml(a.sourceUrl)}</dc:source></cc:Agent>`,
    )
    .join('');
  return (
    '<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:cc="http://creativecommons.org/ns#">' +
    '<cc:Work rdf:about="">' +
    `<dc:title>${escapeXml(blazonText)}</dc:title>` +
    `<dc:description>Blazon: ${escapeXml(blazonText)}. ${escapeXml(credits.lines.join(' '))}</dc:description>` +
    `<dc:source>${escapeXml(sourceUrl)}</dc:source>` +
    (credits.licenseUrl ? `<cc:license rdf:resource="${credits.licenseUrl}"/>` : '') +
    (contributors ? `<dc:contributor>${contributors}</dc:contributor>` : '') +
    '</cc:Work></rdf:RDF>'
  );
}

export function exportSvg(
  arms: Arms,
  blazonText: string,
  symbols: Map<string, ChargeSymbol>,
  credits: ExportCredits,
  sourceUrl: string,
): string {
  // Resolve currentColor in the charge artwork too, for editors that don't support it on <use>.
  const resolved = new Map<string, ChargeSymbol>();
  for (const [id, s] of symbols) {
    const hex = arms.charge ? TINCTURE_INFO[arms.charge.tincture].hex : '#000';
    resolved.set(id, { ...s, body: s.body.replace(/currentColor/g, hex) });
  }
  const svg = renderArms(arms, {
    inline: true,
    idPrefix: 'arms-',
    symbols: resolved,
    title: blazonText,
    desc: credits.lines.join(' '),
    metadata: rdf(blazonText, credits, sourceUrl),
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n${svg.replace('<svg ', '<svg width="424" height="504" ')}\n`;
}

export async function svgToPng(svg: string, width = 1200): Promise<Blob> {
  const blob = new Blob([svg], { type: 'image/svg+xml' });
  const href = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = href;
    await img.decode();
    const ratio = img.naturalHeight / img.naturalWidth || 252 / 212;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = Math.round(width * ratio);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('No 2D canvas');
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG encoding failed'))), 'image/png'),
    );
  } finally {
    URL.revokeObjectURL(href);
  }
}

export function download(blob: Blob, filename: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function filenameFor(blazonText: string): string {
  return (
    blazonText
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 60) || 'arms'
  );
}
