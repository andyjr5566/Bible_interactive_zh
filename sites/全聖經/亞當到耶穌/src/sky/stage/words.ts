import * as T from 'three'
import { buffer,layer,random,type Uniforms } from './render'

const font='180px "Sky Kai", "LXGW WenKai TC", serif'
export function words(scene:T.Scene,u:Uniforms,phone:boolean){
  const count=phone?1700:3400
  const geometry=new T.BufferGeometry()
  const targets=buffer(geometry,'position',count,3)
  const seeds=buffer(geometry,'seeds',count,4)
  const mesh=layer(scene,u,3,`
    attribute vec4 seeds;
    varying vec2 trail;
    varying float radius,extent,energy,glow;
    varying vec3 tint;
    void main(){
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
      extent=max(6.*radius,length(trail)+2.);
      gl_PointSize=2.*extent*ratio;
    }`,`
    varying vec2 trail;
    varying float radius,extent,energy,glow;
    varying vec3 tint;
    void main(){
      vec2 p=(gl_PointCoord-.5)*vec2(2,-2)*extent;
      float r=length(p),aa=.54/ratio;
      float core=1.-smoothstep(radius-aa,radius+aa,r);
      float tail=sat(dot(p,trail)/max(.01,dot(trail,trail)));
      float streak=.12*(1.-tail)*exp(-length(p-trail*tail)*1.7)*sat(length(trail));
      float halo=glow*exp(-r/(radius*1.65));
      gl_FragColor=vec4(tint*energy*(core+halo+streak),0.);
    }`,geometry,'points')
  mesh.visible=false
  let generation=0,aspect=1,tall=false
  function resize(){
    const {x}=u.size.value
    const width=Math.min(1500,x*(tall ? .84 : .72))
    u.wordsBox.value.set(width/2,width*aspect/2)
  }
  async function setWords(lines:string[]|null){
    const token=++generation
    mesh.visible=false
    if(!lines?.length)return
    await document.fonts.load(font,lines.join(''))
    if(token!==generation)return
    const canvas=document.createElement('canvas')
    const ctx=canvas.getContext('2d')!
    ctx.font=font
    const width=Math.ceil(Math.max(...lines.map(s=>ctx.measureText(s).width)))
    if(!width)return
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
          const x=Math.round((targets.getX(i)+1)*width/2)
          const y=Math.round((1-targets.getY(i))*height/2)
          reserve(x,y,gap)
        }
      }
      for(let k=0;k<count*20&&n<count;k++){
        const x=Math.floor(rand()*width),y=Math.floor(rand()*height),i=y*width+x
        if(occupied[i]||pixels[i*4+3]<110)continue
        targets.setXYZ(n,2*x/width-1,1-2*y/height,0)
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
    geometry.setDrawRange(0,n)
    targets.needsUpdate=seeds.needsUpdate=true
    aspect=height/width
    tall=lines.length>1
    resize()
    mesh.visible=true
  }
  return {resize,setWords,dispose(){generation++}}
}
