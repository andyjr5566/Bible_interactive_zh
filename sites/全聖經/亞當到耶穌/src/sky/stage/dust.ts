import * as T from 'three'
import { EYE,mapToWorld } from '../world'
import { arch } from './sky'
import { buffer,layer,random,type Uniforms } from './render'

const bright=1500
export function dust(scene:T.Scene,u:Uniforms,phone:boolean,low:boolean){
  const usual=phone?14000:26000
  // 結尾鏡頭後退時才亮的星
  const count=usual+(phone||low?9000:22000)
  const geometry=new T.BufferGeometry()
  const pos=buffer(geometry,'position',count,3)
  const data=buffer(geometry,'details',count,4)
  const rand=random(9),p=new T.Vector3()
  for(let i=0;i<count;i++){
    if(i>=usual||rand()<.72){
      const y=rand()*1.12-.12,angle=rand()*Math.PI*2,r=Math.sqrt(1-y*y)
      p.set(r*Math.cos(angle),y,r*Math.sin(angle)).multiplyScalar(6500).add(EYE)
    }else{
      const a=arch[Math.floor(rand()*arch.length)]
      const scale=.45+rand()*1.25
      const x=rand()<.62?a.x+(rand()+rand()-1)*480:rand()*2700-390
      const y=rand()<.7?a.y+(rand()+rand()-1)*390:rand()*1700-310
      mapToWorld(x,y,0,p).sub(EYE).multiplyScalar(scale).add(EYE)
    }
    pos.setXYZ(i,p.x,p.y,p.z)
    const large=i<bright
    const radius=large ? .9+.8*rand()**2 : .35+.55*rand()**(i<usual?5:2.5)
    const order=large ? rand()*.085 : i<usual ? .085+.915*rand() : 1.02+.95*rand()
    data.setXYZW(i,radius,order,rand(),rand())
  }
  layer(scene,u,2,`
    attribute vec4 details;
    varying vec3 tint;
    varying float radius,extent,energy;
    void main(){
      vec4 p=projectionMatrix*viewMatrix*vec4(position,1.);
      gl_Position=p;
      float a=smoothstep(0.,.009,density+withdraw-details.y);
      radius=details.x*(1.+withdraw*${low?'-.28':'.15'});
      float twinkle=.91+.09*sin(tick*(1.1+details.w*2.3)+details.z*340.);
      energy=(.19+.62*sq(details.w)+.28*radius)*a*shine*twinkle;
      energy*=light*(1.+withdraw*${low?'-.2':phone?'.32':'.65'});
      tint=details.z<.62?vec3(.80,.86,1):details.z<.85?vec3(1,.96,.89):vec3(1,.84,.67);
      if(p.w<=0.||energy<=0.){gl_Position=vec4(2,2,2,1);gl_PointSize=1.;return;}
      energy*=dimWords(screenXY(p));
      extent=radius>.95?radius*5.:2.;
      gl_PointSize=2.*extent*ratio;
    }`,`
    varying vec3 tint;
    varying float radius,extent,energy;
    void main(){
      float r=length(gl_PointCoord-.5)*2.*extent;
      float aa=.54/ratio;
      float core=(1.-smoothstep(radius-aa,radius+aa,r))*min(1.,radius*ratio*1.65);
      float halo=radius>.95?.25*exp(-r/(radius*1.45)):0.;
      float seen=skyVisibility(gl_FragCoord.xy/ratio-size*.5);
      gl_FragColor=vec4(tint*energy*seen*(core+halo),0.);
    }`,geometry,'points')
}
