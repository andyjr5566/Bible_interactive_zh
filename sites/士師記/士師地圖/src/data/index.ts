import type { Entry, Part, Place, Story } from './types';
import partsYaml from '../../content/parts.yaml';
import placesJson from './places.json';
import versesJson from './verses.json';
import entriesJson from './entries.json';

const modules = import.meta.glob<Story>('../../content/stories/*.yaml', { eager: true, import: 'default' });

export const stories: Story[] = Object.values(modules).sort((a, b) => a.order - b.order);
export const parts = partsYaml as Part[];
export const places = placesJson as Record<string, Place>;
export const verses = versesJson as Record<string, string>;
export const entries = entriesJson as Record<string, Entry[]>;
/** 和合本把有些節併進上一節（例如士 20:27–28）；這裡找出真正有經文的那一節和它涵蓋到哪一節。 */
export function wholeVerse(ref: string): { ref: string; last: number } {
  const [, head, number] = /^(.+:)(\d+)$/.exec(ref)!;
  const merged = (n: number) => verses[head + n] === '併於上節。';
  let first = Number(number), last = first;
  while (merged(first)) first--;
  while (merged(last + 1)) last++;
  return { ref: head! + first, last };
}

/** 某一章從哪個故事的哪一步開始；從章節頁直達時用。 */
export function chapterStart(chapter: number): { story: string; beat: number } | null {
  for (const story of stories) {
    if (!story.chapters.includes(chapter)) continue;
    if (chapter === story.chapters[0]) return { story: story.id, beat: 0 };
    const beat = story.beats.findIndex((b, i) => i > 0 && [b.quote?.ref, ...(b.refs ?? [])].some((ref) => ref?.startsWith(`士${chapter}:`)));
    if (beat >= 0) return { story: story.id, beat };
  }
  return null;
}

export const storyById = new Map(stories.map((story) => [story.id, story]));
