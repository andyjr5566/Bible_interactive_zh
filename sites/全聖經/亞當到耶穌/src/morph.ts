// 星空和畫布互換：同一個人的那顆星飛到他的名牌上，夜色轉成天亮、再轉成紙色；換回來反過來走。

export interface Spot { x: number; y: number; width: number; height: number }
export interface Scene {
  /** 看得見的人現在在畫面的哪裡 */
  spots: Map<string, Spot>;
  /** 整個畫面 */
  el: HTMLElement;
}

const TIME = 1500;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => x * x * (3 - 2 * x);
const span = (t: number, from: number, to: number) => smooth(clamp((t - from) / (to - from)));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const blend = (a: number[], b: number[], t: number) => `rgb(${a.map((v, i) => Math.round(mix(v, b[i], t))).join(' ')}`;

const TONES: Record<string, number[][]> = {
  // 天上的光，紙上的墨
  common: [[255, 244, 214], [43, 42, 40]],
  馬太: [[255, 190, 84], [200, 137, 43]],
  路加: [[112, 224, 240], [47, 143, 157]],
  side: [[206, 220, 255], [138, 143, 152]],
};

export interface MorphOptions {
  sky: Scene;
  canvas: Scene;
  /** 畫布上名牌所在的那一層，星星落定才顯出來 */
  cards: HTMLElement | SVGElement;
  toCanvas: boolean;
  tone(id: string): string;
  links: [string, string][];
  /** 畫布上沒有自己名牌的人，飛進誰的名牌裡 */
  home(id: string): string | null;
  /** 選著的人，最後才暗下去 */
  person: string | null;
}

/** 跑完時兩邊的樣式都還原，由呼叫的人藏起不用的那一邊 */
export function morph({ sky, canvas, cards, toCanvas, tone, links, home, person }: MorphOptions): Promise<void> {
  const ids = [...canvas.spots.keys()].filter(id => sky.spots.has(id));
  const shared = new Set(ids);
  const lines = links.filter(([a, b]) => shared.has(a) && shared.has(b));
  const w = innerWidth, height = innerHeight, ratio = Math.min(2, devicePixelRatio || 1);
  const layer = document.createElement('div');
  layer.style.cssText = 'position:fixed;inset:0;z-index:60;overflow:hidden;cursor:progress';
  const dawn = document.createElement('div');
  dawn.style.cssText = 'position:absolute;inset:0;opacity:0;background:linear-gradient(to top,#f8dfb4 0%,#eda56e 24%,#a8607a 50%,#4b3a6b 74%,#141a38 100%)';
  const paper = document.createElement('canvas');
  paper.width = w * ratio;
  paper.height = height * ratio;
  paper.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
  layer.append(dawn, paper);
  document.body.append(layer);
  const ctx = paper.getContext('2d')!;
  ctx.scale(ratio, ratio);
  const dark = getComputedStyle(document.documentElement).getPropertyValue('--ag-paper').trim() === '#16181c';
  // 兩邊的按鈕和人物卡位置差一點點，一邊先收、一邊後到，才不會重影
  const early = [...sky.el.children].filter(el => el.tagName !== 'CANVAS') as HTMLElement[];
  const late = [...canvas.el.querySelectorAll<HTMLElement>(':scope > header, :scope > footer, .ag-info-card, .ag-canvas-legend-panel')];
  const styled = [sky.el, cards as HTMLElement, ...early, ...late];
  // 離選中的人越遠越晚起飛，看起來是從他身上散開
  const heart = person && sky.spots.get(person) || { x: w / 2, y: height / 2 };
  const reach = Math.hypot(w, height);
  const flights = new Map(ids.map(id => {
    const a = sky.spots.get(id)!, b = canvas.spots.get(id)!;
    return [id, { a, b, late: .16 * clamp(Math.hypot(a.x - heart.x, a.y - heart.y) / reach), bend: (b.x - a.x) * .12, tone: TONES[tone(id)] ?? TONES.side }];
  }));

  const folded = [...sky.spots].flatMap(([id, a]) => {
    const b = shared.has(id) ? undefined : canvas.spots.get(home(id) ?? '');
    return b ? [{ a, b, late: .22 * clamp(Math.hypot(a.x - b.x, a.y - b.y) / reach), tone: TONES[tone(id)] ?? TONES.side }] : [];
  });

  // t：0 是星空，1 是畫布
  function draw(t: number) {
    sky.el.style.opacity = String(1 - span(t, .2, .62));
    (cards as HTMLElement).style.opacity = String(span(t, .8, 1));
    for (const el of early) el.style.opacity = String(1 - span(t, 0, .26));
    for (const el of late) el.style.opacity = String(span(t, .58, .84));
    dawn.style.opacity = String((dark ? .35 : .92) * span(t, .12, .46) * (1 - span(t, .5, .84)));
    ctx.clearRect(0, 0, w, height);
    const fade = 1 - span(t, .88, 1);
    const at = new Map<string, { x: number; y: number }>();
    for (const [id, f] of flights) {
      const p = span(t, .1 + f.late, .68 + f.late);
      at.set(id, { x: mix(f.a.x, f.b.x, p), y: mix(f.a.y, f.b.y, p) - Math.sin(p * Math.PI) * Math.abs(f.bend) });
    }
    const ink = span(t, .3, .7);
    ctx.lineWidth = 1.1;
    for (const [a, b] of lines) {
      const p = at.get(a)!, q = at.get(b)!, f = flights.get(b)!;
      ctx.strokeStyle = blend(f.tone[0], f.tone[1], dark ? 0 : ink) + ` / ${.55 * fade * span(t, 0, .12)})`;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(q.x, q.y);
      ctx.stroke();
    }
    const seen = span(t, 0, .1);
    for (const f of folded) {
      const p = span(t, .08 + f.late, .52 + f.late), left = 1 - span(t, .44 + f.late, .56 + f.late);
      if (!left) continue;
      ctx.fillStyle = blend(f.tone[0], f.tone[1], dark ? 0 : ink) + ` / ${.75 * seen * left})`;
      ctx.beginPath();
      ctx.arc(mix(f.a.x, f.b.x, p), mix(f.a.y, f.b.y, p), 1.7, 0, 7);
      ctx.fill();
    }
    for (const [id, f] of flights) {
      const p = at.get(id)!, grow = span(t, .6 + f.late, .84 + f.late);
      const r = id === person ? 5 : 2.4;
      const colour = blend(f.tone[0], f.tone[1], dark ? 0 : ink);
      const glow = (1 - ink) * span(t, 0, .1);
      if (glow > 0) {
        ctx.fillStyle = colour + ` / ${.2 * glow})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * 3.6, 0, 7);
        ctx.fill();
      }
      // 墨點長成名牌
      const cw = mix(r * 2, f.b.width, grow), ch = mix(r * 2, f.b.height, grow);
      ctx.beginPath();
      ctx.roundRect(p.x - cw / 2, p.y - ch / 2, cw, ch, mix(r, 5, grow));
      ctx.fillStyle = colour + ` / ${(1 - grow * .9) * fade * span(t, 0, .06)})`;
      ctx.fill();
      if (grow > 0) {
        ctx.strokeStyle = colour + ` / ${.7 * grow * fade})`;
        ctx.stroke();
      }
    }
  }

  return new Promise(done => {
    const began = performance.now();
    draw(toCanvas ? 0 : 1);
    requestAnimationFrame(function step(now) {
      const x = clamp((now - began) / TIME);
      draw(toCanvas ? x : 1 - x);
      if (x < 1) return void requestAnimationFrame(step);
      layer.remove();
      for (const el of styled) el.style.opacity = '';
      done();
    });
  });
}
