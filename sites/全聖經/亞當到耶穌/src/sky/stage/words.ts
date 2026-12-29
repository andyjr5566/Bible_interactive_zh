import * as T from 'three'
import { buffer,layer,random,type Uniforms } from './render'
import { roadPoint } from '../world'

const font='180px "Sky Kai", "LXGW WenKai TC", serif'
export function words(scene:T.Scene,u:Uniforms,phone:boolean,low:boolean){
  const count=phone?1700:3400
  const geometry=new T.BufferGeometry()
  const targets=buffer(geometry,'position',count,3)
  const seeds=buffer(geometry,'seeds',count,4)
  const second=buffer(geometry,'second',count,2)
  const village=buffer(geometry,'village',count,3)
  const rand=random(78)
  for(let i=0;i<count;){
    const z=(phone?112:130)-510*rand()**1.65
    const depth=Math.max(0,25-z)
    const offset=rand()-.5
    const central=rand()<.55
    const width=central?24+depth*.58:100+depth*2.2
    const x=offset*(phone||z<25?width:Math.max(width,(143-z)*(low?1.85:1.4)))
    const spread=2+depth*.045
    const size=rand()<.38?1:2+Math.floor(rand()**2*14)
    for(let j=0;j<size&&i<count;j++,i++){
      const px=x+(rand()+rand()-1)*spread
      const pz=z+(rand()+rand()-1)*spread*2.6
      const p=i<20?roadPoint(i):{x:px,z:pz}
      village.setXYZ(i,p.x,.255,p.z)
    }
  }
  const mesh=layer(scene,u,3,`
    attribute vec4 seeds;
    attribute vec2 second;
    attribute vec3 village;
    varying float flame;
    varying vec2 trail;
    varying float radius,extent,energy,glow;
    varying vec3 tint;
    void main(){
      flame=0.;
      vec2 start=seeds.xy-.5;
      vec3 up=vec3(0,1,0)*mat3(transpose(viewMatrix));
      float slope=up.y*field.y;
      if(abs(slope)>.01 && ground>0.){
        float h=clamp((up.z-2.*start.x*up.x*field.x)/(2.*slope),-.5,.5);
        start.y=mix(h,slope>0.?.5:-.5,seeds.y);
      }
      start*=size;
      vec2 finish=position.xy*wordsBox+vec2(0,.19*size.y);
      float delay=.32*grainAt(position.xy*vec2(9,2)+13.)+.14*seeds.z;
      float t=smoothstep(delay,delay+.54,gather);
      vec2 bend=(seeds.z-.5)*vec2(.16,-.24)*size;
      vec2 p=mix(start,finish,t)+bend*t*(1.-t);
      gl_Position=vec4(p*2./size,0,1);
      vec2 direction=normalize(start-finish+bend*(1.-2.*t)+.001);
      trail=direction*4.*t*(1.-t)*(10.+seeds.w*26.);
      radius=mix(.42+.75*seeds.w,.56+1.22*pow(seeds.w,4.),t);
      float twinkle=.84+.16*sin(tick*(1.4+seeds.z*2.)+seeds.w*320.);
      energy=light*twinkle*mix(density*shine*(.35+.55*seeds.z),.56+.57*seeds.w,t);
      glow=mix(.12,.2+.42*sq(seeds.w),t);
      tint=seeds.z>.84?vec3(1,.93,.82):vec3(.79,.86,1);
      if(nations>0.){
        float distanceFromAdam=length(village.xz-vec2(2.,121.));
        float lit=smoothstep(-16.,8.,nations*680.-distanceFromAdam);
        float warm=smoothstep(-12.,12.,blessing*620.-length(village.xz-vec2(0.,-15.)));
        float lift=smoothstep(0.,.36,rise-.64*sqrt(seeds.z));
        vec4 lamp=projectionMatrix*viewMatrix*vec4(village,1.);
        vec2 origin=lamp.xy/max(1.,lamp.w)*size*.5;
        vec2 target=mix(finish,second*wordsBox+vec2(0,.19*size.y),morph);
        vec2 star=(seeds.xy-.5)*size;
        float horizon=clamp(.5*viewMatrix[1].z/slope,-.5,.45);
        star.y=mix(horizon,.5,seeds.y)*size.y;
        float gatherTime=smoothstep(.26*seeds.w,.74+.26*seeds.w,gather);
        vec2 end=mix(star,target,gatherTime);
        p=mix(origin,end,lift);
        gl_Position=vec4(p*2./size,0,1);
        trail=vec2(0.);
        flame=1.-lift;
        float zoom=clamp(size.y/(2.*field.y*max(1.,lamp.w)),1.,120.);
        float distant=smoothstep(30.,260.,lamp.w);
        radius=mix((.56+seeds.w*.54+zoom*.015)*(1.-.45*distant),.56+1.22*pow(seeds.w,4.),lift);
        glow=mix(.56+warm*.38,.2+.42*sq(seeds.w),lift);
        vec3 starColor=seeds.z>.84?vec3(1,.93,.82):vec3(.79,.86,1);
        tint=mix(mix(vec3(1.,.38,.085),vec3(1.,.63,.21),warm),starColor,lift);
        energy=light*twinkle*mix(lit*(.46+.34*seeds.w+.52*warm)*(1.-.52*distant),.56+.57*seeds.w,lift);
        energy*=mix(1.,.58,lift*(1.-gather));
        if(gl_VertexID<20)energy*=smoothstep(.02,.3,rise);
        energy*=max(smoothstep(1.,6.,lamp.w),smoothstep(.1,.65,lift));
        energy*=mix(smoothstep(0.,.08,nations),nations,lift);
      }
      extent=max((6.+5.*flame)*radius,length(trail)+2.);
      gl_PointSize=2.*extent*ratio;
    }`,`
    varying float flame;
    varying vec2 trail;
    varying float radius,extent,energy,glow;
    varying vec3 tint;
    void main(){
      vec2 p=(gl_PointCoord-.5)*vec2(2,-2)*extent;
      float edge=1.-smoothstep(.62,1.,max(abs(p.x),abs(p.y))/extent);
      p.y/=1.+flame*.8;
      float r=length(p),aa=.54/ratio;
      float core=1.-smoothstep(radius-aa,radius+aa,r);
      float tail=sat(dot(p,trail)/max(.01,dot(trail,trail)));
      float streak=.12*(1.-tail)*exp(-length(p-trail*tail)*1.7)*sat(length(trail));
      float halo=glow*exp(-r/(radius*1.65))*mix(1.,edge,flame);
      gl_FragColor=vec4(tint*energy*(core+halo+streak),0.);
    }`,geometry,'points')
  mesh.visible=false
  let generation=0,aspect=1,tall=false,ready=false,ending=false
  function resize(){
    const {x}=u.size.value
    const width=Math.min(1500,x*(tall ? .84 : .72))
    u.wordsBox.value.set(width/2,width*aspect/2)
  }
  async function setWords(lines:string[]|null,next?:string[]){
    const token=++generation
    mesh.visible=ready=false
    ending=!!next
    if(!lines?.length)return
    await document.fonts.load(font,lines.join('')+(next?.join('')??''))
    if(token!==generation)return
    function sample(lines:string[],points:T.BufferAttribute){
      const canvas=document.createElement('canvas')
      const ctx=canvas.getContext('2d')!
      ctx.font=font
      const width=Math.ceil(Math.max(...lines.map(s=>ctx.measureText(s).width)))
      if(!width)return 0
      canvas.width=width
      canvas.height=lines.length*216
      ctx.font=font
      ctx.textAlign='center'
      ctx.textBaseline='middle'
      ctx.fillStyle='white'
      lines.forEach((s,i)=>ctx.fillText(s,width/2,108+i*216))
      const height=canvas.height
      const pixels=ctx.getImageData(0,0,width,height).data
      const rand=random(97)
      // 先留間距，再逐步填滿細筆畫。
      const occupied=new Uint8Array(width*height)
      let n=0
      for(let gap=6;gap>=0&&n<count;gap--){
        if(gap<6){
          occupied.fill(0)
          for(let i=0;i<n;i++){
            const x=Math.round((points.getX(i)+1)*width/2)
            const y=Math.round((1-points.getY(i))*height/2)
            reserve(x,y,gap)
          }
        }
        for(let k=0;k<count*20&&n<count;k++){
          const x=Math.floor(rand()*width),y=Math.floor(rand()*height),i=y*width+x
          if(occupied[i]||pixels[i*4+3]<110)continue
          points.setXY(n,2*x/width-1,1-2*y/height)
          seeds.setXYZW(n,rand(),rand(),rand(),rand())
          n++
          reserve(x,y,gap)
        }
      }
      function reserve(x:number,y:number,gap:number){
        for(let row=Math.max(0,y-gap);row<=Math.min(height-1,y+gap);row++){
          const spread=Math.floor(Math.sqrt(gap*gap-(row-y)**2))
          occupied.fill(1,row*width+Math.max(0,x-spread),row*width+Math.min(width,x+spread+1))
        }
      }
      points.needsUpdate=seeds.needsUpdate=true
      aspect=height/width
      return n
    }
    const n=sample(lines,targets)
    const total=next?Math.min(n,sample(next,second),low?1700:count):n
    if(next){
      // 把兩句的筆畫分成相同數量的小區塊，讓星星就近移動。
      const copy=second.array.slice()
      function pair(from:number[],to:number[],axis:number){
        if(from.length<=1){
          second.setXY(from[0],copy[2*to[0]],copy[2*to[0]+1])
          return
        }
        from.sort((a,b)=>targets.array[3*a+axis]-targets.array[3*b+axis])
        to.sort((a,b)=>copy[2*a+axis]-copy[2*b+axis])
        const half=Math.floor(from.length/2)
        pair(from.slice(0,half),to.slice(0,half),1-axis)
        pair(from.slice(half),to.slice(half),1-axis)
      }
      const ids=Array.from({length:total},(_,i)=>i)
      if(total)pair(ids,ids.slice(),lines.length>1?1:0)
    }
    geometry.setDrawRange(0,total)
    tall=lines.length>1
    resize()
    ready=true
  }
  return {resize,setWords,show(on:boolean){
    mesh.renderOrder=u.nations.value>0&&u.rise.value<1?7.5:3
    mesh.visible=ready&&(on||!ending)
  },dispose(){generation++}}
}
