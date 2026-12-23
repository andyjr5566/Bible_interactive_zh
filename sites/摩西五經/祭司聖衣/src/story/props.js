import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { loadParts, paint } from '../three/kit.js';

export const V = (x,y,z) => new T.Vector3(x,y,z);
export const mat = (color, metalness=0, roughness=.75) => new T.MeshStandardMaterial({color,metalness,roughness});
export const gold = () => mat('#dfad48',.9,.36);
export const bronze = () => mat('#a46b40',.75,.4);
export const group = () => new T.Group();
export const clamp = T.MathUtils.clamp;
export function add(g,geo,m,x=0,y=0,z=0) {
  const o=new T.Mesh(geo,m); o.position.set(x,y,z); o.castShadow=o.receiveShadow=true; g.add(o); return o;
}
export function box(g,m,w,h,d,x=0,y=0,z=0,r=.005) {
  return add(g,new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/3,h/3,d/3)),m,x,y,z);
}
export function oval(g,m,x,y,z,a,b,c) {
  const o=add(g,new T.IcosahedronGeometry(1,2),m,x,y,z); o.scale.set(a,b,c); return o;
}
export function rod(g,m,a,b,r=.008,r2=r) {
  const u=V(...a),v=V(...b),d=v.clone().sub(u),mid=u.add(v).multiplyScalar(.5);
  const o=add(g,new T.CylinderGeometry(r2,r,d.length(),10),m,...mid.toArray());
  o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize()); return o;
}
export function tube(g,m,points,r=.002) {
  return add(g,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>V(...p))),Math.max(12,points.length*2),r,6,false),m);
}
export function ring(g,m,r,t,x=0,y=t,z=0) {
  const o=add(g,new T.TorusGeometry(r,t,8,32),m,x,y,z); o.rotation.x=Math.PI/2; return o;
}
export function vessel(g,m,r,h) {
  const points=[[0,0],[r*.48,0],[r*.66,h*.15],[r*.94,h*.73],[r,h],[r*.91,h],[r*.85,h*.73],[r*.57,h*.2],[0,h*.17]];
  add(g,new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),40),m); ring(g,m,r*.96,h*.06,0,h); return g;
}
export function liquid(g,color,r,y) {
  const o=add(g,new T.CircleGeometry(r,40),mat(color,0,.5),0,y); o.rotation.x=-Math.PI/2; return o;
}
export function rng(seed=41){return ()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;}
export function ready(g,m) {
  const textures=[m.map,m.bumpMap,m.metalnessMap].filter(Boolean);
  g.userData.ready=(async()=>{const until=Date.now()+5000;while(textures.some(t=>!t.image)&&Date.now()<until)await new Promise(r=>setTimeout(r,40));})();
}
export function cloth(look,name) {
  const g=group(),m=look(name),w=.42,h=.32;
  const geo=new T.PlaneGeometry(w,h,32,24);
  const p=geo.attributes.position,uv=geo.attributes.uv;
  const panel=add(g,geo,m); panel.rotation.x=-Math.PI/2;
  const threads=group();g.add(threads);
  for(let i=0;i<42;i++)rod(threads,m,[-w/2+i*w/41,.002,-h/2],[-w/2+i*w/41,.002,h/2],.00065);
  g.userData.set=t=>{
    t=clamp(t,0,1);panel.visible=t>0;
    for(let i=0;i<p.count;i++){const u=uv.getX(i),v=uv.getY(i);p.setXYZ(i,(u-.5)*w,(-.5+v*t)*h,.0015*Math.sin(u*31+v*17)*Math.sin(u*14));}
    p.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere();
    threads.visible=t<1;
  };
  g.userData.set(1);ready(g,m);return g;
}
export function pile(g,m,n,r,height) {
  const rand=rng();for(let i=0;i<n;i++){const a=rand()*Math.PI*2,d=Math.sqrt(rand())*r,s=.012+rand()*.025;oval(g,m,Math.cos(a)*d,s*.6+height*(1-d/r)*rand(),Math.sin(a)*d,s,s*.7,s*.85);}return g;
}
export function folded(look,w,d,h) {
  const g=group(),m=look('linen');
  for(let i=0;i<5;i++)box(g,m,w*(1-i*.025),h/5,d*(1-i*.035),0,(i+.5)*h/5,0,.012);return g;
}
export function loaded(name,look,base) {
  const g=group();
  g.userData.ready=loadParts(base+'models/hang.glb',look).then(parts=>{
    const o=parts[name];const b=new T.Box3().setFromObject(o);o.position.y-=b.min.y;g.add(o);
  });return g;
}
export const LAMPS=Array.from({length:7},(_,i)=>[(-29+(i-3)*.3)*.444,2.38*.444,3*.444]);

export const PROPS={
  goldthread(){const g=group(),m=mat('#ffd272',.6,.3);m.emissive.set('#d18a1c');m.emissiveIntensity=.8;const geo=new T.BoxGeometry(.5,.0015,.006,40);const p=geo.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+.025*Math.sin(p.getX(i)*12));geo.computeVertexNormals();add(g,geo,m);return g;},
  goldlump(){const g=group(),m=gold(),geo=new T.SphereGeometry(1,96,48),p=geo.attributes.position,original=p.array.slice();const o=add(g,geo,m);
    g.userData.set=t=>{t=clamp(t,0,1);for(let i=0;i<p.count;i++){const x=original[i*3],y=original[i*3+1],z=original[i*3+2];const a=Math.atan2(z,x),r=1+t*(.035*Math.sin(a*3+1)+.026*Math.sin(a*5)+.012*Math.cos(a*11))+(1-t)*.05*Math.sin(x*3+z*2+y*4); const ridge=.0005*Math.sin(x*47)*Math.cos(z*44);p.setXYZ(i,x*(.052+.078*t)*r,(y*(.045*(1-t)+.002*t)+.045*(1-t)+.002*t)+ridge,z*(.048+.042*t)*r);}p.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere();};g.userData.set(0);return g;},
  goldstrips(){const g=group(),m=gold();m.emissive.set('#8a5208');m.emissiveIntensity=.34;const strips=[];for(let i=0;i<14;i++){const z=(i-6.5)*.18/14;strips.push(box(g,m,.26*Math.sqrt(1-(z/.095)**2),.003,.012,0,.002,z,.001));}g.userData.set=t=>strips.forEach((o,i)=>{const q=clamp(t*14-i,0,1);o.position.x=.045*q;o.position.z=(i-6.5)*(.18/14+.008*q);});g.userData.set(0);return g;},
  hammerstone(){const g=group();oval(g,mat('#817366'),0,.036,0,.055,.036,.042);return g;},
  knife(look){const g=group();box(g,look('wood'),.09,.028,.028,-.08,.014);const s=new T.Shape();s.moveTo(-.035,-.014);s.lineTo(.13,-.008);s.quadraticCurveTo(.13,.017,.015,.026);s.lineTo(-.035,.014);s.closePath();const o=add(g,new T.ExtrudeGeometry(s,{depth:.004,bevelEnabled:true,bevelSize:.001,bevelThickness:.001,bevelSegments:1}),bronze(),0,.024);o.rotation.x=Math.PI/2;return g;},
  hank(){const g=group(),m=mat('#293c80');for(let i=0;i<18;i++){const o=add(g,new T.TorusGeometry(1,.026,5,48),m,0,.21,(i-8.5)*.0025);o.scale.set(.045+i*.0006,.21,.045);}g.userData.color=c=>m.color.set(c);return g;},
  // 一束紡好的線，對折以後扭起來
  skein(){const g=group(),m=mat('#293c80',0,1);m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vS;').replace('#include <begin_vertex>','#include <begin_vertex>\nvS=uv;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vS;').replace('#include <map_fragment>','#include <map_fragment>\n{float q=vS.y*16.+vS.x*9.;float w=abs(fract(q)-.5)*2.;diffuseColor.rgb*=.62+.55*w;diffuseColor.rgb+=.035*step(.9,w);}');};m.customProgramCacheKey=()=>'skein';
    for(let k=0;k<2;k++){const n=70,pts=[];for(let i=0;i<=n;i++){const t=i/n,a=t*Math.PI*4.4+k*Math.PI,e=Math.sin(Math.PI*Math.min(1,Math.min(t,1-t)*5.5)/2);pts.push(V((t-.5)*.25,.026+.0165*e*Math.cos(a),.0165*e*Math.sin(a)));}
      const geo=new T.TubeGeometry(new T.CatmullRomCurve3(pts),120,.0185,14,false),p=geo.attributes.position,c=new T.CatmullRomCurve3(pts);for(let i=0;i<=120;i++){const t=i/120,o=c.getPointAt(t),f=.45+.55*Math.sin(Math.PI*Math.min(1,Math.min(t,1-t)*7+.12)/2);for(let j=0;j<=14;j++){const q=i*15+j,v=V().fromBufferAttribute(p,q).sub(o).multiplyScalar(f).add(o);p.setXYZ(q,v.x,v.y,v.z);}}geo.computeVertexNormals();add(g,geo,m);}
    for(const x of [-.108,.108]){const r=add(g,new T.TorusGeometry(.0185,.004,8,24),m,x,.026,0);r.rotation.y=Math.PI/2;}
    g.userData.color=c=>m.color.set(c);return g;},
  spindle(look){const g=group(),wood=look('wood'),m=mat('#ad3541');rod(g,wood,[0,0,0],[0,-.27,0],.006,.003);const d=add(g,new T.CylinderGeometry(.047,.047,.014,24),wood,0,-.20);for(let i=0;i<20;i++)ring(g,m,.025+.005*Math.sin(i/20*Math.PI),.002,0,-.05-i*.006);
    const line=add(g,new T.CylinderGeometry(.0015,.0015,1,6),m);g.userData.set=t=>{line.scale.y=Math.max(.0001,t*.7);line.position.y=-.27-t*.35;};g.userData.color=c=>m.color.set(c);g.userData.set(0);return g;},
  brooch(){const g=group(),m=gold();ring(g,m,.027,.004);rod(g,m,[-.029,.007,0],[.032,.007,0],.002);oval(g,m,-.026,.008,0,.007,.007,.007);return g;},
  wool(){const g=group(),m=mat('#e8dec9',0,1),geo=new T.SphereGeometry(1,72,48),p=geo.attributes.position,rand=rng(7);for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=1+.16*Math.sin(x*5+y*3)+.10*Math.sin(y*11+z*7)+.05*Math.sin(x*23+z*19)*Math.cos(y*27),tip=y<0?1+.55*y:1;p.setXYZ(i,x*.034*r*tip,y*.066*(1+.06*Math.sin(x*9)),z*.030*r*tip);}geo.computeVertexNormals();add(g,geo,m);for(let i=0;i<46;i++){const a=rand()*6.28,h=(rand()-.5)*.11,r=.026+rand()*.012,b=a+(rand()-.5)*1.6;tube(g,m,[[r*Math.cos(a),h,r*Math.sin(a)],[r*1.28*Math.cos((a+b)/2),h+.012*(rand()-.2),r*1.28*Math.sin((a+b)/2)],[r*Math.cos(b),h+(rand()-.5)*.03,r*Math.sin(b)]],.0005);}return g;},
  // 帳棚裡的雜物：水缸、籃子、布捲、染好的線
  jar(){const g=group(),m=mat('#a5744f',0,.9);const q=[[0,0],[.10,0],[.155,.07],[.20,.22],[.195,.36],[.13,.47],[.085,.51],[.088,.55],[.108,.57],[.098,.575],[.07,.54],[.068,.5],[0,.44]];add(g,new T.LatheGeometry(new T.SplineCurve(q.map(p=>new T.Vector2(...p))).getPoints(60),40),m);return g;},
  basket(){const g=group(),m=mat('#a98455',0,1);for(let i=0;i<13;i++){const t=i/12,r=.15+.055*Math.sin(t*2.2);ring(g,m,r,.0125,0,.012+i*.019);}for(let i=0;i<26;i++){const a=i/26*6.283;rod(g,m,[.150*Math.cos(a),.0,.150*Math.sin(a)],[.196*Math.cos(a),.245,.196*Math.sin(a)],.006);}add(g,new T.CylinderGeometry(.17,.15,.17,28),mat('#5e4529',0,1),0,.09);return g;},
  bolt(){const g=group(),m=mat('#d8cdb0',0,1);const o=add(g,new T.CylinderGeometry(.065,.065,.62,28),m,0,.065);o.rotation.z=Math.PI/2;for(const x of [-.311,.311])for(let i=1;i<6;i++){const r=add(g,new T.TorusGeometry(.0105*i,.0016,4,32),mat('#b9ab88',0,1),x,.065);r.rotation.y=Math.PI/2;}return g;},
  yarn(){const g=group();const o=add(g,new T.CylinderGeometry(.0016,.0016,1,6),mat('#efe6d2'),0,.5);o.castShadow=false;return g;},
  needle(){const g=group();rod(g,bronze(),[0,-.022,0],[0,.03,0],.0004,.0011);return g;},
  ribbon(){const g=group(),m=mat('#ffcf66',.7,.3);m.emissive.set('#a8701a');m.emissiveIntensity=.5;const geo=new T.BoxGeometry(.074,.0006,.0034,60,1,1),p=geo.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i);p.setY(i,p.getY(i)+.0011+.0009*Math.sin(x*95));p.setZ(i,p.getZ(i)+.0011*Math.sin(x*60));}geo.computeVertexNormals();add(g,geo,m);return g;},
  sewing(){const g=group(),m=mat('#efe4cb',0,.95),pts=[];for(let k=0;k<2;k++){pts.length=0;for(let i=0;i<=90;i++){const a=i*.62+k*Math.PI;pts.push([-.037+i*.074/90,.0015+.0006*Math.cos(a),.0006*Math.sin(a)+.001*Math.sin(i*.05)]);}tube(g,m,pts,.00085);}return g;},
  earring(){const g=group();ring(g,gold(),.016,.003);return g;},
  signet(){const g=group(),m=gold();ring(g,m,.012,.003);box(g,m,.023,.008,.016,0,.008,.012);return g;},
  bracelet(){const g=group();ring(g,gold(),.033,.005);return g;},
  gemraw(){const g=group(),rand=rng(),colors=['#963521','#527244','#2e6455','#4caaa0','#293f97','#632c54','#79a78a','#b08a68','#923b27','#c58a2e','#34211f','#86a5b4'];for(let i=0;i<14;i++){const a=i*2.4,r=.02*Math.sqrt(i);oval(g,mat(colors[i%12],.1,.35),r*Math.cos(a),.012,r*Math.sin(a),.012+rand()*.006,.009,.011+rand()*.006);}return g;},
  bowl:look=>vessel(group(),look('wood'),.1,.065),
  cloth:look=>folded(look,.34,.24,.07),
  tunicloth:look=>cloth(look,'linen'),sashcloth:look=>cloth(look,'sash'),ephodcloth:look=>cloth(look,'ephod'),
  loom(look){const g=group(),wood=look('wood'),m=look('linen');for(const x of [-.62,.62]){box(g,wood,.075,1.8,.08,x,.9);box(g,wood,.11,.09,.55,x,.045);}for(const y of [.18,1.72])rod(g,wood,[-.62,y,0],[.62,y,0],.043);for(let i=0;i<76;i++)rod(g,m,[-.52+i*1.04/75,.2,0],[-.52+i*1.04/75,1.72,0],.0014);
    const woven=paint(mat('#d9ccad',0,1),'float r=floor(p.y*210.),q=fract(p.y*210.),k=vn(vec3(r*1.7,p.x*9.,0.));diffuseColor.rgb*=.74+.20*smoothstep(0.,.35,q)*smoothstep(1.,.6,q)+.16*k;diffuseColor.rgb*=.95+.10*vn(vec3(p.x*150.,p.y*3.,1.));'),panel=add(g,new T.PlaneGeometry(1.04,1.48),woven,0,.94,.008),bar=rod(g,wood,[-.58,0,.035],[.58,0,.035],.018),shuttle=box(g,wood,.22,.035,.045,.1,0,.07);g.userData.set=t=>{t=clamp(t,0,1);panel.visible=t>0;panel.scale.y=Math.max(.0001,t);panel.position.y=.2+.74*t;bar.position.y=.2+1.48*t;shuttle.position.y=bar.position.y+.035;};g.userData.set(0);return g;},
  turban(look){const g=group(),m=look('linen');const pts=[];for(let i=0;i<150;i++){const a=i*.22,r=.012+.00045*i;pts.push([r*Math.cos(a),.074+r*Math.sin(a),0]);}const geo=new T.BufferGeometry(),verts=[],idx=[];pts.forEach(([x,y],i)=>{verts.push(x,y,-.055,x,y,.055);if(i){const j=2*i;idx.push(j-2,j-1,j,j,j-1,j+1);}});geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex(idx);geo.computeVertexNormals();add(g,geo,m);return g;},
  breastflat(look){const g=group(),m=look('ephod'),a=group(),b=group();g.add(a,b);for(const [pivot,side] of [[a,1],[b,-1]]){const o=add(pivot,new T.PlaneGeometry(.222,.222,24,24),m,0,.111*side,.001);if(side<0)o.rotation.z=Math.PI;}
    g.userData.set=t=>{a.rotation.x=-Math.PI/2*(1-t);b.rotation.x=-Math.PI/2*(1+t);};g.userData.set(0);ready(g,m);return g;},
  // 胸牌的布對摺：靠裡面那一半翻過來，疊在外面這一半上
  breastfold(look){const g=group(),m=look('ephod');m.side=T.DoubleSide;const flat=z=>{const o=new T.PlaneGeometry(.222,.222,24,24);o.rotateX(-Math.PI/2);o.translate(0,0,z);return o;};add(g,flat(.111),m,0,.0012);const flap=group();g.add(flap);flap.position.y=.0016;add(flap,flat(-.111),m);
    g.userData.set=t=>{flap.rotation.x=Math.PI*clamp(t,0,1)*.996;};g.userData.set(0);ready(g,m);return g;},
  span(){const g=group(),m=mat('#e0b04e',.2,.5);m.emissive.set('#7a5310');const line=box(g,m,.222,.0016,.0022,0,.001,0,.0005),ends=[-1,1].map(()=>box(g,m,.0022,.0016,.016,0,.001,0,.0005));g.userData.set=t=>{t=Math.max(.001,t);line.scale.x=t;ends.forEach((o,i)=>{o.position.x=(i?1:-1)*.111*t;});};g.userData.set(1);return g;},
  rope(){const g=group(),m=gold(),lines=[];for(let i=0;i<3;i++){const o=tube(g,m,[[0,0,0],[.22,0,0]],.002);lines.push(o);}let last;g.userData.set=t=>{if(last===t)return;last=t;lines.forEach((o,i)=>{const pts=[];for(let j=0;j<=60;j++){const a=j/60*Math.PI*2*7*t+i*Math.PI*2/3,r=.012*(1-t)+.003*t;pts.push(V(j*.22/60,r*Math.cos(a)+.013,r*Math.sin(a)));}o.geometry.dispose();o.geometry=new T.TubeGeometry(new T.CatmullRomCurve3(pts),60,.0018,6,false);});};g.userData.set(0);return g;},
  bell:(look,base='./')=>loaded('bell',look,base),pomegranate:(look,base='./')=>loaded('pom',look,base),
  basin(){return vessel(group(),bronze(),.25,.12);},
  jug(){const g=group(),m=mat('#ac7051');const profile=[[0,0],[.065,0],[.09,.035],[.11,.12],[.08,.23],[.038,.25],[.04,.29],[.055,.3],[.046,.3],[.03,.28],[.028,.24],[.07,.22],[.085,.1],[0,.02]];add(g,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),32),m);tube(g,m,[[.065,.22,0],[.13,.23,0],[.14,.13,0],[.085,.09,0]],.013);box(g,m,.075,.027,.045,-.053,.28,0,.012);return g;},
  horn(){const g=group(),m=mat('#bdab85');const path=new T.CatmullRomCurve3([V(0,0,0),V(.08,-.01,0),V(.17,-.055,0),V(.24,-.09,0),V(.28,-.055,0)]);const geo=new T.TubeGeometry(path,32,1,12,false),p=geo.attributes.position;for(let i=0;i<=32;i++){const c=path.getPointAt(i/32),r=.043*(1-i/32)+.001;for(let j=0;j<=12;j++){const k=i*13+j,v=V().fromBufferAttribute(p,k).sub(c).multiplyScalar(r).add(c);p.setXYZ(k,...v.toArray());}}geo.computeVertexNormals();add(g,geo,m);const rim=ring(g,m,.043,.004,0,0,0);rim.rotation.set(0,Math.PI/2,0);return g;},
  cup(){const g=vessel(group(),mat('#a76a48'),.047,.1);liquid(g,'#4c1820',.039,.086);return g;},
  stool(look){const g=group(),m=look('wood');box(g,m,.37,.055,.32,0,.4225);for(const x of [-.13,.13])for(const z of [-.11,.11])rod(g,m,[x*1.22,0,z*1.22],[x,.41,z],.025);return g;},
  ashpan(){const g=vessel(group(),bronze(),.18,.07);pile(g,mat('#8e8478'),36,.13,.035);return g;},
  shovel(look){const g=group();rod(g,look('wood'),[-.25,.025,0],[.1,.025,0],.012);box(g,bronze(),.16,.017,.095,.17,.012,0,.008);return g;},
  ashpile(){const g=pile(group(),mat('#8e8478'),50,.14,.05);const o=group();o.add(g);o.userData.set=t=>g.scale.setScalar(Math.max(.001,t));o.userData.set(1);return o;},
  censer(){const g=vessel(group(),bronze(),.12,.055),m=mat('#30201b');pile(g,m,18,.09,.04);rod(g,bronze(),[-.34,.045,0],[-.1,.045,0],.012);g.userData.set=t=>{m.emissive.set('#d8480c');m.emissiveIntensity=t*.85;};g.userData.set(.7);return g;},
  spoon(){const g=vessel(group(),bronze(),.075,.033);rod(g,bronze(),[-.3,.025,0],[-.06,.025,0],.009);const incense=pile(group(),mat('#b59a71'),15,.05,.02);g.add(incense);g.userData.set=t=>incense.scale.setScalar(Math.max(.001,t));g.userData.set(1);return g;},
  coals(){const m=mat('#341d16');m.emissive.set('#bb3c12');m.emissiveIntensity=.65;return pile(group(),m,30,.13,.06);},
  bloodbowl(){const g=vessel(group(),bronze(),.13,.07);liquid(g,'#510f12',.11,.057);return g;},
  finger(){const g=group();add(g,new T.CapsuleGeometry(.008,.034,4,10),mat('#bb8567'),0,.025);return g;},
  stand(look){const g=group(),m=look('wood');box(g,m,.6,.07,.4,0,.035);rod(g,m,[0,.07,0],[0,1.55,0],.035);rod(g,m,[-.3,1.52,0],[.3,1.52,0],.025);return g;},
  // 約櫃的輪廓：長 2.5 肘、寬高各 1.5 肘，兩旁有槓。施恩座上面的基路伯樣子沒有定論，這裡用煙雲遮住，不畫。
  arkbox(look){const g=group(),m=gold(),L=1.11,W=.666,H=.666;box(g,m,W,H-.07,L,0,(H-.07)/2+.07,0,.012);for(const y of [.10,H])for(const [w,d,x,z] of [[W+.05,.03,0,L/2+.01],[W+.05,.03,0,-L/2-.01],[.03,L+.05,W/2+.01,0],[.03,L+.05,-W/2-.01,0]])box(g,m,w,.035,d,x,y,z,.012);box(g,m,W+.01,.05,L+.01,0,H+.03,0,.016);for(const x of [-1,1]){rod(g,look('wood'),[x*(W/2+.05),.47,-1.15],[x*(W/2+.05),.47,1.15],.022).material=m;for(const z of [-.4,.4]){const r=ring(g,m,.036,.009,x*(W/2+.05),.47,z);r.rotation.set(0,0,0);}for(const z of [-L/2+.05,L/2-.05])box(g,m,.09,.07,.09,x*(W/2-.05),.035,z,.01);}return g;},
  mark(){const g=group(),m=add(g,new T.SphereGeometry(.011,10,8),mat('#7a1410',0,.5));m.scale.set(1,1,.35);return g;},   // 抹在耳垂、手指、腳趾上的血
  hangset:group,folded:look=>folded(look,.4,.3,.12),
  bull(look,base='./'){const g=group();g.userData.ready=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(base+'models/bull.glb').then(glb=>{const root=glb.scene.getObjectByName('RootNode');g.add(root);const mixer=new T.AnimationMixer(root);const idle=glb.animations.find(a=>a.name==='Idle');if(idle){mixer.clipAction(idle).play();mixer.setTime(0);}g.updateMatrixWorld(true);const b=new T.Box3().setFromObject(root,true);const scale=1.35/((b.max.y-b.min.y)*.87);root.scale.multiplyScalar(scale);root.position.y-=b.min.y*scale;root.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;}});});return g;},
  goat(){const g=group(),m=mat('#a9977c'),dark=mat('#4d4439'),horn=mat('#a69a81');oval(g,m,0,.56,0,.18,.19,.37);oval(g,m,0,.72,.24,.105,.19,.13);oval(g,m,0,.84,.36,.105,.095,.18);for(const x of [-.12,.12])for(const z of [-.23,.23]){rod(g,m,[x,.56,z],[x,.23,z-.035],.05,.033);rod(g,m,[x,.23,z-.035],[x,.05,z],.026,.019);box(g,dark,.055,.05,.07,x,.025,z);}for(const x of [-.075,.075]){tube(g,horn,[[x,.89,.34],[x*1.35,1.03,.30],[x*1.5,1.09,.19]],.022);oval(g,m,x*1.65,.83,.34,.08,.027,.045);oval(g,dark,x*.99,.865,.43,.012,.011,.02);}rod(g,dark,[0,.78,.46],[0,.62,.4],.018,.005);rod(g,m,[0,.62,-.32],[0,.79,-.44],.036,.012);return g;},
  tent(){const g=group(),m=mat('#5e4a37');const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute([-1,0,-1,0,1.25,-1,1,0,-1,-1,0,1,0,1.25,1,1,0,1],3));geo.setIndex([0,3,4,0,4,1,1,4,5,1,5,2,0,1,2,3,5,4]);geo.computeVertexNormals();m.side=T.DoubleSide;add(g,geo,m);return g;}
};


