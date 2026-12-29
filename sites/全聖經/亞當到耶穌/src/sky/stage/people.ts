import * as T from 'three'
import type { Film,SkyMap,SkyStar } from '../types'
import { COLORS,mapToWorld,TENT } from '../world'
import { buffer,layer,type Uniforms } from './render'

const levels=`
float strength(float kind){
  return kind==1.?gold:kind==2.?cyan:kind>=3.?tribes:commonLevel;
}
`
const colors=[COLORS.common,COLORS.matthew,COLORS.luke,COLORS.side,COLORS.side]
function kind(line:string){return 'cmlth'.indexOf(line==='x'?'c':line)}
function special(s:SkyStar){
  return s.id==='以撒'||s.name==='以撒'?1:s.id==='以實瑪利'||s.name==='以實瑪利'?2:
    s.id==='大衛'||s.name==='大衛'?3:s.line==='x'?4:0
}

export function people(scene:T.Scene,u:Uniforms,map:SkyMap){
  const positions=new Map<string,T.Vector3>()
  const stars=new T.BufferGeometry(),n=map.stars.size
  const pos=buffer(stars,'position',n,3)
  const attributes=buffer(stars,'info',n,4)
  const births=buffer(stars,'born',n,1)
  let i=0,isaac:T.Vector3|undefined
  for(const s of map.stars.values()){
    const p=mapToWorld(s.x,s.y)
    positions.set(s.id,p)
    const flag=special(s)
    if(flag===1)isaac=p
    pos.setXYZ(i,p.x,p.y,p.z)
    attributes.setXYZW(i++,s.k,s.id===map.joseph?0:kind(s.line),flag,s.x)
  }
  births.array.fill(1e8)
  layer(scene,u,6,levels+`
    attribute vec4 info;
    attribute float born;
    varying vec3 tint;
    varying float radius,extent,energy,spike,halo;
    void main(){
      gl_Position=projectionMatrix*viewMatrix*vec4(position,1);
      float age=time-born,flag=info.z,k=info.y;
      float power=flag==1.||flag==2.?1.:strength(k);
      if(age<=0.||power<=0.||gl_Position.w<=0.){gl_Position=vec4(2,2,2,1);gl_PointSize=1.;return;}
      float pulse=flag==3.?david:0.;
      float flare=sin(3.14159*sat(age))*exp(-age*2.);
      float zoom=clamp(sqrt(size.y/(2.*field.y*gl_Position.w)),.8,2.4);
      radius=info.x*(k==0.?2.8:k==3.?2.1:2.45)*zoom;
      if(flag==1.)radius=max(8.,radius);
      if(flag==2.)radius=max(4.,radius);
      if(flag==3.)radius=max(5.7,radius)*(1.+pulse*.28);
      radius*=1.+.46*flare;
      spike=flag==1.?16.:flag==4.?24.:flag==3.?12.:k==0.?8.:flag==2.?9.:0.;
      extent=min(142.,radius*max(7.,spike));
      halo=1.+pulse*.5+flare;
      tint=k==1.?vec3(1,.745,.33):k==2.?vec3(.44,.88,.94):k==3.?vec3(.77,.84,1):vec3(1,.94,.82);
      energy=power*light*smoothstep(0.,.19,age)*(1.+.88*flare+.36*pulse)
        *(k==3.?.74:1.)*(.97+.03*sin(tick*1.6+info.w));
      gl_PointSize=2.*extent*ratio;
    }`,`
    varying vec3 tint;
    varying float radius,extent,energy,spike,halo;
    void main(){
      vec2 p=abs(gl_PointCoord-.5)*2.*extent;
      float d=length(p),r=d/radius;
      float g=.35*exp(-r*.95)+.2*exp(-r*.4);
      float aa=.55/ratio;
      float core=1.-smoothstep(.62*radius-aa,.62*radius+aa,d);
      float width=max(.36,radius*.085);
      float crossLight=(1.-smoothstep(width-aa,width+aa,min(p.x,p.y)))
        *sat(1.-max(p.x,p.y)/max(.001,extent))*step(.1,spike);
      gl_FragColor=vec4(energy*(tint*(g*halo+.66*crossLight)+.95*core),0.);
    }`,stars,'points')

  const links=new T.BufferGeometry()
  const segments=map.links.reduce((sum,l)=>sum+(l.line==='h'?12:1),isaac?1:0)
  const start=buffer(links,'position',segments*4,3)
  const end=buffer(links,'endpoint',segments*4,3)
  const info=buffer(links,'info',segments*4,4)
  const times=buffer(links,'born',segments*4,1)
  const indices:number[]=[]
  const ids:([string,string]|null)[]=[]
  function add(a:T.Vector3,b:T.Vector3,k:number,from:number,to:number,idsPair:[string,string]|null){
    const base=ids.length*4
    ids.push(idsPair)
    for(let j=0;j<4;j++){
      start.setXYZ(base+j,a.x,a.y,a.z)
      end.setXYZ(base+j,b.x,b.y,b.z)
      info.setXYZW(base+j,j%2,j<2?-1:1,k,j%2?to:from)
    }
    indices.push(base,base+1,base+2,base+2,base+1,base+3)
  }
  for(const l of map.links){
    const a=positions.get(l.a),b=positions.get(l.b)
    if(!a||!b)continue
    const k=kind(l.line)
    const idsPair:[string,string]=[l.a,l.b]
    if(l.line==='h'){
      const p=map.stars.get(l.a)!,q=map.stars.get(l.b)!
      const mid=mapToWorld((p.x+q.x)/2+(q.y-p.y)*.12,(p.y+q.y)/2-(q.x-p.x)*.12)
      const arc=new T.QuadraticBezierCurve3(a,mid,b).getPoints(12)
      for(let j=0;j<12;j++)add(arc[j],arc[j+1],k,j/12,(j+1)/12,idsPair)
    }else add(a,b,k,0,1,idsPair)
  }
  const openingTop=(TENT.imageHeight*TENT.groundLine-368)*TENT.width/TENT.imageWidth
  if(isaac)add(new T.Vector3(TENT.x,openingTop,TENT.z),isaac,5,0,1,null)
  links.setIndex(indices)
  times.array.fill(1e8)
  layer(scene,u,5,levels+`
    attribute vec3 endpoint;
    attribute vec4 info;
    attribute float born;
    varying vec3 tint;
    varying float strengthValue,kindValue,along,sidePx,distanceAlong;
    void main(){
      float k=info.z;
      float growth=k==5.?beam:sat((time-born)/.6);
      float power=k==5.?beam:strength(k);
      float from=k==4.?floor(info.w*12.+.01)/12.:0.;
      if(k==4.&&info.x>0.)from-=1./12.;
      if(power<=0.||growth<=from){gl_Position=vec4(2,2,2,1);return;}
      vec4 a=projectionMatrix*viewMatrix*vec4(position,1);
      vec4 b=projectionMatrix*viewMatrix*vec4(endpoint,1);
      if(min(a.w,b.w)<=.01){gl_Position=vec4(2,2,2,1);return;}
      vec2 delta=screenXY(b)-screenXY(a);
      float fraction=sat((growth-from)*(k==4.?12.:1.));
      float t=info.x*fraction;
      vec2 normal=normalize(vec2(-delta.y,delta.x)+.00001);
      sidePx=info.y*(k>=3.?2.:5.);
      gl_Position=vec4((screenXY(a)+delta*t+normal*sidePx)*2./size,0,1);
      along=mix(from,info.w,t);
      distanceAlong=mix(position.x,endpoint.x,t);
      kindValue=k;
      strengthValue=power*light;
      tint=k==5.?vec3(1,.92,.81):vec3(${colors[0].join(',')})/255.;
      if(k==1.)tint=vec3(${colors[1].join(',')})/255.;
      if(k==2.)tint=vec3(${colors[2].join(',')})/255.;
      if(k==3.||k==4.)tint=vec3(${colors[3].join(',')})/255.;
    }`,`
    varying vec3 tint;
    varying float strengthValue,kindValue,along,sidePx,distanceAlong;
    void main(){
      float k=kindValue,d=abs(sidePx),aa=.55/ratio;
      float core=1.-smoothstep((k>=3.?.4:.6)-aa,(k>=3.?.4:.6)+aa,d);
      float value=.86*core+.25*exp(-d*d*.5)+.1*exp(-d*d*.09);
      if(k==3.||k==4.)value=core*(k==4.?.14:.34);
      if(k==1.||k==2.)value*=1.+.075*sin(distanceAlong*.028-tick*1.1);
      if(k==5.)value=core*(.06+.82*along*along);
      gl_FragColor=vec4(tint*strengthValue*value,0.);
    }`,links)
  function setFilm(film:Film){
    let j=0
    for(const id of positions.keys())births.setX(j++,film.born.get(id)??1e8)
    ids.forEach((pair,index)=>{
      const at=pair?Math.max(film.born.get(pair[0])??1e8,film.born.get(pair[1])??1e8):0
      times.array.fill(at,index*4,index*4+4)
    })
    times.needsUpdate=births.needsUpdate=true
  }
  return {positions,setFilm}
}
