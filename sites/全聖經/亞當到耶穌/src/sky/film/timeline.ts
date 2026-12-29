import type { Big, Durations, Film, FilmBig, LevelKey, FilmLevels, Part, Shot, SkyMap } from '../types';

export const VOICE = 1.07;
export const REST = 1.4;

export const initial: FilmLevels = {
  light: 1,
  shine: 1,
  density: 0,
  band: 0,
  dawn: 0,
  ground: 0,
  fire: 0,
  man: 0,
  sit: 0,
  birth: 0,
  lamps: 0,
  ark: 0,
  gather: 0,
  common: 0,
  gold: 0,
  cyan: 0,
  tribes: 0,
  david: 0,
  beam: 0,
  maryBeam: 0,
  maryGlow: 0,
  egypt: 0,
  reunion: 0,
  morning: 0,
  reverse: 0,
  hideChart: 0,
  nations: 0,
  blessing: 0,
  rise: 0,
  withdraw: 0,
};
export const keys = Object.keys(initial) as LevelKey[];

export function last(list: readonly { at: number }[], t: number) {
  let low = 0,
    high = list.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (list[mid].at <= t) low = mid + 1;
    else high = mid;
  }
  return low - 1;
}

/** 長句分成幾段字幕，依字數分配時間。先照句子分，一句放不下才在逗號分開，而且分得一樣長，不留下兩三個字的尾巴 */
export function chunks(text: string, limit: number) {
  const parts = text
    .split(/(?<=[。？！]」?)(?!」)/)
    .reduce<{ text: string; cut: boolean }[]>((list, sentence) => {
      const previous = list.at(-1);
      if (previous && !previous.cut && (previous.text + sentence).length <= limit) previous.text += sentence;
      else {
        const pieces = even(sentence.split(/(?<=[，；：]」?)(?!」)/), limit);
        for (const piece of pieces) list.push({ text: piece, cut: pieces.length > 1 });
      }
      return list;
    }, [])
    .map((part) => part.text);
  const total = text.length;
  let count = 0;
  return parts.map((part) => {
    const from = count / total;
    count += part.length;
    return { text: part, from };
  });
}
/** 把幾小段併成最少的行，每行不超過 limit，最長的一行越短越好 */
function even(pieces: string[], limit: number) {
  const whole = pieces.join('');
  if (whole.length <= limit) return [whole];
  const best: { lines: string[]; cost: number }[] = [{ lines: [], cost: 0 }];
  for (let end = 1; end <= pieces.length; end++)
    for (let from = end - 1; from >= 0; from--) {
      const line = pieces.slice(from, end).join('');
      if (line.length > limit && from < end - 1) break;
      const lines = [...best[from].lines, line],
        cost = best[from].cost + 1000 + line.length ** 2;
      if (!best[end] || cost < best[end].cost) best[end] = { lines, cost };
    }
  return best.at(-1)!.lines;
}

export function createFilm(parts: Part[], durations: Durations, map: SkyMap): Film {
  const film: Film = {
    parts: [],
    voices: [],
    shots: [],
    bigs: [],
    ambs: [],
    musics: [],
    born: new Map(),
    names: [],
    levels: Object.fromEntries(keys.map((key) => [key, [] as Film['levels'][typeof key]])) as Film['levels'],
    end: 0,
  };
  const expand = (who: string) => {
    if (Object.hasOwn(map.groups, who)) return map.groups[who as keyof SkyMap['groups']];
    if (!map.stars.has(who)) throw new Error('找不到星星：' + who);
    return [who];
  };
  const sort = (a: { at: number }, b: { at: number }) => a.at - b.at;
  const shots: (Shot & { at: number })[] = [];
  let now = 0;
  for (const { beats, ...part } of parts) {
    const from = now;
    const entries: FilmBig[] = [];
    if (!beats[0]?.names) film.names.push({ at: now, ids: [], tags: [] });
    beats.forEach((beat, index) => {
      const id = 's' + part.id + '-' + (index + 1);
      const lead = beat.lead ?? 0.3;
      const rate = part.id === 8 ? 1 : VOICE;
      const scoreSeconds = durations[id] ? durations[id].seconds * rate : beat.say.length * 0.24;
      const warp = (x: number) => part.id === 8 ? x : x <= lead ? x / REST
        : x <= lead + scoreSeconds ? lead / REST + (x - lead) / VOICE
        : lead / REST + scoreSeconds / VOICE + (x - lead - scoreSeconds) / REST;
      const at = now + warp(lead);
      const seconds = scoreSeconds / rate;
      film.voices.push({ id, at, seconds, until: at + seconds, text: beat.say });
      for (const shot of [beat.shot ?? []].flat()) {
        const shotAt = shot.at ?? 0;
        const path = shot.path ? { ...shot.path,
          at: shot.path.at === undefined ? undefined : warp(shotAt + shot.path.at) - warp(shotAt),
          over: shot.path.over === undefined ? undefined : warp(shotAt + (shot.path.at ?? 0) + shot.path.over) - warp(shotAt + (shot.path.at ?? 0)),
        } : undefined;
        shots.push({ ...shot, path, at: now + warp(shotAt), over: shot.over === undefined ? undefined : warp(shotAt + shot.over) - warp(shotAt) });
      }
      for (const key of keys) {
        for (const cue of [beat.set?.[key] ?? []].flat()) {
          const move = typeof cue === 'number' ? { to: cue } : cue;
          film.levels[key].push({
            at: now + warp(move.at ?? 0),
            to: move.to,
            over: warp((move.at ?? 0) + (move.over ?? 1.5)) - warp(move.at ?? 0),
            ease: move.ease ?? 'soft',
          });
        }
      }
      for (const cue of beat.light ?? []) {
        if (cue.generations) {
          const pending = new Set(expand(cue.who).filter(id => !film.born.has(id)));
          const parents = new Map(map.links.map(link => [link.b, link.a]));
          for (let generation = 0; pending.size; generation++) {
            const next = [...pending].filter(id => !pending.has(parents.get(id) ?? ''));
            if (!next.length) throw new Error('支派世代循環');
            for (const id of next) {
              film.born.set(id, now + warp((cue.at ?? 0) + generation * cue.generations));
              pending.delete(id);
            }
          }
          continue;
        }
        expand(cue.who).forEach((person, i) => {
          const time = now + warp((cue.at ?? 0) + i * (cue.step ?? 0));
          film.born.set(person, Math.min(time, film.born.get(person) ?? Infinity));
        });
      }
      if (beat.names || beat.tags) {
        const tags = beat.tags ?? [];
        for (const tag of tags) for (const id of [tag.near, tag.tall ?? tag.near]) if (!map.stars.has(id)) throw new Error('找不到星星：' + id);
        film.names.push({ at: now, ids: (beat.names ?? []).flatMap(expand), tags });
      }
      if (beat.big === null) entries.push({ at: now, until: 0 });
      for (const big of [beat.big ?? []].flat() as Big[]) {
        const content = big.title ? { text: part.title, ref: part.ref } : {};
        const phraseTimes = big.spoken ? big.text?.split(/(?<=[，。])/u).map(phrase =>
          at + seconds * beat.say.indexOf(phrase) / beat.say.length) : undefined;
        entries.push({ ...big, ...content, phraseTimes,
          at: phraseTimes?.[0] ?? Math.max(now, now + warp(lead + (big.at ?? 0))), until: 0 });
      }
      if (beat.amb) film.ambs.push({ at: now, mix: beat.amb });
      if (typeof beat.music === 'number') film.musics.push({ at: now, level: beat.music });
      else for (const cue of beat.music ?? []) {
        const at = cue.at ?? 0;
        film.musics.push({ at: now + warp(at), level: cue.to, over: warp(at + (cue.over ?? 1.5)) - warp(at) });
      }
      now += warp(lead + scoreSeconds + (beat.rest ?? 0.55));
    });
    film.parts.push({ ...part, from, to: now });
    entries.sort(sort);
    entries.forEach((entry, i) => {
      entry.until = Math.min(now, entries[i + 1]?.at ?? now);
      if (entry.text && entry.at < entry.until) film.bigs.push(entry);
    });
  }
  film.end = now;
  for (const key of keys) film.levels[key].sort(sort);
  shots.sort(sort);
  film.shots = shots.map((shot, i) => {
    const via = shot.via ?? (i ? 'glide' : 'cut');
    const over = shot.over ?? { cut: 0, dark: 1.6, glide: 3 }[via];
    return { ...shot, via, over, until: shots[i + 1]?.at ?? now };
  });
  return film;
}
