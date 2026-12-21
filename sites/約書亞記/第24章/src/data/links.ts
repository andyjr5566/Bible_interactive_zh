import siteConfig from '../../../../../site.config.json';

export const WIKI_BASE = (
  ((import.meta as { env?: Record<string, string | undefined> }).env?.VITE_WIKI_BASE) ||
  'https://andyjr5566.github.io/Bible_wiki_zh_website'
).replace(/\/+$/, '');
const SITE_BASE = siteConfig.base.replace(/\/+$/, '');

export function entryUrl(type: string, title: string): string {
  return `${WIKI_BASE}/link_folder/${encodeURIComponent(type)}/${encodeURIComponent(title.replace(/\s/g, '-'))}`;
}

export function chapterUrl(bookFolder: string, chapter: number): string {
  return `${WIKI_BASE}/${encodeURIComponent(bookFolder.replace(/\s/g, '-'))}/${encodeURIComponent(`第${chapter}章`)}`;
}

export function siblingSiteUrl(book: string, chapter: string, hash = ''): string {
  const suffix = hash ? (hash.startsWith('#') ? hash : `#${hash}`) : '';
  const destination = `${encodeURIComponent(book)}/${encodeURIComponent(chapter)}/`;
  if (typeof window !== 'undefined' && window.location.port === '3024') {
    return `${SITE_BASE}/${destination}${suffix}`;
  }
  return `../../${destination}${suffix}`;
}

export function genealogyUrl(personId: string): string {
  return siblingSiteUrl('全聖經', '亞當到耶穌', `p=${encodeURIComponent(personId)}`);
}

export function wildernessUrl(): string {
  return siblingSiteUrl('民數記', '第33章');
}
