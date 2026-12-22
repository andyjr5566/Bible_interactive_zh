import {
  BufferAttribute, BufferGeometry, CanvasTexture, Color, LinearFilter, LinearMipmapLinearFilter, Mesh, NoColorSpace,
  PerspectiveCamera, Scene, ShaderMaterial, Texture, Vector3, Vector4, WebGLRenderer,
} from 'three';
import { TRIBES, type TribeId } from '../data/types';
import { FRAME, Ground, toFlat, type Flat } from './geo';
import { GroundPath } from './paths';
import { landFragment, landVertex, MAX_LAMPS } from './shaders';

export interface Spot { x: number; z: number }
export interface Lamp { id: string; at: Spot; radius: number; power: number; tone: 'warm' | 'cold' | 'red' }
export interface TribeLight { came: TribeId[]; absent: TribeId[]; target: TribeId[]; whole: boolean; dark: Spot[] }
export interface Path { id: string; points: Flat[]; kind: 'own' | 'foe' | 'ring' }
export interface Insets { left: number; right: number; top: number; bottom: number }
export interface View { x: number; z: number; dist: number }

const ASSETS = import.meta.env.BASE_URL + 'map/';
const TILT = (53 * Math.PI) / 180;
const FOV = 28;
const BACK = '#060b0f';
const TONES = { warm: [1.0, 0.60, 0.24], cold: [0.36, 0.62, 0.85], red: [1.0, 0.20, 0.10] } as const;
const PATHS = {
  own: { color: '#ffe0ae', width: 0.0052, dash: 0, tip: 7, opacity: 0.95 },
  foe: { color: '#ff5a3a', width: 0.0076, dash: 0, tip: 6, opacity: 0.95 },
  ring: { color: '#e9dcc0', width: 0.0022, dash: 2.4, tip: 0, opacity: 0.55 },
} as const;

const loadImage = (name: string): Promise<HTMLImageElement> => new Promise((resolve, reject) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = () => reject(new Error(name));
  image.src = ASSETS + name;
});
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export class MapScene {
  readonly camera = new PerspectiveCamera(FOV, 1, 1, 4000);
  readonly view: View = { x: 0, z: 0, dist: 520 };
  motion = true;
  /** 每畫一格呼叫一次，讓網頁上的標籤跟著地圖走。 */
  onFrame: () => void = () => {};
  onUserMove: () => void = () => {};

  private readonly scene = new Scene();
  private readonly tribes: Record<'came' | 'absent' | 'target', Map<TribeId, number>> = { came: new Map(), absent: new Map(), target: new Map() };
  private want: TribeLight = { came: [], absent: [], target: [], whole: false, dark: [] };
  private darkness = 0;
  private whole = 0;
  private lampNow = new Map<string, Lamp & { now: number; goal: number }>();
  private paths = new Map<string, { path: GroundPath; leaving: boolean; kind: Path['kind'] }>();
  private flight: { from: View; to: View; start: number; ms: number; lift: number } | null = null;
  private insets: Insets = { left: 0, right: 0, top: 0, bottom: 0 };
  private size = { w: 1, h: 1 };
  private dirty = true;
  private last = 0;
  private drawn = 0;
  private flickering = false;
  private moonGoal = 1;
  private tribeTexture!: CanvasTexture;
  private tribeContext!: CanvasRenderingContext2D;
  private tribeCells: HTMLCanvasElement[] = [];
  private material!: ShaderMaterial;
  private readonly v = new Vector3();

  private constructor(readonly renderer: WebGLRenderer, readonly ground: Ground, images: Record<string, HTMLImageElement>) {
    renderer.setClearColor(new Color(BACK), 1);
    this.buildTribes(images.tribes!);
    this.buildLand(images);
  }

  static async create(canvas: HTMLCanvasElement): Promise<MapScene> {
    const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    try {
      const names = ['height.png', 'slope-x.webp', 'slope-y.webp', 'relief.webp', 'water.webp', 'rivers.webp', 'tribes.webp'];
      const loaded = await Promise.all(names.map(loadImage));
      const images = Object.fromEntries(names.map((name, i) => [name.split('.')[0]!, loaded[i]!]));
      return new MapScene(renderer, Ground.from(images.height!), images);
    } catch (error) {
      renderer.dispose();
      throw error;
    }
  }

  private buildLand(images: Record<string, HTMLImageElement>): void {
    const { w, h } = this.ground;
    const position = new Float32Array(w * h * 3), uv = new Float32Array(w * h * 2);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const k = j * w + i, u = i / (w - 1), v = j / (h - 1);
      const x = (u - 0.5) * FRAME.kmX, z = (v - 0.5) * FRAME.kmY;
      position.set([x, this.ground.at(x, z), z], k * 3);
      uv.set([u, 1 - v], k * 2);
    }
    const index = new Uint32Array((w - 1) * (h - 1) * 6);
    let at = 0;
    for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) {
      const a = j * w + i, b = a + 1, c = a + w, d = c + 1;
      index.set([a, c, b, b, c, d], at);
      at += 6;
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(position, 3));
    geometry.setAttribute('uv', new BufferAttribute(uv, 2));
    geometry.setIndex(new BufferAttribute(index, 1));
    const texture = (name: string) => {
      const t = new Texture(images[name]);
      t.colorSpace = NoColorSpace;
      t.minFilter = LinearMipmapLinearFilter;
      t.magFilter = LinearFilter;
      t.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
      t.needsUpdate = true;
      return { value: t };
    };
    this.material = new ShaderMaterial({
      vertexShader: landVertex, fragmentShader: landFragment,
      uniforms: {
        uSlopeX: texture('slope-x'), uSlopeY: texture('slope-y'), uRelief: texture('relief'), uWater: texture('water'), uRivers: texture('rivers'),
        uTribes: { value: this.tribeTexture },
        uLamps: { value: Array.from({ length: MAX_LAMPS }, () => new Vector4()) },
        uLampTone: { value: Array.from({ length: MAX_LAMPS }, () => new Vector4()) },
        uMoon: { value: 1 }, uWhole: { value: 0 },
        uBack: { value: new Vector3(0.00046, 0.00159, 0.0030) },
      },
    });
    const land = new Mesh(geometry, this.material);
    land.frustumCulled = false;
    this.scene.add(land);
  }

  private buildTribes(atlas: HTMLImageElement): void {
    const [w, h] = FRAME.tribeCell as [number, number];
    this.tribeCells = [...FRAME.tribes, 'whole'].map((_, i) => {
      const cell = document.createElement('canvas');
      cell.width = w; cell.height = h;
      const context = cell.getContext('2d', { willReadFrequently: true })!;
      context.drawImage(atlas, (i % 5) * w, Math.floor(i / 5) * h, w, h, 0, 0, w, h);
      const data = context.getImageData(0, 0, w, h);
      for (let k = 0; k < data.data.length; k += 4) {
        data.data[k + 3] = data.data[k]!;
        data.data[k] = data.data[k + 1] = data.data[k + 2] = 255;
      }
      context.putImageData(data, 0, 0);
      return cell;
    });
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    this.tribeContext = canvas.getContext('2d')!;
    this.tribeTexture = new CanvasTexture(canvas);
    this.tribeTexture.colorSpace = NoColorSpace;
    this.tribeTexture.generateMipmaps = false;
    this.tribeTexture.minFilter = LinearFilter;
    this.paintTribes();
  }

  private paintTribes(): void {
    const c = this.tribeContext, { width: w, height: h } = c.canvas;
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
    c.fillStyle = '#000';
    c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'lighter';
    const tint = document.createElement('canvas');
    tint.width = w; tint.height = h;
    const t = tint.getContext('2d')!;
    const stamp = (cell: HTMLCanvasElement, color: string, power: number) => {
      if (power < 0.004) return;
      t.globalCompositeOperation = 'copy';
      t.drawImage(cell, 0, 0);
      t.globalCompositeOperation = 'source-in';
      t.fillStyle = color;
      t.fillRect(0, 0, w, h);
      c.globalAlpha = Math.min(1, power);
      c.drawImage(tint, 0, 0);
    };
    for (const [kind, color] of [['came', '#f00'], ['absent', '#0f0'], ['target', '#00f']] as const)
      for (const [tribe, power] of this.tribes[kind]) stamp(this.tribeCells[FRAME.tribes.indexOf(tribe)]!, color, power);
    stamp(this.tribeCells[FRAME.tribes.length]!, '#f00', this.whole);
    if (this.darkness > 0.004) {
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = this.darkness;
      for (const spot of this.want.dark) {
        const x = (spot.x / FRAME.kmX + 0.5) * w, y = (spot.z / FRAME.kmY + 0.5) * h;
        const g = c.createRadialGradient(x, y, 1.5, x, y, 9);
        g.addColorStop(0, '#000'); g.addColorStop(0.45, '#000c'); g.addColorStop(1, '#0000');
        c.fillStyle = g;
        c.fillRect(x - 10, y - 10, 20, 20);
      }
    }
    this.tribeTexture.needsUpdate = true;
  }

  // ── 對外的操作 ──

  setTribes(light: TribeLight): void {
    this.want = light;
    this.dirty = true;
  }

  setLamps(lamps: Lamp[]): void {
    const keep = new Set(lamps.map((l) => l.id));
    for (const [id, lamp] of this.lampNow) if (!keep.has(id)) lamp.goal = 0;
    for (const lamp of lamps.slice(0, MAX_LAMPS)) {
      const old = this.lampNow.get(lamp.id);
      this.lampNow.set(lamp.id, { ...lamp, now: old?.now ?? 0, goal: lamp.power });
    }
    this.dirty = true;
  }

  setMoon(level: number): void { this.moonGoal = level; this.dirty = true; }

  setPaths(paths: Path[]): void {
    const keep = new Set(paths.map((p) => p.id));
    for (const [id, entry] of this.paths) if (!keep.has(id)) entry.leaving = true;
    for (const { id, points, kind } of paths) {
      const old = this.paths.get(id);
      if (old) { old.leaving = false; continue; }
      const path = new GroundPath(points, this.ground, PATHS[kind], kind === 'ring');
      path.head = kind === 'ring' || !this.motion ? 1 : 0;
      if (kind === 'ring') path.mesh.material.uniforms.uOpacity!.value = 0;
      this.scene.add(path.mesh);
      this.paths.set(id, { path, leaving: false, kind });
    }
    this.dirty = true;
  }

  resize(w: number, h: number, insets: Insets): void {
    this.size = { w, h };
    this.insets = insets;
    const coarse = matchMedia('(pointer: coarse)').matches;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, coarse ? 1.6 : 2));
    this.renderer.setSize(w, h, false);
    this.applyCamera();
  }

  /** 讓一群地點都落在沒被文字蓋住的範圍裡。 */
  frameFor(spots: Spot[], minWidth: number): View {
    const xs = spots.map((s) => s.x), zs = spots.map((s) => s.z);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    const freeW = Math.max(160, this.size.w - this.insets.left - this.insets.right);
    const freeH = Math.max(160, this.size.h - this.insets.top - this.insets.bottom);
    const w = Math.max(minWidth, (x1 - x0) * 1.35), h = Math.max(minWidth * 0.62, (z1 - z0) * 1.38);
    const perPixel = Math.max(w / freeW, (h * Math.sin(TILT)) / freeH);
    const dist = (perPixel * this.size.h) / (2 * Math.tan((FOV * Math.PI) / 360));
    return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, dist: Math.min(760, Math.max(70, dist)) };
  }

  flyTo(to: View, quick = false): void {
    const from = { ...this.view };
    const travel = Math.hypot(to.x - from.x, to.z - from.z), zoom = Math.abs(Math.log(to.dist / from.dist));
    if (!this.motion || quick) {
      Object.assign(this.view, to);
      this.flight = null;
    } else if (travel > 0.5 || zoom > 0.01) {
      const ms = Math.min(2600, 900 + travel * 7 + zoom * 700);
      this.flight = { from, to, start: performance.now(), ms, lift: Math.min(0.42, travel / 420) };
    }
    this.applyCamera();
  }

  stopFlight(): void { this.flight = null; }

  panBy(dx: number, dy: number): void {
    const k = (2 * this.view.dist * Math.tan((FOV * Math.PI) / 360)) / this.size.h;
    this.view.x -= dx * k;
    this.view.z -= (dy * k) / Math.sin(TILT);
    this.clamp();
    this.applyCamera();
  }

  zoomAt(factor: number, px: number, py: number): void {
    const before = this.pick(px, py);
    this.view.dist = Math.min(760, Math.max(60, this.view.dist * factor));
    this.applyCamera();
    const after = this.pick(px, py);
    if (before && after) {
      this.view.x += before.x - after.x;
      this.view.z += before.z - after.z;
    }
    this.clamp();
    this.applyCamera();
  }

  private clamp(): void {
    this.view.x = Math.min(125, Math.max(-125, this.view.x));
    this.view.z = Math.min(170, Math.max(-175, this.view.z));
  }

  private pick(px: number, py: number): Spot | null {
    this.v.set((px / this.size.w) * 2 - 1, -(py / this.size.h) * 2 + 1, 0.5).unproject(this.camera).sub(this.camera.position);
    if (this.v.y > -1e-4) return null;
    const t = -this.camera.position.y / this.v.y;
    return { x: this.camera.position.x + this.v.x * t, z: this.camera.position.z + this.v.z * t };
  }

  /** 世界座標轉螢幕像素。 */
  project(x: number, z: number, lift = 0): { x: number; y: number; shown: boolean } {
    this.v.set(x, this.ground.at(x, z) + lift, z).project(this.camera);
    return { x: (this.v.x * 0.5 + 0.5) * this.size.w, y: (-this.v.y * 0.5 + 0.5) * this.size.h, shown: this.v.z < 1 };
  }

  private applyCamera(): void {
    const { w, h } = this.size, { left, right, top, bottom } = this.insets;
    this.camera.aspect = w / h;
    this.camera.setViewOffset(w, h, (right - left) / 2, (bottom - top) / 2, w, h);
    const { x, z, dist } = this.view;
    this.camera.position.set(x, Math.sin(TILT) * dist, z + Math.cos(TILT) * dist);
    this.camera.lookAt(x, 0, z);
    this.camera.updateMatrixWorld();
    this.dirty = true;
  }

  // ── 每一格 ──

  start(): void {
    const tick = (now: number) => {
      requestAnimationFrame(tick);
      if (document.hidden) return;
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      const busy = this.step(now, dt);
      // 只剩燈火在晃的時候不必全速畫，省電
      if (busy || (this.flickering && now - this.drawn > 55)) { this.drawn = now; this.render(); }
    };
    this.last = performance.now();
    requestAnimationFrame(tick);
  }

  private step(now: number, dt: number): boolean {
    let busy = this.dirty;
    this.dirty = false;
    if (this.flight) {
      const f = this.flight, t = Math.min(1, (now - f.start) / f.ms), k = ease(t);
      this.view.x = mix(f.from.x, f.to.x, k);
      this.view.z = mix(f.from.z, f.to.z, k);
      this.view.dist = Math.exp(mix(Math.log(f.from.dist), Math.log(f.to.dist), k)) * (1 + f.lift * Math.sin(Math.PI * k));
      if (t >= 1) this.flight = null;
      this.applyCamera();
      busy = true;
    }
    const rate = this.motion ? 1 - Math.exp(-dt * 2.6) : 1;
    busy = this.stepTribes(rate) || busy;
    busy = this.stepLamps(now, rate) || busy;
    const moon = this.material.uniforms.uMoon!;
    if (Math.abs(moon.value - this.moonGoal) > 0.002) { moon.value = mix(moon.value, this.moonGoal, rate); busy = true; }
    for (const [id, { path, leaving, kind }] of this.paths) {
      const u = path.mesh.material.uniforms;
      u.uWidth!.value = this.view.dist * PATHS[kind].width * 0.5;
      const goal = leaving ? 0 : PATHS[kind].opacity;
      if (Math.abs(u.uOpacity!.value - goal) > 0.005) { u.uOpacity!.value = mix(u.uOpacity!.value, goal, this.motion ? 1 - Math.exp(-dt * 5) : 1); busy = true; }
      if (!leaving && path.head < 1) { path.head = Math.min(1, path.head + dt / Math.min(3.4, 1.1 + path.total / 90)); busy = true; }
      if (kind === 'foe' && this.motion && !leaving) { u.uFlow!.value += dt * 7; busy = true; }
      if (leaving && u.uOpacity!.value < 0.02) {
        this.scene.remove(path.mesh);
        path.dispose();
        this.paths.delete(id);
        busy = true;
      }
    }
    return busy;
  }

  private stepTribes(rate: number): boolean {
    let moved = false;
    for (const kind of ['came', 'absent', 'target'] as const) {
      const wanted = new Set(this.want[kind]);
      for (const tribe of Object.keys(TRIBES) as TribeId[]) {
        const goal = wanted.has(tribe) ? 1 : 0, now = this.tribes[kind].get(tribe) ?? 0;
        if (Math.abs(goal - now) < 0.004) continue;
        this.tribes[kind].set(tribe, Math.abs(goal - now) < 0.01 ? goal : mix(now, goal, rate));
        moved = true;
      }
    }
    const all = this.want.whole ? 1 : 0;
    if (Math.abs(all - this.whole) > 0.004) { this.whole = mix(this.whole, all, rate * 0.7); moved = true; }
    const goal = this.want.dark.length ? 1 : 0;
    if (Math.abs(goal - this.darkness) > 0.004) { this.darkness = mix(this.darkness, goal, rate); moved = true; }
    if (moved) this.paintTribes();
    return moved;
  }

  private stepLamps(now: number, rate: number): boolean {
    let busy = false, i = 0;
    this.flickering = false;
    const spots = this.material.uniforms.uLamps!.value as Vector4[], tones = this.material.uniforms.uLampTone!.value as Vector4[];
    for (const [id, lamp] of this.lampNow) {
      if (Math.abs(lamp.now - lamp.goal) > 0.003) { lamp.now = mix(lamp.now, lamp.goal, rate); busy = true; }
      if (lamp.goal === 0 && lamp.now < 0.01) { this.lampNow.delete(id); busy = true; continue; }
      if (i >= MAX_LAMPS) break;
      // 油燈的火會微微晃；關掉動態就不晃
      const flicker = this.motion && lamp.tone !== 'cold'
        ? 1 + 0.045 * Math.sin(now / 173 + lamp.at.x) + 0.035 * Math.sin(now / 71 + lamp.at.z * 2) : 1;
      if (flicker !== 1) this.flickering = true;
      const tone = TONES[lamp.tone];
      spots[i]!.set(lamp.at.x, this.ground.at(lamp.at.x, lamp.at.z) + 1.6, lamp.at.z, lamp.radius);
      tones[i]!.set(tone[0], tone[1], tone[2], lamp.now * flicker);
      i++;
    }
    for (; i < MAX_LAMPS; i++) tones[i]!.w = 0;
    return busy;
  }

  private render(): void {
    this.renderer.render(this.scene, this.camera);
    this.onFrame();
  }

  /** 截圖與檢查用：立刻把所有動畫走完並畫一格。 */
  settle(): void {
    if (this.flight) { Object.assign(this.view, this.flight.to); this.flight = null; this.applyCamera(); }
    for (let i = 0; i < 40; i++) this.step(performance.now(), 0.05 * 4);
    this.render();
  }

  get moving(): boolean { return this.flight !== null; }
}

export const spotOf = (lon: number, lat: number): Spot => toFlat(lon, lat);
