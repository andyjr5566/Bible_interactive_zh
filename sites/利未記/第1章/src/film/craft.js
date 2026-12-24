// 材質：木頭、布、細麻、銅、地面。全部用算的，不用貼圖；花紋跟著原本的形狀走，人動的時候不會滑掉。
import * as T from 'three';

export const U = { sunDir: { value: new T.Vector3(1, 1, 1) }, time: { value: 0 } };

const NOISE = /* glsl */`
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return vn(p)*.5+vn(p*2.03+7.1)*.27+vn(p*4.1+3.3)*.15+vn(p*8.3+1.7)*.08;}
/* 刀痕：每一刀是一個小小的斜面 */
float chisel(vec3 p){vec3 i=floor(p),f=fract(p);float d1=9.;vec3 c1=vec3(0.);
 for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z),o=h33(i+g),r=g+o-f;float d=dot(r,r);if(d<d1){d1=d;c1=r;}}
 return d1*.5;}
float fade(float w){return 1.-smoothstep(.25,.7,w);}
vec3 bumpN(vec3 vp,vec3 n,float h,float fd){vec3 sx=dFdx(vp),sy=dFdy(vp);vec3 r1=cross(sy,n),r2=cross(n,sx);float det=dot(sx,r1)*fd;
 vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(det)*n-g);}
`;

const BODY = {
  // 木頭：年輪順著長的方向，加細細的纖維和刀痕
  wood: /* glsl */`
    vec3 p=vB*uS; vec3 q=p*vec3(1.,.16,1.)+vec3(0.,uSeed,0.); float wv=fbm(q*9.)*1.6+vn(q*3.)*1.2;
    float rg=length((p.xz+vec2(.09,.05)+.05*vec2(vn(p*4.+uSeed),vn(p*4.+9.)))*vec2(1.,.8))*uRing+wv*1.5; float ring=.5+.5*sin(rg*6.2831); ring=pow(ring,1.6)*.8;
    float rw=fwidth(rg); ring=mix(ring,.4,smoothstep(.2,.6,rw));
    float fib=vn(p*vec3(420.,14.,420.)); fib=mix(fib,.5,smoothstep(.2,.8,length(fwidth(p))*420.));
    float big=fbm(p*5.+uSeed);
    vec3 c=mix(uA,uB,ring*.62+.25*fib-.05); c=mix(c,uC,smoothstep(.45,.85,big)*.40); c*=.90+.2*fib;
    float ch=chisel(p*uCut); H=ch*.0050/uCut*18.*uChip+ring*.00030+fib*.00022; c*=.93+.16*smoothstep(.0,.35,ch); rough=.60-.14*ring+.1*fib; col=c;`,
  // 布：經緯線、粗細不勻的紗、條紋
  cloth: /* glsl */`
    vec2 u=vUv*uW; vec2 w=fwidth(u); float f=fade(max(w.x,w.y));
    vec2 cell=floor(u); float over=mod(cell.x+cell.y,2.); vec2 fr=abs(fract(u)-.5)*2.;
    float th=mix(1.-fr.x*fr.x,1.-fr.y*fr.y,over);
    float slub=vn(vec3(u.x*.09,u.y*1.1,1.))*.5+vn(vec3(u.x*1.1,u.y*.09,5.))*.5; float dirt=fbm(vB*7.+uSeed);
    vec3 c=mix(uA,uB,slub*.75+.2*dirt); STRIPE
    c*=mix(.93,.72+.38*th,f*.8); c*=.86+.22*dirt; H=th*.0007*f+slub*.0009+fbm(vB*38.)*.0016; rough=.92; col=c;`,
  metal: /* glsl */`
    vec3 p=vB; float ch=chisel(p*13.); float st=fbm(p*5.); float sm=fbm(p*vec3(2.,5.,2.)+4.);
    col=mix(uA,uB,smoothstep(.35,.7,st)); col=mix(col,uC,smoothstep(.50,.80,sm)*.75); H=ch*.010*uChip+vn(p*160.)*.0004; rough=mix(.34,.72,smoothstep(.35,.75,sm+.15*st));`,
};
const STRIPES = {
  none: '',
  coat: 'float sx=vUv.x+.004*vn(vec3(vUv.y*9.,2.,1.)); float s1=smoothstep(.012,.015,abs(mod(sx,.105)-.0525)); float s2=smoothstep(.0035,.005,abs(abs(mod(sx,.105)-.0525)-.024)); c=mix(uC*(.8+.4*slub),c,s1); c=mix(vec3(.66,.52,.33)*(.8+.4*slub),c,s2);',
  sash: 'float sy=vUv.y*62.+.5*sin(vUv.x*70.); float k=mod(floor(sy),4.); vec3 sc=k<.5?vec3(.055,.10,.34):k<1.5?vec3(.30,.05,.25):k<2.5?vec3(.62,.07,.05):vec3(.80,.74,.62); c=mix(c,sc*(.8+.4*slub),.92);',
  scarf: 'float e=smoothstep(.006,.008,abs(mod(vUv.y,.085)-.03)); c=mix(vec3(.42,.27,.15),c,mix(1.,e,.55));',
  // 門簾：藍、紫、朱紅、細麻
  screen: 'float sx=vUv.x*2.1+.03*sin(vUv.y*7.); float k=mod(floor(sx*4.),4.); vec3 sc=k<.5?vec3(.05,.10,.36):k<1.5?vec3(.27,.06,.27):k<2.5?vec3(.58,.06,.05):vec3(.78,.72,.60); float z=abs(fract(vUv.y*3.4+.5*abs(fract(sx*4.)-.5)*2.)-.5); c=sc*(.72+.5*slub); c=mix(c,vec3(.78,.60,.30),(1.-smoothstep(.03,.05,z))*.55);',
};

const list = [];
/** kind：wood／cloth／metal；o：顏色 a b c 與其他參數 */
export function craft(kind, o = {}) {
  const m = new T.MeshStandardMaterial({ roughness: .7, metalness: kind === 'metal' ? 1 : 0, side: o.side ?? T.FrontSide, envMapIntensity: o.env ?? 1 });
  const c = (x) => ({ value: new T.Color(x ?? '#888') });
  const u = { uA: c(o.a), uB: c(o.b), uC: c(o.c), uS: { value: o.s ?? 1 }, uSeed: { value: o.seed ?? 0 }, uRing: { value: o.ring ?? 38 }, uCut: { value: o.cut ?? 42 }, uChip: { value: o.chip ?? 1 }, uW: { value: o.w ?? 420 }, uTrans: { value: o.trans ?? 0 }, uFuzz: { value: o.fuzz ?? (kind === 'cloth' ? .22 : 0) }, uSun: U.sunDir };
  m.userData.u = u; const uv = kind === 'cloth';
  if (uv) m.defines = { ...m.defines, USE_UV: '' };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vB;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vB;uniform vec3 uA,uB,uC,uSun;uniform float uS,uSeed,uRing,uCut,uChip,uW,uTrans,uFuzz;\n${NOISE}`)
      .replace('#include <map_fragment>', `float H=0.,rough=.7;vec3 col=vec3(.5);{${BODY[kind].replace('STRIPE', STRIPES[o.stripe ?? 'none'])}} diffuseColor.rgb=col;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(rough,.06,1.);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=bumpN(-vViewPosition,normal,H,1.);')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { float nv=saturate(.08+dot(nonPerturbedNormal,normalize(vViewPosition))); reflectedLight.indirectDiffuse+=diffuseColor.rgb*uFuzz*pow(1.-nv,2.5)*1.6;
          if(uTrans>0.){ vec3 sl=normalize((viewMatrix*vec4(uSun,0.)).xyz); reflectedLight.directDiffuse+=diffuseColor.rgb*uTrans*max(0.,dot(-normal,sl)*.8+.2)*directionalLights[0].color*.32; } }`);
  };
  m.customProgramCacheKey = () => kind + (o.stripe ?? '') + '1'; list.push(m); return m;
}

/** 沙地：大片的深淺、被踩過的腳印、細砂粒 */
export function ground() {
  const m = new T.MeshStandardMaterial({ roughness: 1 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vB;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vB;\n${NOISE}
      float steps(vec2 p){vec2 i=floor(p),f=fract(p);float d=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){vec2 g=vec2(x,y);vec3 o=h33(vec3(i+g,3.));float a=(o.z-.5)*1.1+1.57;vec2 r=g+o.xy-f;r=mat2(cos(a),-sin(a),sin(a),cos(a))*r;float e=length(r*vec2(3.6,1.7));d=max(d,(1.-smoothstep(.55,.95,e))*step(.35,o.x));}return d;}`)
      .replace('#include <map_fragment>', `
      vec2 g=vB.xz; float dist=length(vViewPosition); float near=1.-smoothstep(9.,24.,dist);
      float a=fbm(vec3(g*.22,1.)),b=fbm(vec3(g*1.3,4.)),c0=vn(vec3(g*46.,2.)),c1=vn(vec3(g*190.,8.)); float path=exp(-pow(g.y/2.1,2.))*step(-9.,g.x);
      float ft=steps(g*2.2)*near*(.35+.65*path);
      vec3 col=mix(vec3(.50,.35,.20),vec3(.70,.54,.35),smoothstep(.25,.75,a)); col=mix(col,vec3(.42,.29,.17),smoothstep(.55,.8,b)*.45); col*=.90+.16*c0*near+.12*c1*near; col=mix(col,col*1.10+.02,path*.5); col*=1.-.16*ft;
      float r=length(g); col*=1.-.42*smoothstep(1.7,.95,max(abs(g.x),abs(g.y))*.98)*step(.0,1.); 
      diffuseColor.rgb=col; float H=(b*.05+vn(vec3(g*7.,6.))*.018+c0*.0035*near+c1*.0010*near)-ft*.012;`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=bumpN(-vViewPosition,normal,H,1.);');
  }; return m;
}

/** 水：有一點透明、有細細的波紋 */
export function water() {
  const m = new T.MeshStandardMaterial({ color: '#4d6361', roughness: .07, metalness: 0, transparent: true, opacity: .78, depthWrite: false });
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = U.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;uniform float uTime;').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec2 p=vWp.xz*30.,g=vec2(0.);float a=.3,f=1.;for(int i=0;i<5;i++){vec2 d=vec2(cos(a),sin(a));g+=d*cos(dot(p,d)*f+uTime*(1.6+f))*.05;a+=2.1;f*=1.45;} normal=normalize(normal+(viewMatrix*vec4(g.x,0.,g.y,0.)).xyz); }`).replace('#include <opaque_fragment>', 'diffuseColor.a=mix(.62,.96,pow(1.-saturate(dot(normal,normalize(vViewPosition))),2.));\n#include <opaque_fragment>');
  }; return m;
}
export const NOISE_GLSL = NOISE;
