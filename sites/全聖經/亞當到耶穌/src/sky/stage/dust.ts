import * as T from 'three'
import { EYE,mapToWorld } from '../world'
import { arch } from './sky'
import { buffer,layer,random,type Uniforms } from './render'
import type { Anchor } from '../types'

const bright=1500
const spare=256
export function dust(scene:T.Scene,u:Uniforms,phone:boolean,project:(p:T.Vector3)=>Anchor,camera:T.PerspectiveCamera){
  const count=phone?14000:26000
  const geometry=new T.BufferGeometry()
  const pos=buffer(geometry,'position',count+spare,3)
  const data=buffer(geometry,'details',count+spare,4)
  const touches=buffer(geometry,'touched',count+spare,1)
  const rand=random(9),p=new T.Vector3()
  const candidates:T.Vector3[]=[]
  for(let i=0;i<count;i++){
    if(rand()<.72){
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
    if(i<bright)candidates.push(p.clone())
    const large=i<bright
    const radius=large ? .9+.8*rand()**2 : .35+.55*rand()**5
    const order=large ? rand()*.085 : .085+.915*rand()
    data.setXYZW(i,radius,order,rand(),rand())
  }
  touches.array.fill(-1e6)
  geometry.setDrawRange(0,count)
  layer(scene,u,2,`
    attribute vec4 details;
    attribute float touched;
    varying vec3 tint;
    varying float radius,extent,energy,flare;
    void main(){
      vec4 p=projectionMatrix*viewMatrix*vec4(position,1.);
      gl_Position=p;
      float age=tick-touched;
      float marked=step(-99999.,touched);
      flare=marked*sat(1.-age/.8);
      float a=smoothstep(0.,.009,density-details.y);
      radius=details.x;
      float twinkle=.91+.09*sin(tick*(1.1+details.w*2.3)+details.z*340.);
      energy=(.19+.62*sq(details.w)+.28*radius)*a*shine*twinkle;
      energy=mix(energy,1.25,marked)*light;
      tint=details.z<.62?vec3(.80,.86,1):details.z<.85?vec3(1,.96,.89):vec3(1,.84,.67);
      tint=mix(tint,vec3(1,.79,.38),marked);
      if(p.w<=0.||energy<=0.){gl_Position=vec4(2,2,2,1);gl_PointSize=1.;return;}
      energy*=dimWords(screenXY(p));
      extent=marked>0.?10.+flare*20.:radius>.95?radius*5.:2.;
      gl_PointSize=2.*extent*ratio;
    }`,`
    varying vec3 tint;
    varying float radius,extent,energy,flare;
    void main(){
      float r=length(gl_PointCoord-.5)*2.*extent;
      float aa=.54/ratio;
      float core=(1.-smoothstep(radius-aa,radius+aa,r))*min(1.,radius*ratio*1.65);
      float halo=radius>.95?.25*exp(-r/(radius*1.45)):0.;
      float burst=flare*(.48*exp(-r/5.)+.2*exp(-r/10.));
      gl_FragColor=vec4(tint*energy*(core+halo+burst),0.);
    }`,geometry,'points')

  const marked:number[]=[]
  const fallback=new T.Vector3()
  function touch(x:number,y:number,within:number){
    let best=within*within,index=-1,px=x,py=y
    for(let i=0;i<bright;i++){
      const star=candidates[i]
      if(data.getY(i)>=u.density.value || (u.ground.value===1&&star.y<camera.position.y))continue
      const a=project(star)
      const d=(x-a.x)**2+(y-a.y)**2
      if(a.visible&&d<=best){best=d;index=i;px=a.x;py=a.y}
    }
    if(index<0){
      index=count+candidates.length-bright
      if(index>=count+spare)return {x,y}
      fallback.set(2*x/u.size.value.x-1,1-2*y/u.size.value.y,0).unproject(camera)
      fallback.sub(camera.position).normalize().multiplyScalar(6500).add(camera.position)
      candidates.push(fallback.clone())
      pos.setXYZ(index,fallback.x,fallback.y,fallback.z)
      data.setXYZW(index,1.6,0,0,1)
      pos.needsUpdate=data.needsUpdate=true
      geometry.setDrawRange(0,index+1)
    }
    if(!marked.includes(index))marked.push(index)
    touches.setX(index,u.tick.value)
    touches.needsUpdate=true
    return {x:px,y:py}
  }
  return {touch,marks:()=>marked.map(i=>project(candidates[i<bright?i:i-count+bright])),
    clearMarks(){
      marked.length=0
      candidates.length=bright
      geometry.setDrawRange(0,count)
      touches.array.fill(-1e6)
      touches.needsUpdate=true
    }}
}
