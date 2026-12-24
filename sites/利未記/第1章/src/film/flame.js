// 小火苗：油燈、燈臺、火堆都用這一種。make(場景) → flame(位置, 高度, 第幾個)，每一格重來要叫 hide()
import * as T from 'three';
import { U } from './craft.js';

export function makeFlames(scene) {
  const geo = new T.PlaneGeometry(1, 1, 1, 6); geo.translate(0, .5, 0);
  const mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { time: U.time },
    vertexShader: 'varying vec2 u;varying float s;void main(){u=uv;s=modelMatrix[3].x*31.+modelMatrix[3].z*57.;vec4 c=modelViewMatrix*vec4(0.,position.y,0.,1.);c.x+=position.x*length(modelMatrix[0].xyz);gl_Position=projectionMatrix*c;}',
    fragmentShader: 'uniform float time;varying vec2 u;varying float s;void main(){float h=u.y,w=.34*pow(1.-h,.8)*smoothstep(-.06,.22,h),b=(sin(s+time*6.+h*4.)*.10+sin(s*1.7+time*11.)*.05)*h;float a=(1.-smoothstep(w*.25,w+.03,abs(u.x-.5-b)))*(1.-smoothstep(.5,1.,h));gl_FragColor=vec4(mix(vec3(2.6,1.5,.42),vec3(1.7,.32,.04),h),a*.85);}' });
  const pool = [];
  const flame = (at, h = .035, i = 0) => {
    const o = pool[i] ??= (() => { const m = new T.Mesh(geo, mat); m.renderOrder = 6; scene.add(m); return m; })();
    o.visible = true; o.position.copy(at); o.scale.set(h * .8, h, 1); return o;
  };
  flame.hide = () => { for (const o of pool) if (o) o.visible = false; };
  return flame;
}
