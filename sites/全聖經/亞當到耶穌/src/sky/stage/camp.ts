import * as T from 'three'
import { INSET,MAN,TENT } from '../world'
import { layer,type Uniforms } from './render'

export async function loadCamp(renderer:T.WebGLRenderer){
  const loader=new T.TextureLoader()
  const textures=await Promise.all(['tent','sit','birth','man'].map(name=>
    loader.loadAsync(import.meta.env.BASE_URL+'sky/'+name+'.webp')))
  for(const texture of textures){
    texture.premultiplyAlpha=true
    texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
    texture.minFilter=T.LinearMipmapLinearFilter
  }
  return textures
}

export function camp(scene:T.Scene,u:Uniforms,textures:T.Texture[]){
  const [tent,sit,birth,man]=textures
  const vertex=`
    varying vec2 coord;
    void main(){
      coord=uv;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`
  const height=TENT.width*TENT.imageHeight/TENT.imageWidth
  const house=layer(scene,{...u,paint:{value:tent},seated:{value:sit},baby:{value:birth}},8,vertex,`
    uniform sampler2D paint,seated,baby;
    varying vec2 coord;
    void main(){
      vec4 color=texture(paint,coord);
      vec2 p=(vec2(coord.x,1.-coord.y)*vec2(${TENT.imageWidth},${TENT.imageHeight})
        -vec2(${INSET.x},${INSET.y}))/vec2(${INSET.width},${INSET.height});
      if(min(p.x,p.y)>=0.&&max(p.x,p.y)<=1.){
        vec2 q=vec2(p.x,1.-p.y);
        vec4 inset=texture(seated,q)*sit*(1.-birth)+texture(baby,q)*birth;
        color=color*(1.-inset.a)+inset;
      }
      float flicker=1.+.031*sin(tick*4.4)+.018*sin(tick*2.3)+.011*sin(tick*7.2);
      float heat=fire*flicker; // 火小的時候偏紅，不是整片變灰
      gl_FragColor=vec4(color.rgb*light*vec3(pow(heat,.7),heat,pow(heat,1.7)),color.a)*ground;
    }`,new T.PlaneGeometry(TENT.width,height),'over')
  house.position.set(TENT.x,height*(TENT.groundLine-.5),TENT.z)
  const glow=layer(scene,u,9,`
    uniform vec3 lampAt;
    varying vec2 coord;
    void main(){
      vec4 p=projectionMatrix*viewMatrix*vec4(lampAt,1.);
      float extent=max(14.,size.y*.83/(field.y*max(.1,p.w)));
      coord=position.xy;
      gl_Position=vec4(p.xy/p.w+position.xy*extent*2./size,0,1);
      if(p.w<=0.)gl_Position=vec4(2,2,2,1);
    }`,`
    varying vec2 coord;
    void main(){
      float r=length(coord);
      float flicker=1.+.031*sin(tick*4.4)+.018*sin(tick*2.3)+.011*sin(tick*7.2);
      float strength=.3*exp(-r*4.)+.2*exp(-r*13.);
      gl_FragColor=vec4(vec3(1,.5,.15)*strength*fire*ground*light*flicker,0.);
    }`)
  const figure=layer(scene,{...u,paint:{value:man}},11,vertex,`
    uniform sampler2D paint;
    varying vec2 coord;
    void main(){
      vec4 color=texture(paint,coord);
      gl_FragColor=vec4(color.rgb*light,color.a)*ground*man;
    }`,new T.PlaneGeometry(MAN.height*MAN.imageWidth/MAN.imageHeight,MAN.height),'over')
  figure.position.set(MAN.x,MAN.height*(MAN.groundLine-.5),MAN.z)
  return {house,glow,figure}
}
