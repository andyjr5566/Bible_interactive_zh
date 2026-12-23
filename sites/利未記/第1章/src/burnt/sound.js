// 聲音：旁白、風、火、配樂、動作的聲音。音量都走 GainNode（iPhone 的 audio.volume 是唯讀的）。
import VOICES from './voices.json';
export class Sound {
  constructor() { this.buf = {}; this.off = false; this.bed = {}; this.want = { wind: .32, fire: .1, bgm: .3 }; this.speed = 1; }
  open() { if (this.x) return this.x.resume(); const x = this.x = new (window.AudioContext || window.webkitAudioContext)(); this.out = x.createGain(); this.out.gain.value = this.off ? 0 : 1; this.out.connect(x.destination);
    for (const n of ['wind', 'fire', 'bgm']) { const g = this.bed[n] = x.createGain(); g.gain.value = 0; g.connect(this.out); this.get(n, 'audio').then((b) => { const s = x.createBufferSource(); s.buffer = b; s.loop = true; s.connect(g); s.start(); }).catch(() => {}); } this.level(this.want); }
  /** 每一段的背景聲大小 */
  level(o) { this.want = { ...this.want, ...o }; if (this.x) for (const n in this.bed) this.bed[n].gain.setTargetAtTime(this.want[n], this.x.currentTime, .8); }
  /** 每種速度的旁白併成一個檔，每句的位置記在 voices.json */
  raw(n, dir) {
    const load = (u) => fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.arrayBuffer(); }), at = VOICES[dir]?.[n]; if (!at) return load(`./burnt/${dir}/${n}.mp3`);
    const k = '=' + dir; this.buf[k] ??= load(`./burnt/audio/${dir}.mp3`).catch((e) => { delete this.buf[k]; throw e; }); return this.buf[k].then((a) => a.slice(at[0], at[0] + at[1]));
  }
  get(n, dir) { return this.buf[dir + n] ??= this.raw(n, dir).then((a) => this.x.decodeAudioData(a)).catch((e) => { delete this.buf[dir + n]; throw e; }); }
  dir() { return { 1: 'voice', 1.25: 'voice125', 1.5: 'voice150' }[this.speed]; }
  /** 先把接下來幾句抓好，才不會慢半拍 */
  warm(list) { if (this.x) for (const n of list) this.get(n, this.dir()).catch(() => {}); }
  async say(n, at = 0) { if (!this.x) return; this.stop(); const k = this.key = {}, t0 = this.x.currentTime, b = await this.get(n, this.dir()).catch(() => null); if (!b || this.key !== k) return; const o = Math.max(0, at / this.speed + this.x.currentTime - t0); if (o >= b.duration) return; const s = this.x.createBufferSource(); s.buffer = b; s.connect(this.out); s.start(0, o); this.now = s; }
  hit(n, v = .5) { if (this.x) this.get(n, 'audio').then((b) => { const s = this.x.createBufferSource(), g = this.x.createGain(); s.buffer = b; g.gain.value = v; s.connect(g).connect(this.out); s.start(); }).catch(() => {}); }
  stop() { this.key = null; try { this.now?.stop(); } catch {} this.now = null; }
  pause() { this.x?.suspend(); } resume() { this.x?.resume(); }
  mute(v) { this.off = v; if (this.out) this.out.gain.setTargetAtTime(v ? 0 : 1, this.x.currentTime, .05); }
}
