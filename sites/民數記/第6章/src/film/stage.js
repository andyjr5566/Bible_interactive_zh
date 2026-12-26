// 畫面：把畫鋪滿螢幕，鏡頭慢慢動。有深度圖的畫，近的東西和遠的東西會錯開一點；有燈火的地方會閃。
// 同一時間最多兩張畫（換畫的時候）。顯示卡不能用時，flat.js 用一般圖片做同樣的取景。
import { clamp, ease, step } from './camera.js';

const VERTEX = 'attribute vec2 a; varying vec2 p; void main(){p=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
const FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 p;
uniform sampler2D artA, artB, farA, farB;
uniform vec4 boxA, boxB, lampA0, lampA1, lampB0, lampB1;
uniform vec2 size, sway, edge;
uniform vec4 flame;
uniform float t, mode, time, dark;
const vec3 NIGHT = vec3(.078,.063,.055);
float hash(vec2 v){vec3 h=fract(v.xyx*.1031);h+=dot(h,h.yzx+33.33);return fract((h.x+h.y)*h.z);}
float noise(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float lamp(vec2 u, vec4 l){vec2 d=(u-l.xy)*vec2(1.78,1.);return exp(-dot(d,d)/max(l.z*l.z,1e-5))*l.w;}
vec3 art(sampler2D img, sampler2D far, vec4 box, vec4 l0, vec4 l1, vec2 px, vec2 fl){
  vec2 u=(px-box.xy)/box.zw;
  float d=texture2D(far,clamp(u,0.,1.)).r;
  vec2 q=clamp(u+sway*(d-.5)*(.4+.6*smoothstep(0.,.06,u.x)*smoothstep(0.,.06,1.-u.x)),.001,.999);
  vec3 k=texture2D(img,q).rgb;
  float g=lamp(u,l0)*fl.x+lamp(u,l1)*fl.y;
  return k*(1.+g*vec3(1.25,1.05,.8))*(1.-.75*smoothstep(0.,.16,-u.y))*(1.-.9*smoothstep(0.,.07,u.x-1.)); // 畫的上緣、右緣之外：延續邊上的顏色，慢慢暗下去
}
void main(){
  vec2 px=vec2(p.x,1.-p.y)*size;
  vec3 a=art(artA,farA,boxA,lampA0,lampA1,px,flame.xy);
  vec3 k=a;
  if(t>0.){
    vec3 b=art(artB,farB,boxB,lampB0,lampB1,px,flame.zw);
    vec2 v=p;
    if(mode<.5) k=mix(a,b,t);
    else if(mode<1.5){ // 暗場：先暗下去，再亮起來
      float o=smoothstep(0.,.42,t), i=smoothstep(.46,1.,t);
      k=mix(a*(1.-o),b*i,step(.44,t));
    } else if(mode<2.5){ // 時間過去：像薄雲的影子從左掃到右
      float m=noise(v*4.)*.65+noise(v*15.)*.25+noise(v*44.)*.1;
      float e=t*1.5-.25-v.x+(m-.5)*.3, w=smoothstep(-.12,.12,e);
      k=mix(a,b,w)*(1.-.45*(1.-smoothstep(0.,.3,abs(e)))*smoothstep(0.,.1,t)*smoothstep(1.,.9,t));
    } else { // 燈一盞一盞亮
      vec2 u=(px-boxB.xy)/boxB.zw;
      float m=noise(u*vec2(15.,9.)+3.7);
      k=mix(a,b,smoothstep(-.12,.12,t*1.3-.15-m));
    }
  }
  // 畫沒有蓋到的地方（直拿手機的下半部）淡進夜色
  float low=smoothstep(edge.x,edge.y,px.y);
  k=mix(k,NIGHT,low);
  vec2 c=(p-.5)*vec2(1.1,1.15);
  k*=1.-.34*dot(c,c)*2.*(1.-low);
  k+=(hash(px+fract(time)*61.)-.5)*.022; // 細微的布紋，放大時不會糊成一片
  gl_FragColor=vec4(mix(NIGHT*.6,k,dark),1.);
}`;
const MODES = { fade: 0, glide: 0, cut: 0, dark: 1, time: 2, sweep: 2, lights: 3 };

export function createStage(canvas, onRestore) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return null;
  let program, places, textures, lost = false;
  const at = name => places[name] ??= gl.getUniformLocation(program, name);

  function setup() {
    program = gl.createProgram(); places = {}; textures = new Map();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source); gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(program, 'a');
    gl.enableVertexAttribArray(corner); gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    ['artA', 'artB', 'farA', 'farB'].forEach((name, i) => gl.uniform1i(at(name), i));
  }
  setup();
  canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); lost = true; });
  canvas.addEventListener('webglcontextrestored', () => { lost = false; setup(); onRestore(); });

  function texture(image) {
    const id = gl.createTexture();
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, id);
    for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
    return id;
  }
  const bind = (unit, id) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, id); };
  const box = (name, { x, y, w, h }) => gl.uniform4f(at(name), x, y, w, h);
  const flicker = (s, k) => .16 + .1 * (.4 * Math.sin(s * 7.3 + k) + .3 * Math.sin(s * 11.9 + k * 2.1) + .3 * Math.sin(s * 3.1 + k * .7));

  return {
    /** 畫一抓下來就放進顯示卡，換畫時才不會頓 */
    async add(name, blobs) {
      const [image, depth] = await Promise.all(blobs.map(blob => createImageBitmap(blob)));
      if (!lost) textures.set(name, { image: texture(image), depth: texture(depth), aspect: image.width / image.height });
      const { width, height } = image; image.close(); depth.close();
      return width / height;
    },
    drop(name) { const entry = textures.get(name); if (!entry) return; gl.deleteTexture(entry.image); gl.deleteTexture(entry.depth); textures.delete(name); },
    /** a 是舊畫、b 是新畫，各有 { name, box, lamps }；t 是換到哪裡（0 到 1） */
    draw({ a, b, t = 0, via = 'fade', width, height, fade, sway = [0, 0], seconds = 0, dark = 1, calm = false }) {
      const next = b || a, one = textures.get(a.name), two = textures.get(next.name);
      if (lost || !one || !two) return;
      const ratio = Math.min(globalThis.devicePixelRatio || 1, 2, Math.sqrt(3200000 / (width * height)));
      const w = Math.round(width * ratio), h = Math.round(height * ratio);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
      bind(0, one.image); bind(1, two.image); bind(2, one.depth); bind(3, two.depth);
      box('boxA', a.box); box('boxB', next.box);
      for (const [end, { lamps = [] }] of [['A', a], ['B', next]]) for (const i of [0, 1]) gl.uniform4f(at('lamp' + end + i), ...(lamps[i] || [0, 0, .001]), lamps[i] ? 1 : 0);
      const [f, g] = [flicker(calm ? 0 : seconds, 0), flicker(calm ? 0 : seconds, 4)];
      gl.uniform4f(at('flame'), f, g, f, g);
      gl.uniform2f(at('size'), width, height); gl.uniform2f(at('sway'), sway[0], sway[1]); gl.uniform2f(at('edge'), fade[0], fade[1]);
      gl.uniform1f(at('t'), b ? (MODES[via] ? clamp(t, 0, 1) : ease(clamp(t, 0, 1))) : 0);
      gl.uniform1f(at('mode'), MODES[via] ?? 0); gl.uniform1f(at('time'), calm ? 0 : seconds % 10); gl.uniform1f(at('dark'), dark);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

/** 顯示卡不能用時，用兩張一般圖片做同樣的取景和換畫 */
export function createFlat(canvas) {
  const host = document.createElement('div'); host.id = 'stage'; host.className = 'flat'; canvas.replaceWith(host);
  const layers = [0, 1].map(() => { const img = document.createElement('img'); img.alt = ''; host.append(img); return img; });
  const veil = document.createElement('i'), urls = new Map(); host.append(veil);
  const place = (img, { name, box }, opacity) => {
    if (img.src !== urls.get(name)) img.src = urls.get(name);
    Object.assign(img.style, { transform: `translate(${box.x}px,${box.y}px)`, width: box.w + 'px', height: box.h + 'px', opacity });
  };
  return {
    async add(name, [blob]) {
      const url = URL.createObjectURL(blob), img = new Image(); img.src = url; await img.decode();
      urls.set(name, url); return img.naturalWidth / img.naturalHeight;
    },
    drop(name) { URL.revokeObjectURL(urls.get(name)); urls.delete(name); },
    draw({ a, b, t = 0, via, fade, height, dark = 1 }) {
      if (!urls.has(a.name) || b && !urls.has(b.name)) return;
      const black = b && MODES[via] === 1;
      place(layers[0], a, black ? 1 - step(t, 0, .42) : 1);
      if (b) place(layers[1], b, black ? step(t, .46, 1) : ease(clamp(t, 0, 1))); else layers[1].style.opacity = 0;
      veil.style.background = fade[0] < height ? `linear-gradient(transparent ${fade[0]}px,#14100e ${fade[1]}px)` : 'none';
      host.style.opacity = dark;
    },
  };
}
