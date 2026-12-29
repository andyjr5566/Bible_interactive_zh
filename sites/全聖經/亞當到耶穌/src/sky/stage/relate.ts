import * as T from 'three'
import type { Focus,RelationKind } from '../types'
import { buffer,layer,type Uniforms } from './render'

// 選了一個人以後畫的關係線，和他身上的光圈。
const KINDS:RelationKind[]=['up','parent','child','spouse','sibling','kin','descends','route']
const ROOM=1024

export function relate(scene:T.Scene,u:Uniforms,positions:Map<string,T.Vector3>){
  const lines=new T.BufferGeometry()
  const start=buffer(lines,'position',ROOM*4,3)
  const end=buffer(lines,'endpoint',ROOM*4,3)
  const info=buffer(lines,'info',ROOM*4,4)
  const indices:number[]=[]
  for(let i=0;i<ROOM*4;i+=4)indices.push(i,i+1,i+2,i+2,i+1,i+3)
  lines.setIndex(indices)
  lines.setDrawRange(0,0)
  const mesh=layer(scene,u,12,`
    attribute vec3 endpoint;
    attribute vec4 info;
    varying float side,along,kind,far,share;
    void main(){
      share=floor(info.w)/100.;
      vec4 a=projectionMatrix*viewMatrix*vec4(position,1);
      vec4 b=projectionMatrix*viewMatrix*vec4(endpoint,1);
      float grown=smoothstep(0.,1.,sat((tick-focusAt-fract(info.w)*4.)/.45));
      if(min(a.w,b.w)<=.01||grown<=0.){gl_Position=vec4(2,2,2,1);return;}
      vec2 delta=screenXY(b)-screenXY(a);
      vec2 normal=normalize(vec2(-delta.y,delta.x)+.00001);
      along=info.x*grown;
      far=length(delta);
      side=info.y*7.;
      kind=info.z;
      gl_Position=vec4((screenXY(a)+delta*along+normal*side)*2./size,0,1);
    }`,`
    varying float side,along,kind,far,share;
    void main(){
      float d=abs(side),aa=.55/ratio,px=along*far;
      vec3 tint=kind<2.||kind>6.?vec3(1,.87,.56):kind==2.?vec3(.86,.91,1):kind==3.?vec3(1,.66,.7)
        :kind==4.?vec3(.62,.72,1):vec3(.8,.72,1);
      float width=kind>6.?1.1:kind==1.||kind==2.||kind==3.?.85:.55;
      float value=(1.-smoothstep(width-aa,width+aa,d))+.24*exp(-d*d*.32);
      if(kind>0.&&kind<7.)value*=share*(.4+.6*sq(2.*along-1.)); // 兩頭亮、中間淡，人多的時候每條更淡
      if(kind==5.||kind==6.)value*=smoothstep(.0,.15,abs(fract(px/9.)-.5)-.12); // 虛線：親戚，或沒寫幾代
      // 光順著線走：往上走到亞當，或從一個人走到另一個人
      if(kind==0.||kind>6.)value*=(kind==0.?.5:.85)+.55*pow(.5+.5*sin((px*.022-tick*1.7)),6.);
      gl_FragColor=vec4(tint*value*explore*light,0.);
    }`,lines)

  const rings=new T.BufferGeometry()
  const at=buffer(rings,'position',3,3),look=buffer(rings,'look',3,1)
  const circle=layer(scene,u,13,`
    attribute float look;
    varying float strength;
    void main(){
      gl_Position=projectionMatrix*viewMatrix*vec4(position,1);
      strength=look*explore*light;
      gl_PointSize=52.*ratio;
      if(look<=0.||gl_Position.w<=0.)gl_Position=vec4(2,2,2,1);
    }`,`
    varying float strength;
    void main(){
      vec2 p=(gl_PointCoord-.5)*52.;
      float r=length(p),aa=.7/ratio;
      float ring=1.-smoothstep(.55,.55+aa,abs(r-(strength>.7?16.+.8*sin(tick*2.):13.)));
      gl_FragColor=vec4(vec3(1,.87,.56)*strength*(ring*.8+.16*exp(-r*r*.012)),0.);
    }`,rings,'points')

  function ring(i:number,id:string|null|undefined,strength:number){
    const p=id?positions.get(id):undefined
    if(p)at.setXYZ(i,p.x,p.y,p.z)
    look.setX(i,p?strength:0)
    at.needsUpdate=look.needsUpdate=true
  }
  function setFocus(focus:Focus|null){
    let count=0,upward=0
    const family=focus?.links.filter(l=>l.kind!=='up'&&l.kind!=='route').length??0
    const share=Math.floor(100*Math.max(.3,Math.min(.9,7/Math.max(1,family))))
    for(const {a,b,kind} of focus?.links??[]){
      const p=positions.get(a),q=positions.get(b)
      if(!p||!q||count>=ROOM)continue
      // 往上的線和兩人之間的路，一段接一段亮
      const wait=kind==='up'||kind==='route'?.12+Math.min(1.6,upward++*(kind==='up'?.035:.09)):.08
      for(let j=0;j<4;j++){
        start.setXYZ(count*4+j,p.x,p.y,p.z)
        end.setXYZ(count*4+j,q.x,q.y,q.z)
        info.setXYZW(count*4+j,j%2,j<2?-1:1,KINDS.indexOf(kind),share+wait/4)
      }
      count++
    }
    start.needsUpdate=end.needsUpdate=info.needsUpdate=true
    lines.setDrawRange(0,count*6)
    ring(0,focus?.ids[0],1)
    ring(1,focus?.ids[1],1)
  }
  return {setFocus,setHover:(id:string|null)=>ring(2,id,.6),show(on:boolean){mesh.visible=circle.visible=on}}
}
