import * as T from 'three';
import { V, sp, gaze, nods, rnd, held } from '../../film/kit.js';
import { lay } from '../peace/stage-ab.js';

export const HOME = V(30.2, 0, -5.9), YAW = -.42;
export const local = (x, y, z) => V(x, y, z).applyAxisAngle(V(0, 1, 0), YAW).add(HOME);
export function prop(W, name, at, i = 0, yaw = 0) {
  const key=['hide','dipper'].includes(name)?'manual_'+name:name;
  const o = W.prop(key, i); o.position.copy(at); o.rotation.y = yaw; return o;
}
export function camp(W) {
  prop(W, 'home', HOME, 0, YAW);
  for (const [i, x, z, yaw] of [[1,24,-7,-.3],[2,22,4,.2],[3,33,3,-.8],[4,37,-9,.5],[5,18,-11,.3]]) prop(W, 'home', V(x,0,z), i, yaw);
  W.manualFire(.78, .85);
}
export const WIDE = [[43, 7.8, 17], [16, 2.2, -1.1], 39];
export const WIDE_T = [[54, 12, 23], [16, 2.5, -1.1], 50];
export function person(p, at, yaw, t, phase = 0) {
  Object.assign(p.p, { x: at.x, y: at.y, z: at.z, yaw, breath: Math.sin(t*1.43+phase), shift: .008*Math.sin(t*.8+phase) });
}
export function look(p, at, t, line) { p.p.look = gaze(p, at, .95); p.p.look[1] += .07*nods(t,line); }
export function low(p, k, bend = .25) { Object.assign(p.p, { kneel:k, crouch:.13*k, lean:.18*k, bend:bend*k }); }
export function hand(p, n, at, k = 1, curl = .5, under = false) {
  const s=n==='L'?1:-1;
  lay(p,n,at,p.vec(V(-s*.12,-.15,1)).toArray(),under?[0,1,0]:p.vec(V(-s,-.12,0)).toArray(),curl,k);
}
export function both(p, at, width, k = 1, under = true) {
  for (const [n,s] of [['L',1],['R',-1]]) hand(p,n,at.clone().add(V(s*width,under?-.008:.08,0).applyAxisAngle(V(0,1,0),p.p.yaw)),k,.42,under);
}
export function shot(a,b,from,to,tallFrom,tallTo=tallFrom, subjects=[]) {
  return { t:[a,b], from,to,tall:{from:tallFrom,to:tallTo}, subjects, ap:.4 };
}
export function arc(a,b,k,h=.06) { const p=a.clone().lerp(b,k); p.y+=h*Math.sin(Math.PI*k); return p; }
export function steam(W, at, t, amt=1) {
  W.spray('steam',i=>{ const u=(t*.55+rnd(i,4))%1; return [at.x+.11*(rnd(i,2)-.5)+.10*u*u,at.y+.65*u,at.z+.11*(rnd(i,3)-.5),.045+.18*u,amt*(1-u)*Math.min(1,u*9),i]; },t);
}
const shards = new WeakMap();
export function broken(W, at, age) {
  const o=prop(W,'potbroken',at);
  if(!shards.has(o)) shards.set(o,o.children.map(m=>({ m, p:m.position.clone(), q:m.quaternion.clone() })));
  const k=sp(0,.6,age);
  for(const [i,{m,p,q}] of shards.get(o).entries()) {
    const a=Math.atan2(p.z,p.x)+(rnd(i,5)-.5)*.30;
    m.quaternion.copy(q).premultiply(new T.Quaternion().setFromAxisAngle(V(Math.sin(a),0,-Math.cos(a)),k*(1.25+.35*rnd(i,3))));
    m.position.copy(p).add(V(Math.cos(a),0,Math.sin(a)).multiplyScalar(k*(.12+.24*rnd(i,2))));
    // 每一片的最低點從旋轉後的實際頂點算，落地時不穿過地面。
    let min=Infinity; const v=V(); const pos=m.geometry.attributes.position;
    for(let j=0;j<pos.count;j++) { v.fromBufferAttribute(pos,j).applyQuaternion(m.quaternion); min=Math.min(min,v.y); }
    const bounce=age<.6?Math.abs(Math.sin(Math.PI*age/.30))*.035*(1-k):0;
    m.position.y=p.y*(1-k)+(-min+.008)*k+bounce;
  }
}
export function potGrip(p,at,t,start,end) { both(p,at,.14,held(start,end,t),false); }
