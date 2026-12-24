// 會幕上的雲和光（出 40:34-38），開場和第八天共用；遠處一圈一圈的帳棚也在這裡。
// makeGlory(W, { small }) 之後，場景每一格呼叫：
//   W.glory({ drop, thick, light, fire, spread })  雲降下多少、濃淡、裡面的光、夜裡的火光、光漫到院子
//   W.rings()                                      換成一圈一圈排好的帳棚
// 全部只看傳進來的值和時鐘，能拖曳、能倒退。
import * as T from 'three';
import { U } from './craft.js';   // 不可引 world.js：它一載入就要瀏覽器，測試會讀到這個檔

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), soft = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const hash = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
/** 值雜訊；per 大於 0 時在那個週期重複（貼圖接得起來） */
function noise(x, y, z, per = 0) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x - i, g = y - j, h = z - k, e = (t) => t * t * (3 - 2 * t), w = (v) => per ? ((v % per) + per) % per : v;
  const q = (a, b, c) => hash(w(i + a), w(j + b), w(k + c)), u = e(f), v = e(g), s = e(h), L = (a, b, t) => a + (b - a) * t;
  return L(L(L(q(0, 0, 0), q(1, 0, 0), u), L(q(0, 1, 0), q(1, 1, 0), u), v), L(L(q(0, 0, 1), q(1, 0, 1), u), L(q(0, 1, 1), q(1, 1, 1), u), v), s);
}

/* ------------------------------------------------ 雲的形狀（先算好，存成立體貼圖） */
const SIZE = [23, 12.5, 18];   // 公尺：長（東西）、高、寬
const GROW = [1.22, 1.30, 1.30];   // 畫到場景裡時放大多少
const FLOOR = .9;   // 這個高度以下沒有雲；盒子從這裡畫起，站在底下的相機才不會跑進盒子裡
// 一團一團：[x, y, z, 半徑x, 半徑y, 半徑z]，x z 從中心算，y 從盒底算
const LUMPS = [
  [-6.2, 2.9, 0, 3.9, 2.0, 4.0], [-.6, 2.8, .7, 5.0, 2.3, 4.8], [4.9, 2.9, -.4, 3.9, 2.0, 4.1], [7.9, 3.1, 1.3, 2.2, 1.5, 2.3],
  [-3.2, 5.3, .4, 3.4, 2.9, 3.4], [2.4, 5.7, -.8, 3.7, 3.1, 3.5], [-7.2, 4.3, -1.8, 2.5, 2.1, 2.5], [6.4, 4.7, 1.9, 2.4, 2.1, 2.3], [.3, 4.3, 3.6, 2.6, 2.2, 2.5], [1.1, 4.4, -4.0, 2.9, 2.3, 2.8], [-4.6, 3.6, 3.2, 2.2, 1.7, 2.2], [5.0, 3.6, -3.6, 2.3, 1.8, 2.2],
  [-.7, 8.3, .1, 2.9, 2.6, 2.8], [2.7, 7.9, 1.2, 2.1, 1.9, 2.1], [-3.4, 7.4, -1.2, 2.1, 1.9, 2.1], [.9, 9.7, -.5, 1.7, 1.5, 1.7],
];
function bakeShape() {
  const [nx, ny, nz] = [96, 56, 72], data = new Uint8Array(nx * ny * nz);
  let p = 0;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++, p++) {
    const x = ((i + .5) / nx - .5) * SIZE[0], y = (j + .5) / ny * SIZE[1], z = ((k + .5) / nz - .5) * SIZE[2];
    let m = -1;
    for (const l of LUMPS) m = Math.max(m, 1 - Math.hypot((x - l[0]) / l[3], (y - l[1]) / l[4], (z - l[2]) / l[5]));
    if (m < -.55) continue;
    const n = noise(x * .62, y * .62, z * .62) * .6 + noise(x * 1.35 + 9, y * 1.35, z * 1.35) * .28 + noise(x * 2.8, y * 2.8 + 4, z * 2.8) * .12;
    const edge = soft(0, 1.2, SIZE[0] / 2 - Math.abs(x)) * soft(0, 1.2, SIZE[2] / 2 - Math.abs(z)) * soft(0, .9, SIZE[1] - y);
    data[p] = 255 * clamp(.36 + m * 1.45 + (n - .5) * 1.5) * soft(.5, 1.9, y) * edge;
  }
  return texture3(data, nx, ny, nz, T.RedFormat, T.ClampToEdgeWrapping);
}
function bakeDetail() {
  const n = 32, data = new Uint8Array(n * n * n * 4);
  let p = 0;
  for (let k = 0; k < n; k++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) {
    const s = c * 17, v = noise(i / 8 + s, j / 8, k / 8, 4) * .55 + noise(i / 4, j / 4 + s, k / 4, 8) * .30 + noise(i / 2, j / 2, k / 2 + s, 16) * .15;
    data[p++] = 255 * clamp((v - .5) * 1.5 + .5);
  }
  return texture3(data, n, n, n, T.RGBAFormat, T.RepeatWrapping);
}
function texture3(data, x, y, z, format, wrap) {
  const t = new T.Data3DTexture(data, x, y, z);
  t.format = format; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = t.wrapR = wrap; t.unpackAlignment = 1; t.needsUpdate = true;
  return t;
}

const VERT = 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }';
const FRAG = /* glsl */`
precision highp sampler3D;
uniform sampler3D shape, detail;
uniform vec3 origin, size, grow, sunDir, sunCol, ambLo, ambHi, fogCol;
uniform float time, thick, light, fire, fogNear, fogFar;
varying vec3 vW;
vec2 box(vec3 ro, vec3 rd, vec3 a, vec3 b){ vec3 i=1./rd, t0=(a-ro)*i, t1=(b-ro)*i, n=min(t0,t1), f=max(t0,t1); return vec2(max(max(n.x,n.y),n.z), min(min(f.x,f.y),f.z)); }
// p 是盒子裡的公尺座標
float rough(vec3 p){ return texture(shape, p/size + vec3(.5,0.,.5)).r; }
float dens(vec3 p){
  vec4 w=texture(detail, p*.075 + vec3(time*.0042, -time*.0025, time*.003));
  vec3 q=p+(w.rgb-.5)*1.5;
  float s=rough(q);
  if(s<=0.) return 0.;
  float e=texture(detail, q*.26 + vec3(-time*.005, time*.007, 0.)).a*.65+texture(detail, q*.55 + vec3(0., time*.011, -time*.008)).r*.35;
  #ifdef FINE
  // 走近看還要有細的起伏
  e+=(texture(detail, q*1.35 + vec3(time*.012, time*.018, 0.)).g-.5)*.34;
#endif
  return smoothstep(.16,.50, s-(e-.36)*.95);
}
void main(){
  vec3 ro=cameraPosition, rd=normalize(vW-ro);
  vec3 lo=origin+vec3(-size.x*.5,FLOOR,-size.z*.5)*grow;
  vec2 h=box(ro,rd,lo,origin+vec3(size.x*.5,size.y,size.z*.5)*grow);
  float t0=max(h.x,0.), t1=h.y;
  // 會幕本身擋住後面的雲
  vec2 tab=box(ro,rd,vec3(-27.95,0.,-2.3),vec3(-14.5,4.45,2.3));
  if(tab.y>max(tab.x,0.)) t1=min(t1,max(tab.x,0.));
  if(t1<=t0) discard;
  float ds=(t1-t0)/float(STEPS);
  float jit=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  vec3 sum=vec3(0.); float T=1., far=0.;
  float beat=.80+.13*sin(time*.83)+.07*sin(time*2.17+1.3);
  // 視線離雲心越近越亮：光先在正中間，再往邊緣
  vec3 core=vec3(1.3,3.8,.7);
  vec3 eye=(ro-origin)/grow, ray=normalize(rd/grow);
  float aim=exp(-pow(length(cross(core-eye,ray)*vec3(.82,1.12,.95))/(.9+light*2.9),2.0))*smoothstep(.0,.7,light);
  for(int i=0;i<STEPS;i++){
    vec3 p=(ro+rd*(t0+ds*(float(i)+jit))-origin)/grow;
    float d=dens(p);
    if(d<.004) continue;
    float a=1.-exp(-d*thick*ds*2.3);
    float up=clamp((p.y-1.2)/8.,0.,1.);
    float s1=rough(p+sunDir*.8), s2=rough(p+sunDir*2.2);
    float sh=exp(-(s1*2.4+s2*1.9));
    // 雲底下有地面反上來的暖光；靠太陽的方向再讀一次細的起伏
    vec3 c=mix(ambLo,ambHi,up)*(1.-.34*d) + sunCol*sh + sunCol*vec3(.20,.13,.07)*(1.-up)*(1.-up);
    // 一小團一小團的明暗，走近看才不會平
    c*=.70+.62*texture(detail, p*.21 + sunDir*.07 + vec3(-time*.004, time*.006, 0.)).b;
    if(light>0.){
      vec3 to=core-p; float L=length(to); vec3 v=to/max(L,.001);
      // through：往光源那邊越薄越透亮，一團一團的凹凸靠它分出來
      float occ=rough(p+v*.6)*.8+rough(p+v*1.6)*.6;
      float through=exp(-occ*1.15);
      float near=exp(-pow(length(to*vec3(.80,1.1,.95))/(3.0+light*4.6),2.2));
      float g=max(near, aim);
      c*=1.-.45*light*(1.-g);   // 邊緣留暗
      float k=clamp(light*g*(.45+1.3*through),0.,1.);
      vec3 warm=mix(vec3(1.9,.92,.24),vec3(5.6,3.3,.95),clamp(g*through*1.8-.12,0.,1.));
      c=mix(c, c*.42+warm, k*.95);
    }
    if(fire>0.){
      vec3 to=vec3(.6,2.3,.3)-p; float r=length(to*vec3(.62,.95,.8)); vec3 v=to/max(length(to),.001);
      float occ=rough(p+v*.8)+rough(p+v*2.0)*.7;
      float n=texture(detail, p*.085 + vec3(time*.011, -time*.037, 0.)).g;
      float n2=texture(detail, p*.19 + vec3(0., -time*.062, time*.016)).b;
      float tongue=smoothstep(.40,.78,n*.68+n2*.32);
      float g=exp(-pow(r/5.6,2.2));
      c+=mix(vec3(1.0,.30,.04),vec3(2.7,1.35,.30),tongue)*(fire*beat*g*(.18+1.25*tongue)*(.22+.78*exp(-occ*1.25)));
    }
    if(far==0.) far=t0+ds*float(i);
    sum+=T*a*c; T*=1.-a;
    if(T<.015) break;
  }
  float A=1.-T;
  if(A<.003) discard;
  float fog=smoothstep(fogNear,fogFar,far)*.75;
  sum=mix(sum, fogCol*A, fog*(1.-.6*max(light,fire)));
  gl_FragColor=vec4(sum,A);
}`;

// 每一種天色下，雲外面受到的光
const SKIN = {
  dawn: { sun: [1.05, .66, .42], lo: [.20, .17, .27], hi: [.50, .44, .60] },
  morning: { sun: [1.02, .72, .42], lo: [.12, .14, .25], hi: [.36, .42, .60] },
  day: { sun: [.90, .84, .74], lo: [.38, .41, .50], hi: [.70, .74, .84] },
  dusk: { sun: [1.05, .60, .32], lo: [.16, .13, .24], hi: [.44, .34, .48] },
  night: { sun: [.035, .045, .09], lo: [.012, .014, .030], hi: [.035, .048, .10] },
  tent: { sun: [.1, .07, .05], lo: [.03, .02, .02], hi: [.07, .05, .04] },
};

/* ------------------------------------------------ 門簾和院門布縫裡的光 */
const GLOW_V = 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
function glowPlane(frag, w, h, at, k, time) {
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { k, time }, vertexShader: GLOW_V, fragmentShader: `uniform float k,time; varying vec2 u; void main(){ ${frag} }` }));
  m.rotation.y = Math.PI / 2; m.position.set(...at); m.renderOrder = 2; return m;
}
// 會幕門簾：整面像裡面點著燈，下半最暖；幅與幅之間的縫和兩邊最亮
const DOOR = `float x=u.x*4., seam=abs(fract(x+.5)-.5), pleat=.70+.30*sin(x*31.+sin(u.y*5.)*1.5);
  float low=1.-.62*u.y; float line=exp(-pow(seam/(.016+.040*(1.-u.y)),2.))*step(.5,x)*step(x,3.5);
  float side=exp(-pow(min(u.x,1.-u.x)/.022,2.));
  float body=(.55+.30*sin(u.x*3.14159))*pleat*low*(1.+.07*sin(time*.9+u.x*5.));
  float halo=exp(-seam*7.)*low*.30*step(.5,x)*step(x,3.5);
  float foot=exp(-pow(u.y/.030,2.));
  vec3 c=vec3(.92,.36,.05)*(body+halo)+vec3(2.7,1.6,.55)*((line+side*.8)*low+foot*.9);
  gl_FragColor=vec4(c*k,1.);`;
// 門前漫出來的暖氣：柱子和簾邊外面一圈
const BLOOM = `vec2 q=(u-vec2(.5,.36))*vec2(2.,2.3); float g=exp(-dot(q,q)*1.9)*(1.-smoothstep(.75,1.,abs(u.x-.5)*2.))*smoothstep(0.,.12,u.y);
  gl_FragColor=vec4(vec3(1.0,.52,.14)*g*.22*k,1.);`;
// 照到地上的一片光：離門越遠越寬越淡，順著簾縫有幾道亮的
const SPILL = `float d=u.x, w=(u.y-.5)*2., half_=.52+.48*d;
  float across=1.-smoothstep(half_-.28,half_,abs(w)); float ray=.68+.32*pow(.5+.5*cos(w/half_*9.425),3.);
  float g=across*ray*exp(-d*2.6)*(1.-smoothstep(.75,1.,d));
  gl_FragColor=vec4(vec3(1.35,.74,.24)*g*.85*k,1.);`;
// 院門：四幅布之間的細縫和底下的空隙
const GATE = `float x=u.x*4.; float seam=abs(x-floor(x+.5))*2.25;
  float line=exp(-pow(seam/(.022+.045*(1.-u.y)*(1.-u.y)),2.))*(1.-smoothstep(.55,.97,u.y));
  float halo=exp(-seam*5.)*(1.-u.y)*.22;
  float foot=exp(-pow((u.y-.02)/.022,2.))*(.75+.25*sin(x*23.));
  gl_FragColor=vec4(vec3(1.7,1.05,.46)*(line+halo+foot*.7)*k*(1.+.07*sin(time*1.1+x*2.)),1.);`;

/* ------------------------------------------------ 一圈一圈的帳棚 */
/** 和院子模型裡的帳棚同一個形狀（scripts/story/blender/set.py 的 camp） */
function tentShape() {
  const nu = 18, nv = 10, L = 3.1, Wd = 2.0, H = 1.75, pos = [], uv = [], ix = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, q = Math.abs(v - .5) * 2, peak = 1 - .30 * Math.sin(u * Math.PI * 3) ** 2, e = Math.min(u, 1 - u);
    pos.push((u - .5) * 2 * L, Math.max(.02, H * peak * (1 - q ** 1.25) * Math.min(1, .42 + e * 4) + .03 * (noise(u * 7, v * 7, 1) - .5)), (v - .5) * 2 * Wd * (1 + .1 * Math.cos(u * 9)));
    uv.push(u * 6, v * 4.5);
    if (i < nu && j < nv) { const a = j * (nu + 1) + i; ix.push(a, a + nu + 1, a + 1, a + 1, a + nu + 1, a + nu + 2); }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  return g;
}
/** 幾圈、每圈的半長半寬；中心在院子中央。keep(x,z) 回傳 false 的地方空下來給人 */
function makeRings(mat, small, keep) {
  const spots = [], rnd = (i, k) => hash(i, k, 7);
  [[31, 21], [40, 29], [50, 38], [61, 48], [74, 60], [89, 73]].forEach(([a, b], r) => {
    const per = Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b))), n = Math.floor(per / 8.6);
    for (let i = 0; i < n; i++) {
      const w = (i + .5 * (r % 2) + .18 * (rnd(i, r) - .5)) / n * Math.PI * 2, x = -8.1 + Math.cos(w) * (a + (rnd(i, r + 9) - .5) * 1.8), z = Math.sin(w) * (b + (rnd(i, r + 19) - .5) * 1.8);
      if (x > 12 && Math.abs(z) < 4.5 || !keep(x, z)) continue;
      spots.push([x, z, Math.atan2(-Math.cos(w) / a, -Math.sin(w) / b) + (rnd(i, r + 29) - .5) * .16, .80 + .28 * rnd(i, r + 39), rnd(i, r + 49)]);
    }
  });
  const list = small ? spots.filter((_, i) => i % 2 === 0) : spots;
  const mesh = new T.InstancedMesh(tentShape(), mat, list.length), o = new T.Object3D(), c = new T.Color();
  list.forEach(([x, z, yaw, s, tone], i) => {
    o.position.set(x, 0, z); o.rotation.set(0, yaw, 0); o.scale.set(s * (small ? 1.25 : 1), s * (small ? 1.1 : 1), s * (small ? 1.25 : 1)); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
    mesh.setColorAt(i, c.setRGB(.86 + tone * .75, .84 + tone * .66, .82 + tone * .52));
  });
  mesh.castShadow = mesh.receiveShadow = true; mesh.computeBoundingSphere();
  return mesh;
}

export function makeGlory(W, { small = Math.min(innerWidth, innerHeight) < 600, keep = () => true } = {}) {
  if (W.glory) return;   // 開場和第八天誰先載入就用誰的，燈和雲只放一套
  const scene = W.world.set.parent, k = { value: 0 }, gk = { value: 0 };
  const u = {
    shape: { value: bakeShape() }, detail: { value: bakeDetail() }, origin: { value: new T.Vector3() }, size: { value: new T.Vector3(...SIZE) }, grow: { value: new T.Vector3(...GROW) },
    sunDir: U.sunDir, sunCol: { value: new T.Color() }, ambLo: { value: new T.Color() }, ambHi: { value: new T.Color() }, fogCol: { value: new T.Color() },
    time: U.time, thick: { value: 1 }, light: { value: 0 }, fire: { value: 0 }, fogNear: { value: 26 }, fogFar: { value: 190 },
  };
  const mat = new T.ShaderMaterial({ transparent: true, premultipliedAlpha: true, depthWrite: false, defines: { STEPS: small ? 36 : 60, FLOOR: FLOOR.toFixed(2), ...(small ? {} : { FINE: 1 }) }, uniforms: u, vertexShader: VERT, fragmentShader: FRAG });
  const box = new T.BoxGeometry(SIZE[0], SIZE[1] - FLOOR, SIZE[2]); box.translate(0, (SIZE[1] + FLOOR) / 2, 0); box.scale(...GROW);
  const cloud = new T.Mesh(box, mat); cloud.frustumCulled = false; cloud.renderOrder = 3; cloud.visible = false; scene.add(cloud);
  // 三盞燈一開始就放著、亮度 0：遠照帳棚頂的火、近照院子的火、漫到地面和臉上的光
  // 火光只照得到會幕附近：朝會幕的那一面是暖的，外圈和沙地仍是月色
  const far = new T.PointLight('#ffab52', 0, 62, 1.3), near = new T.PointLight('#ff9c42', 0, 30, 1.4), glow = new T.PointLight('#ffd593', 0, 46, 1.35);
  const porch = new T.PointLight('#ffb45c', 0, 9, 1.3), moon = new T.HemisphereLight('#5078d8', '#18204a', 0);
  porch.position.set(-14.05, 1.5, .2); scene.add(far, near, glow, porch, moon);
  const door = glowPlane(DOOR, 3.94, 4.16, [-14.71, 2.17, 0], k, U.time), gate = glowPlane(GATE, 9, 2.2, [14.52, 1.12, 0], gk, U.time);
  const bloom = glowPlane(BLOOM, 6.2, 5.4, [-14.47, 2.6, 0], k, U.time);
  const spillShape = new T.PlaneGeometry(5.4, 5.6); spillShape.rotateX(-Math.PI / 2); spillShape.translate(2.7, 0, 0);   // u 往東（離門）、v 橫著
  const spill = new T.Mesh(spillShape, door.material.clone()); spill.material.uniforms = { k, time: U.time };
  spill.material.fragmentShader = `uniform float k,time; varying vec2 u; void main(){ ${SPILL} }`; spill.position.set(-14.6, .014, 0); spill.renderOrder = 2;
  door.visible = gate.visible = bloom.visible = spill.visible = false; scene.add(door, gate, bloom, spill);
  W.glory = ({ drop = 1, thick = 1, light = 0, fire = 0, spread = 0 } = {}) => {
    W.world.hide('cloud');
    const name = W.world.L ?? 'morning', s = SKIN[name], t = U.time.value;
    cloud.visible = thick > .005;
    u.origin.value.set(-22.2, 13.8 + (1.05 - 13.8) * drop + .12 * Math.sin(t * .23), 0); cloud.position.copy(u.origin.value);
    u.thick.value = thick; u.light.value = light; u.fire.value = fire;
    u.sunCol.value.setRGB(...s.sun); u.ambLo.value.setRGB(...s.lo); u.ambHi.value.setRGB(...s.hi);
    if (scene.fog) { u.fogCol.value.copy(scene.fog.color); u.fogNear.value = scene.fog.near; u.fogFar.value = scene.fog.far; }
    const beat = 1 + .11 * Math.sin(t * .83) + .06 * Math.sin(t * 2.17 + 1.3) + .03 * Math.sin(t * 5.3);
    far.position.set(-17, u.origin.value.y + 11, 2); far.intensity = 62 * fire * beat;
    near.position.set(-8.5, u.origin.value.y + 3.4, .8); near.intensity = 20 * fire * beat;
    moon.intensity = name === 'night' ? .55 * fire : 0;
    glow.position.set(-11.2, u.origin.value.y + 2.7, 1.2); glow.intensity = (name === 'night' ? 7 : 16) * light + 55 * spread;
    k.value = clamp(light * 1.15 + fire * .35 + spread * .5, 0, 1.4); door.visible = bloom.visible = spill.visible = k.value > .005;
    porch.intensity = (name === 'night' ? 2 : 7) * k.value;
    gk.value = clamp(light * .8 + fire * .65 + spread * .6, 0, 1.2); gate.visible = gk.value > .005;
  };
  let rings;
  W.rings = () => {
    if (!rings) { let cloth; W.world.set.getObjectByName('camp').traverse((o) => { cloth ??= o.material; }); rings = makeRings(cloth, small, keep); scene.add(rings); }
    rings.visible = true; W.world.hide('camp');
  };
  W.onReset(() => { cloud.visible = door.visible = gate.visible = bloom.visible = spill.visible = false; if (rings) rings.visible = false; far.intensity = near.intensity = glow.intensity = porch.intensity = moon.intensity = 0; });
}
