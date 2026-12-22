import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, DoubleSide, Mesh, ShaderMaterial, Vector3 } from 'three';
import { pathFragment, pathVertex } from './shaders';
import type { Flat, Ground } from './geo';

export interface PathStyle { color: string; width: number; dash: number; tip: number; opacity: number }

/** 貼著地面的帶狀線：路線、敵人的來向、位置的可能範圍都用它。 */
export class GroundPath {
  readonly mesh: Mesh<BufferGeometry, ShaderMaterial>;
  readonly total: number;
  /** 線上每一段的位置，給標籤避讓用。 */
  readonly spine: Vector3[];

  constructor(points: Flat[], ground: Ground, readonly style: PathStyle, closed = false) {
    const curve = new CatmullRomCurve3(points.map((p) => new Vector3(p.x, 0, p.z)), closed, 'centripetal');
    const length = curve.getLength();
    const count = Math.min(560, Math.max(40, Math.ceil(length / 0.7)));
    this.spine = curve.getSpacedPoints(count);
    for (const p of this.spine) p.y = Math.max(ground.at(p.x, p.z), ground.at(p.x + 0.8, p.z), ground.at(p.x - 0.8, p.z)) + 0.55;
    const n = this.spine.length;
    const position = new Float32Array(n * 6), side = new Float32Array(n * 6);
    const uv = new Float32Array(n * 4), along = new Float32Array(n * 2);
    const index: number[] = [];
    let run = 0;
    for (let i = 0; i < n; i++) {
      const p = this.spine[i]!;
      const a = this.spine[Math.max(0, i - 1)]!, b = this.spine[Math.min(n - 1, i + 1)]!;
      if (i) run += p.distanceTo(this.spine[i - 1]!);
      const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1;
      for (let s = 0; s < 2; s++) {
        const k = i * 2 + s;
        position.set([p.x, p.y, p.z], k * 3);
        side.set([-dz / l, 0, dx / l], k * 3);
        uv.set([0, s], k * 2);
        along[k] = run;
      }
      if (i < n - 1) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    this.total = run;
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(position, 3));
    geometry.setAttribute('aSide', new BufferAttribute(side, 3));
    geometry.setAttribute('uv', new BufferAttribute(uv, 2));
    geometry.setAttribute('aAlong', new BufferAttribute(along, 1));
    geometry.setIndex(index);
    const material = new ShaderMaterial({
      vertexShader: pathVertex, fragmentShader: pathFragment, transparent: true, depthWrite: false, depthTest: false, side: DoubleSide,
      uniforms: {
        uColor: { value: new Color(style.color).convertLinearToSRGB() }, uHead: { value: 0 }, uTotal: { value: run },
        uDash: { value: style.dash }, uFlow: { value: closed ? -1 : 0 }, uTip: { value: style.tip }, uOpacity: { value: style.opacity }, uWidth: { value: style.width },
      },
    });
    this.mesh = new Mesh(geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
  }

  set head(value: number) { this.mesh.material.uniforms.uHead!.value = value; }
  get head(): number { return this.mesh.material.uniforms.uHead!.value as number; }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
