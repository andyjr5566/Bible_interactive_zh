import * as T from 'three'
import type { LevelKey } from '../types'

export const keys: LevelKey[] = [
  'density','shine','band','dawn','ground','fire','man','sit','birth','lamps','ark',
  'gather','common','gold','cyan','tribes','david','beam','light',
  'maryBeam','maryGlow','reunion','morning','egypt','reverse','hideChart','nations','blessing','rise','withdraw'
]

export function uniforms() {
  const u: Record<string,T.IUniform> = {
    size: {value:new T.Vector2()}, ratio:{value:1}, time:{value:0}, tick:{value:0},
    east:{value:new T.Vector2()}, field:{value:new T.Vector2()},
    wordsBox:{value:new T.Vector2()}, noiseMap:{value:noiseTexture()},
    explore:{value:0}, focusAt:{value:-10}
  }
  for (const key of keys) u[key]={value:0}
  u.commonLevel=u.common
  return u
}
export type Uniforms = ReturnType<typeof uniforms>

export function random(seed:number) {
  return () => {
    let n = seed = (seed+0x6D2B79F5)>>>0
    n=Math.imul(n^n>>>15,1|n)
    n=n+Math.imul(n^n>>>7,61|n)^n
    return ((n^n>>>14)>>>0)/4294967296
  }
}
function noiseTexture(){
  const rand=random(5)
  const data=new Uint8Array(65536)
  const values=new Uint8Array(65536)
  for(let i=0;i<values.length;i++)values[i]=rand()*256
  for(let y=0;y<256;y++){
    for(let x=0;x<256;x++)data[y*256+x]=values[(73*x+3571*y)&65535]
  }
  const texture=new T.DataTexture(data,256,256,T.RedFormat)
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  texture.magFilter=texture.minFilter=T.LinearFilter
  texture.needsUpdate=true
  return texture
}

// 色值沿用樣張的 sRGB，光暈直接疊在畫面上。
const header = `
uniform vec2 size,field,wordsBox;
uniform vec2 east;
uniform float ratio,time,tick,explore,focusAt;
uniform float ${keys.join(',').replace('common','commonLevel')};
uniform sampler2D noiseMap;
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float grainAt(vec2 p){
  vec2 f=fract(p);
  return texture(noiseMap,(floor(p)+f*f*(3.-2.*f)+.5)/256.).r;
}
float fbm(vec2 p){
  float result=0.,a=.5;
  for(int i=0;i<5;i++){result+=a*grainAt(p);p=p*2.03+vec2(17,9);a*=.5;}
  return result;
}
vec2 screenXY(vec4 p){return p.xy/p.w*size*.5;}
vec2 dawnXY(vec2 pixel){
  return (pixel-east)/size;
}
float aboveHorizon(vec2 pixel){
  vec2 d=dawnXY(pixel);
  float ridge=.047*(fbm(vec2(d.x*9.,2.))-.5);
  return smoothstep(-.003,.001,d.y+morning*.095-ridge);
}
float skyVisibility(vec2 pixel){
  return morning>0.?mix(1.,aboveHorizon(pixel),morning):1.;
}
float wordsHeight(){return mix(.19,-.2,withdraw)*size.y;}
float dimWords(vec2 p){
  vec2 d=abs(p-vec2(0,wordsHeight()))-wordsBox*mix(1.,.2,withdraw);
  return 1.-.7*gather*(1.-smoothstep(0.,size.y*.08,max(d.x,d.y)));
}
`
export const fullscreen = `
varying vec3 ray;
void main(){
  gl_Position=vec4(position.xy,0,1);
  ray=vec3(position.xy*field,-1.)*mat3(viewMatrix);
}`

export function layer(scene:T.Scene, u:Uniforms, order:number, vertex:string, fragment:string,
  geometry:T.BufferGeometry=new T.PlaneGeometry(2,2), mode:'add'|'over'|'base'|'points'='add'){
  const material=new T.ShaderMaterial({
    uniforms:u,vertexShader:header+vertex,fragmentShader:header+fragment,
    transparent:mode!=='base',premultipliedAlpha:true,
    blending:mode==='over'?T.NormalBlending:T.AdditiveBlending,
    depthTest:false,depthWrite:false,side:T.DoubleSide,forceSinglePass:true
  })
  const mesh=mode==='points'?new T.Points(geometry,material):new T.Mesh(geometry,material)
  mesh.frustumCulled=false
  mesh.renderOrder=order
  scene.add(mesh)
  return mesh
}
export function release(scene:T.Scene){
  scene.traverse(item=>{
    if(item instanceof T.Mesh || item instanceof T.Points){
      item.geometry.dispose()
      item.material.dispose()
    }
  })
  scene.clear()
}
export function buffer(g:T.BufferGeometry,name:string,count:number,stride:number){
  const attr=new T.BufferAttribute(new Float32Array(count*stride),stride)
  g.setAttribute(name,attr)
  return attr
}
