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

export const nav = [
  { href: '/zine', label: 'The Zine', number: 1 },
  { href: '/make', label: 'Make Your Arms', number: 2 },
  { href: '/reading', label: 'Further Reading', number: 3 },
  { href: '/free-library', label: 'Free Library of Philadelphia', number: 4 },
  { href: '/about', label: 'About Us', number: 5 },
] as const;

/** Prefix a site path with the configured base (for GitHub Pages without a custom domain). */
export function url(path: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  if (/^[a-z]+:/i.test(path) || path.startsWith('#')) return path;
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}
