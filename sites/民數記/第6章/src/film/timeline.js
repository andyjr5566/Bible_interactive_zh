// 把內容排成一條時間軸。之後的畫面、大字、字幕、聲音都只看「現在是第幾秒」，所以可以隨時跳到任何地方。
const LEAD = .3, REST = .55, PACE = .82; // PACE：句子之間停頓的長短，全站一起調
const VIA = { fade: 1.6, dark: 1.7, time: 1.5, sweep: 2.8, lights: 3.6, glide: 2.8, cut: 0 };

export const voiceId = (part, index) => (typeof part === 'number' ? 's' + part : part) + '-' + index;

export function createFilm(parts, durations) {
  const film = { parts: [], shots: [], bigs: [], ambs: [], musics: [], hits: [], sets: [], voices: [], stops: [], end: 0 };
  let now = 0;
  for (const part of parts) {
    const from = now;
    if (part.music !== undefined) film.musics.push({ at: now, level: part.music });
    part.beats.forEach((beat, i) => {
      const id = voiceId(part.id, i + 1), seconds = durations[id]?.seconds ?? beat.say.length * .24;
      const at = now + (beat.lead ?? LEAD), rest = (beat.rest ?? REST) * PACE;
      if (beat.shot) film.shots.push({ ...beat.shot, at: now });
      for (const shot of beat.shots || []) film.shots.push({ ...shot, at: shot.at ? at + shot.at : now });
      if (beat.set !== undefined) film.sets.push({ at: now, set: beat.set });
      for (const { at: later, ...set } of beat.sets || []) film.sets.push({ at: at + later, set });
      if (beat.big === null) film.bigs.push({ at: now });
      else for (const big of [beat.big || []].flat()) film.bigs.push({ ...big, ...(big.title && { title: part.title }), at: at + (big.at || 0) });
      if (beat.amb) film.ambs.push({ at: now, mix: beat.amb });
      if (beat.music !== undefined) film.musics.push({ at: now, level: beat.music });
      if (beat.hit) film.hits.push({ at: at + .2, id: beat.hit });
      film.voices.push({ id, at, seconds, text: beat.say, until: at + seconds + Math.min(rest, 1) });
      now = at + seconds + rest;
    });
    if (part.stop) {
      const id = voiceId(part.id, 'stop');
      film.bigs.push({ at: now });
      if (part.stop.set) film.sets.push({ at: now, set: part.stop.set });
      film.stops.push({ ...part.stop, id, at: now, part: part.id, seconds: durations[id]?.seconds ?? 6 });
      now += .4;
    }
    if (part !== parts.at(-1) || part.name) film.bigs.push({ at: now - .01 }); // 故事停在最後那句金色的話
    film.parts.push({ id: part.id, title: part.title || part.name, from, to: now });
  }
  film.end = now;
  film.shots.forEach((shot, i) => {
    const before = film.shots[i - 1], after = film.shots[i + 1]?.at ?? film.end;
    if (!shot.via) shot.via = before?.pic === shot.pic ? 'glide' : 'fade';
    shot.over = i ? VIA[shot.via] : 0;
    shot.until = after + (film.shots[i + 1] ? 2 : 0);
    // 這個鏡頭裡有大字，主體就讓到左邊
    shot.words = film.bigs.some((big, k) => (big.title || big.verse || big.gold || big.word) && big.at < after && (film.bigs[k + 1]?.at ?? film.end) > shot.at + .3);
  });
  return film;
}

/** 時間點 t 以前最後一個 */
export function last(list, t) {
  let low = 0, high = list.length;
  while (low < high) { const mid = low + high >> 1; if (list[mid].at <= t) low = mid + 1; else high = mid; }
  return low - 1;
}

/** 長句分成幾段字幕，依字數分配時間 */
export function chunks(text, limit) {
  const parts = text.split(/(?<=[。，；：？！]」?)(?!」)/).reduce((list, piece) => {
    const previous = list.at(-1);
    if (previous && (previous + piece).length <= limit) list[list.length - 1] += piece; else list.push(piece);
    return list;
  }, []);
  const total = text.length; let count = 0;
  return parts.map(part => { const from = count / total; count += part.length; return { text: part, from }; });
}
