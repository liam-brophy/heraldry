/**
 * Site-wide settings. Everything in here marked TODO(liam) is placeholder.
 */

export const site = {
  // TODO(liam): [ZINE TITLE]
  title: 'Heraldry',
  // Shown under the title lockup. TODO(liam): final subtitle.
  subtitle: 'A zine about coats of arms, and the web companion to it',
  // TODO(liam): [DESIGNER NAMES]
  designers: ['Designer One', 'Designer Two'],
  edition: 'First edition',
  year: 2026,
  repo: 'https://github.com/liam-brophy/heraldry',
};

/** The whole site: three pages. */
export const nav = [
  { href: '/', label: 'Home' },
  { href: '/make', label: 'Make your arms' },
  { href: '/about', label: 'About' },
] as const;

/** Prefix a site path with the configured base (for GitHub Pages without a custom domain). */
export function url(path: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  if (/^[a-z]+:/i.test(path) || path.startsWith('#')) return path;
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}
