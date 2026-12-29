import { h } from '../../ui/dom';
import { bigAt } from '../film/director';
import { chunks, last } from '../film/timeline';
import type { Film, FilmBig, Levels, Stage } from '../types';

const fade = (t: number) => Math.min(1, Math.max(0, t));

export function createWords(host: HTMLElement, film: Film, stage: Stage) {
  const words = h('div', { className: 'sky-words', 'aria-hidden': 'true' });
  const live = h('div', { className: 'sky-live', 'aria-live': 'polite' });
  const caption = h('div', { className: 'sky-caption' });
  const ref = h('cite');
  const sentences = film.bigs.filter(big => big.stars);
  const cuts = new Map<string, ReturnType<typeof chunks>>();
  host.append(words, live, caption);
  let shown: FilmBig | null = null;
  let letters: HTMLElement[] = [];
  let phrases: HTMLElement[] = [];
  let pattern = '';
  let layout = '';

  function prepare(t: number, tall: boolean) {
    const stars = sentences.find(big => t >= big.at - 12 && t < big.until);
    const lines = !stars?.text ? null : tall ? [stars.text.slice(0, 4), stars.text.slice(4)] : [stars.text];
    const key = lines?.join('|') ?? '';
    if (pattern === key) return;
    pattern = key;
    void stage.setWords(lines).catch(() => {});
  }

  function build(big: FilmBig | null, tall: boolean, low: boolean) {
    shown = big;
    letters = [];
    phrases = [];
    words.replaceChildren();
    words.hidden = !big;
    live.textContent = big ? [big.text, big.ref].join(' ') : '';
    if (!big) return;
    const place = big.stars ? 'stars' : big.title ? 'title' : tall ? 'tall' : low && !big.spoken ? 'right' : big.place ?? 'right';
    words.className = 'sky-words sky-' + place;
    words.style.left = big.spoken && !tall ? '18%' : '';
    words.style.top = big.spoken && !tall ? '20%' : '';
    words.style.fontSize = big.spoken && low ? '5dvh' : '';
    if (!big.stars) {
      const block = h('div', { className: 'sky-line' });
      const text = big.text ?? '';
      const lines = big.title ? [text] : text.split(/(?<=[，。；：、！？])/u);
      if (text.includes('耶穌是從')) {
        const split = text.indexOf('是從');
        lines.splice(0, 1, text.slice(0, split), text.slice(split));
      } else if ((tall || low) && lines.length === 1 && text.length > 12) {
        const half = Math.ceil(text.length / 2);
        lines.splice(0, 1, text.slice(0, half), text.slice(half));
      }
      for (const line of lines.filter(Boolean)) {
        const phrase = h('span', { className: 'sky-phrase' });
        phrases.push(phrase);
        for (const char of line) {
          const span = h('span', {}, char);
          letters.push(span);
          phrase.append(span);
        }
        block.append(phrase);
      }
      words.append(block);
    }
    ref.textContent = big.ref ?? '';
    words.append(ref);
  }

  function narrate(t: number, tall: boolean) {
    const voice = film.voices[last(film.voices, t)];
    let line = '';
    if (voice && t < voice.until) {
      const key = voice.id + (tall ? 't' : 'w');
      if (!cuts.has(key)) cuts.set(key, chunks(voice.text, tall ? 28 : 26));
      const parts = cuts.get(key)!;
      const progress = (t - voice.at) / voice.seconds;
      for (const part of parts) {
        if (part.from > progress) break;
        line = part.text;
      }
    }
    if (caption.textContent !== line) caption.textContent = line;
    caption.hidden = !line;
  }

  return {
    prepare,
    draw(t: number, levels: Levels, tall: boolean, low: boolean, cover: boolean) {
      const big = cover ? null : bigAt(film, t);
      const mode = tall + ':' + low;
      if (big !== shown || mode !== layout) {
        layout = mode;
        build(big, tall, low);
      }
      narrate(cover ? -1 : t, tall);
      if (big) {
        const age = t - big.at;
        const gap = Math.min(.09, 1.7 / letters.length);
        if (big.phraseTimes) {
          phrases.forEach((phrase, i) => { phrase.style.opacity = String(fade((t - big.phraseTimes![i]) / .55)); });
        } else {
          letters.forEach((span, i) => { span.style.opacity = String(fade((age - i * gap) / .55)); });
        }
        words.style.opacity = String(fade((big.until - t) / .45) * levels.light);
        ref.style.opacity = String(big.stars ? fade((levels.gather - .96) / .04) : fade((age - 1) / .6));
      }
      return [words, caption].filter(node => !node.hidden).map(node => node.getBoundingClientRect());
    },
  };
}
