import * as T from 'three'
import type { Film,Focus,SkyMap,SkyStar } from '../types'
import { COLORS,mapToWorld,TENT } from '../world'
import { buffer,layer,random,type Uniforms } from './render'

const levels=`
float strength(float kind){
  return kind==6.||kind==8.?explore:kind==1.?gold:kind==2.?cyan:kind>=3.?tribes:commonLevel;
}
// 選了人以後的亮暗：x 是原來的，y 是要變成的
float litNow(vec2 lit){return mix(lit.x,lit.y,smoothstep(0.,.5,tick-focusAt));}
`
/** 沒選人的時候大家一樣的亮度 */
const EVEN=.7
const colors=[COLORS.common,COLORS.matthew,COLORS.luke,COLORS.side,COLORS.side]
// 5 留給帳棚連到以撒的光
function kind(line:string){return line==='a'?6:'cmlth'.indexOf(line==='x'?'c':line)}
function special(s:SkyStar){
  return s.id==='以撒'||s.name==='以撒'?1:s.id==='以實瑪利'||s.name==='以實瑪利'?2:
    s.id==='大衛'||s.name==='大衛'?3:s.line==='x'?4:s.id==='馬利亞#耶穌的母親'?5:0
}

export function linkStart(film:Film,pair:[string,string]|null){
  return pair?Math.max(film.born.get(pair[0])??1e8,film.born.get(pair[1])??1e8):0
}

export function people(scene:T.Scene,u:Uniforms,map:SkyMap){
  const positions=new Map<string,T.Vector3>()
  const stars=new T.BufferGeometry(),n=map.stars.size
  const pos=buffer(stars,'position',n,3)
  const attributes=buffer(stars,'info',n,4)
  const births=buffer(stars,'born',n,1)
  const family=buffer(stars,'family',n,4)
  const rand=random(71)
  const egypt=new Set(map.groups.seventy)
  const heirs=new Set(map.groups.heirs)
  const lit=buffer(stars,'lit',n,2)
  lit.array.fill(EVEN)
  let i=0,isaac:T.Vector3|undefined
  for(const s of map.stars.values()){
    const p=mapToWorld(s.x,s.y)
    positions.set(s.id,p)
    const flag=special(s)
    if(flag===1)isaac=p
    pos.setXYZ(i,p.x,p.y,p.z)
    family.setXYZW(i,rand()*2-1,rand(),heirs.has(s.id)?1:0,egypt.has(s.id)&&s.line==='t'?1:0)
    attributes.setXYZW(i++,flag===5?1:s.k,s.id===map.joseph||flag===5?0:kind(s.line),flag,s.x)
  }
  births.array.fill(1e8)
  layer(scene,u,6,levels+`
    attribute vec4 info;
    attribute float born;
    attribute vec4 family;
    uniform mat4 nightView;
    attribute vec2 lit;
    varying vec3 tint;
    varying float radius,extent,energy,spike,halo;
    void main(){
      gl_Position=projectionMatrix*viewMatrix*vec4(position,1);
      if(heirs>0.){
        mat4 view=returning>0.?nightView:viewMatrix;
        vec4 peak=projectionMatrix*view*vec4(0.,4.55,-15.,1.);
        vec4 head=projectionMatrix*view*vec4(-2.1,2.25,-9.2,1.);
        float horizon=-(view[1].z+.045)/field.y;
        float x=family.x;
        float tent=1.-smoothstep(.0,.25/field.x,abs(x-peak.x/peak.w));
        float manTop=1.-smoothstep(.04/field.x,.09/field.x,abs(x-head.x/head.w));
        float bottom=max(mix(horizon,peak.y/peak.w+.04,tent),mix(horizon,head.y/head.w+.04,manTop));
        vec2 night=vec2(x,mix(bottom,1.,sqrt(family.y)));
        gl_Position.xy=mix(gl_Position.xy,night*gl_Position.w,heirs);
      }
      float age=time-born,flag=info.z,k=info.y;
      // 操作的時候每個人都在，故事裡還沒出生的跟著 explore 亮起來
      float arrive=age>0.?1.:explore;
      if(explore>0.)age=max(age,3.);
      float focus=litNow(lit);
      float power=mix(flag==1.||flag==2.?1.:strength(k),1.,heirs);
      if(family.z==0.)power*=1.-max(heirs,returning);
      if(age<=0.||power<=0.||gl_Position.w<=0.){gl_Position=vec4(2,2,2,1);gl_PointSize=1.;return;}
      float pulse=flag==3.?david:0.;
      if(flag==5.)pulse=maryGlow;
      float flare=sin(3.14159*sat(age))*exp(-age*2.);
      if(k==0.&&egypt>0.)flare=0.;
      float zoom=clamp(sqrt(size.y/(2.*field.y*gl_Position.w)),.8,2.4);
      radius=mix(info.x,max(info.x,.5),explore)*(k==0.?2.8:k==3.?2.1:2.45)*zoom*(1.+.5*explore*max(0.,focus-.7));
      if(flag==1.)radius=max(8.,radius);
      if(flag==4.)radius=mix(mix(4.6,8.,morning),radius,explore);
      if(flag==2.)radius=max(4.,radius);
      if(flag==3.)radius=max(5.7,radius)*(1.+pulse*.28);
      if(flag==5.)radius*=1.+pulse*.28;
      radius*=1.+.46*flare;
      spike=flag==1.?16.:flag==4.?24.:flag==3.?12.:k==0.?8.:flag==2.?9.:0.;
      if(flag==4.)spike=mix(32.*morning,spike,explore);
      radius*=1.+egypt*family.w*(.26+.66*flare);
      radius=mix(radius,.58+1.55*pow(fract(family.y*311.),3.),heirs);
      spike*=1.-heirs;
      extent=min(142.+(flag==4.?morning*120.:0.),radius*max(7.,spike));
      halo=1.+pulse*.5+flare;
      if(flag==4.)halo+=morning*1.3;
      tint=k==1.?vec3(1,.745,.33):k==2.?vec3(.44,.88,.94):k==3.?vec3(.77,.84,1):k==6.?vec3(1,.6,.24):vec3(1,.94,.82);
      tint=mix(tint,vec3(1.,.88,.68),heirs);
      if(flag==4.)tint=mix(tint,vec3(1.,.78,.46),morning);
      energy=power*light*smoothstep(0.,.19,age)*(1.+.88*flare+.36*pulse)
        *(k==3.?mix(.74,.95,explore):1.)*(k==6.?.93+.07*sin(tick*4.+info.w):.97+.03*sin(tick*1.6+info.w))
        *arrive*mix(1.,.13+1.1*focus,explore);
      energy*=flag==4.?1.+morning*.44:1.-morning*(k==1.||k==2.||k==0.?.08:.86);
      energy*=mix(1.,.35+.85*shine,heirs)*(1.-.96*gather);
      energy*=1.+egypt*family.w*(.15+.66*flare);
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
      float edge=1.-smoothstep(.65,1.,d/extent);
      gl_FragColor=vec4(skyVisibility(gl_FragCoord.xy/ratio-size*.5)*energy*(tint*(g*halo*edge+.66*crossLight)+.95*core),0.);
    }`,stars,'points')

  const links=new T.BufferGeometry()
  const segments=map.links.reduce((sum,l)=>sum+(l.line==='h'?12:1),isaac?2:1)
  const start=buffer(links,'position',segments*4,3)
  const end=buffer(links,'endpoint',segments*4,3)
  const info=buffer(links,'info',segments*4,4)
  const times=buffer(links,'born',segments*4,1)
  const route=buffer(links,'route',segments*4,2)
  const linkLit=buffer(links,'lit',segments*4,2)
  linkLit.array.fill(EVEN)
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
    // 主線的人連到旁邊那一群的線，平常很淡，滿天才不會拉出一把一把的扇子
    const branch=!map.stars.get(l.a)?.place!==!map.stars.get(l.b)?.place
    const k=l.line==='x'?10:branch&&(l.line==='t'||l.line==='a')?(l.line==='t'?7:8):kind(l.line)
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
  add(positions.get('馬利亞#耶穌的母親')!,positions.get(map.jesus)!,9,0,1,null)
  for(const [first,last] of [[map.groups.gold,map.groups.goldLate],[map.groups.cyan,map.groups.cyanLate]]){
    const line=['大衛',...first,...map.groups.middle,...last,map.joseph,map.jesus]
    const length=[0]
    for(let i=1;i<line.length;i++)length.push(length[i-1]+positions.get(line[i-1])!.distanceTo(positions.get(line[i])!))
    for(let i=1;i<line.length;i++){
      const index=ids.findIndex(pair=>pair?.[0]===line[i-1]&&pair[1]===line[i])
      for(let j=0;j<4;j++)route.setXY(index*4+j,length[i-1]/length.at(-1)!,length[i]/length.at(-1)!)
    }
  }
  links.setIndex(indices)
  times.array.fill(1e8)
  layer(scene,u,5,levels+`
    attribute vec3 endpoint;
    attribute vec2 route;
    attribute vec4 info;
    attribute float born;
    attribute vec2 lit;
    varying vec3 tint;
    varying float strengthValue,kindValue,along,sidePx,distanceAlong,travel;
    void main(){
      float k=info.z;
      float growth=k==5.?beam:max(explore>0.?1.:0.,sat((time-born)/.6));
      float arrive=k==5.||time>born?1.:explore;
      float power=k==5.?beam:strength(k);
      if(k==9.){growth=maryBeam;power=maryGlow;}
      if(k==10.)power=commonLevel*(1.-maryGlow);
      if(k==4.)power*=mix(3.,1.,explore);
      if(k==3.||k==7.)power*=mix(.5,1.,explore);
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
      sidePx=info.y*(k==9.||route.y>0.?12.:k>=3.&&k!=6.?2.:5.);
      gl_Position=vec4((screenXY(a)+delta*t+normal*sidePx)*2./size,0,1);
      along=mix(from,info.w,t);
      distanceAlong=mix(position.x,endpoint.x,t);
      kindValue=k;
      travel=route.y>0.?mix(route.x,route.y,t):-1.;
      strengthValue=power*light*arrive*(k==5.||k==9.?1.:mix(1.,.1+1.05*litNow(lit),explore));
      float fade=k==1.||k==2.? .04:k==10.? .65:.9;
      strengthValue*=(1.-max(heirs,returning))*(1.-morning*fade)*(1.-.99*gather);
      tint=k==5.?vec3(1,.92,.81):vec3(${colors[0].join(',')})/255.;
      if(k==1.)tint=vec3(${colors[1].join(',')})/255.;
      if(k==2.)tint=vec3(${colors[2].join(',')})/255.;
      if(k==3.||k==4.||k==7.)tint=vec3(${colors[3].join(',')})/255.;
      if(k==6.||k==8.)tint=vec3(${COLORS.lamp.join(',')})/255.;
    }`,`
    varying vec3 tint;
    varying float strengthValue,kindValue,along,sidePx,distanceAlong,travel;
    void main(){
      float k=kindValue,d=abs(sidePx),aa=.55/ratio;
      float core=1.-smoothstep((k>=3.?.4:.6)-aa,(k>=3.?.4:.6)+aa,d);
      float value=.86*core+.25*exp(-d*d*.5)+.1*exp(-d*d*.09);
      if(k==3.||k==4.)value=core*(k==4.?.14:.34);
      if(k==6.)value*=.42;
      if(k>6.)value=core*.12;
      if(k==1.||k==2.)value*=1.+.075*sin(distanceAlong*.028-tick*1.1);
      if(k==5.)value=core*(.06+.82*along*along);
      if(k==9.)value=core*(.18+.8*along*along)+.42*exp(-d*.28-abs(along)*18.);
      if(k==10.)value=mix(.48*core,value,explore);
      if(travel>=0.&&reunion>0.){
        float tail=reunion-travel;
        value+=smoothstep(-.008,0.,tail)*exp(-max(0.,tail)*24.)*(2.4*core+1.25*exp(-d*.24));
      }
      gl_FragColor=vec4(skyVisibility(gl_FragCoord.xy/ratio-size*.5)*tint*strengthValue*value,0.);
    }`,links)
  function setFilm(film:Film){
    let j=0
    for(const id of positions.keys())births.setX(j++,film.born.get(id)??1e8)
    ids.forEach((pair,index)=>{
      const at=linkStart(film,pair)
      times.array.fill(at,index*4,index*4+4)
    })
    times.needsUpdate=births.needsUpdate=true
  }
  const order=[...positions.keys()]
  let present:Focus|null=null
  // 換人的時候從現在的亮度接著變，連點好幾個人也不會跳
  function setFocus(focus:Focus|null){
    if(focus===present)return
    present=focus
    const x=Math.min(1,Math.max(0,(u.tick.value-u.focusAt.value)/.5)),mix=x*x*(3-2*x)
    const step=(attr:T.BufferAttribute,i:number,to:number)=>attr.setXY(i,attr.getX(i)+(attr.getY(i)-attr.getX(i))*mix,to)
    order.forEach((id,i)=>step(lit,i,focus?focus.stars.get(id)??0:EVEN))
    ids.forEach((pair,i)=>{
      const to=!focus||!pair?EVEN:Math.min(focus.stars.get(pair[0])??0,focus.stars.get(pair[1])??0)*.6
      for(let j=0;j<4;j++)step(linkLit,i*4+j,to)
    })
    lit.needsUpdate=linkLit.needsUpdate=true
    u.focusAt.value=u.tick.value
  }
  return {positions,setFilm,setFocus}
}
