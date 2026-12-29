import * as T from 'three'
import type { SkyMap } from '../types'
import { mapToWorld,SKY_QUATERNION,TENT,WORLD } from '../world'
import { layer,type Uniforms } from './render'

// 讀者操作時，星圖下面的那片地：遠山、亞當走到帳棚前的路、亞伯拉罕的帳棚。
const LEFT=-2400,RIGHT=4400,TOP=WORLD.horizon-90,BOTTOM=4200

export function land(scene:T.Scene,u:Uniforms,map:SkyMap,tent:T.Texture){
  const place=(mesh:T.Object3D,x:number,y:number,lift:number)=>{
    mesh.position.copy(mapToWorld(x,y,lift))
    mesh.quaternion.copy(SKY_QUATERNION)
  }
  const first=scene.children.length
  const flat=`
    varying vec2 at;
    void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1);}`
  const soil=layer(scene,u,3,flat,`
    varying vec2 at;
    void main(){
      vec2 p=vec2(mix(${LEFT}.,${RIGHT}.,at.x),mix(${BOTTOM}.,${TOP}.,at.y));
      float px=max(.05,fwidth(p.y));
      float back=${WORLD.horizon-22}.-46.*(fbm(vec2(p.x/260.,3.))-.45);
      float front=${WORLD.horizon+6}.-26.*(fbm(vec2(p.x/120.,9.))-.45);
      float a=smoothstep(back-px,back+px,p.y),b=smoothstep(front-px,front+px,p.y);
      if(a<=0.)discard;
      float deep=sat((p.y-front)/620.);
      float grain=fbm(p/vec2(64.,20.))+.35*fbm(p/7.);
      vec3 hill=vec3(13,18,33);
      vec3 sand=mix(vec3(12,11,17),vec3(17,13,14),deep)*(.62+.62*grain);
      vec3 col=mix(hill,sand,b)+(texture(noiseMap,gl_FragCoord.xy/256.).r-.5)*2.4;
      gl_FragColor=vec4(col*light/255.,1.)*a*explore;
    }`,new T.PlaneGeometry(RIGHT-LEFT,BOTTOM-TOP),'over')
  place(soil,(LEFT+RIGHT)/2,(TOP+BOTTOM)/2,-3)

  // 路照著二十盞燈走
  const ids=map.ancestors.map(a=>map.stars.get(a.id)).filter(s=>!!s)
  if(ids.length>1){
    const curve=new T.CatmullRomCurve3(ids.map(s=>new T.Vector3(s.x,s.y,0)))
    const points=curve.getSpacedPoints(240),vertices:number[]=[],uv:number[]=[],index:number[]=[]
    points.forEach((p,i)=>{
      const q=points[Math.min(240,i+1)],o=points[Math.max(0,i-1)]
      const dx=q.x-o.x,dy=q.y-o.y,n=Math.hypot(dx,dy)||1
      for(const side of [-1,1]){
        const v=mapToWorld(p.x-dy/n*side*26,p.y+dx/n*side*26,-2)
        vertices.push(v.x,v.y,v.z)
        uv.push(i/240,side)
      }
      if(i<240)index.push(i*2,i*2+1,i*2+2,i*2+2,i*2+1,i*2+3)
    })
    const ribbon=new T.BufferGeometry()
    ribbon.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    ribbon.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    ribbon.setIndex(index)
    layer(scene,u,4,`
      varying vec2 at;
      varying vec3 spot;
      void main(){at=uv;spot=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1);}`,`
      varying vec2 at;
      varying vec3 spot;
      void main(){
        float worn=exp(-at.y*at.y*5.)*(.55+.7*fbm(spot.xy/9.))*smoothstep(0.,.012,at.x)*smoothstep(1.,.988,at.x);
        gl_FragColor=vec4(vec3(52,33,18)/255.*worn*explore*light,0.);
      }`,ribbon)
  }

  // 每盞燈照亮腳下一圈地
  const lamps=[...map.stars.values()].filter(s=>s.line==='a')
  const road=new Set(ids.map(s=>s.id)),corners:number[]=[],round:number[]=[],strength:number[]=[],faces:number[]=[]
  lamps.forEach((s,i)=>{
    const r=road.has(s.id)?120:46
    for(const [x,y] of [[-1,-1],[1,-1],[-1,1],[1,1]]){
      const v=mapToWorld(s.x+x*r*1.5,s.y+y*r,-2.5)
      corners.push(v.x,v.y,v.z)
      round.push(x,y)
      strength.push(road.has(s.id)?1:.4)
    }
    const n=i*4
    faces.push(n,n+2,n+1,n+1,n+2,n+3)
  })
  const pools=new T.BufferGeometry()
  pools.setAttribute('position',new T.Float32BufferAttribute(corners,3))
  pools.setAttribute('uv',new T.Float32BufferAttribute(round,2))
  pools.setAttribute('strength',new T.Float32BufferAttribute(strength,1))
  pools.setIndex(faces)
  layer(scene,u,4,`
    attribute float strength;
    varying vec2 at;
    varying vec3 spot;
    varying float power;
    void main(){at=uv;power=strength;spot=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1);}`,`
    varying vec2 at;
    varying vec3 spot;
    varying float power;
    void main(){
      float d=length(at);
      if(d>1.)discard;
      float lit=pow(1.-d,2.2)*(.35+1.1*fbm(spot.xy/vec2(26.,11.))+.35*fbm(spot.xy/4.));
      gl_FragColor=vec4(vec3(46,27,14)/255.*lit*power*explore*light,0.);
    }`,pools)

  const width=150,height=width*TENT.imageHeight/TENT.imageWidth
  const home=layer(scene,{...u,paint:{value:tent}},7,flat,`
    uniform sampler2D paint;
    varying vec2 at;
    void main(){
      vec4 c=texture(paint,at);
      vec2 d=(at-vec2(.5625,.26))*vec2(1.,.67);
      gl_FragColor=vec4(c.rgb*light+vec3(1,.5,.15)*.2*exp(-length(d)*9.)*c.a,c.a)*explore;
    }`,new T.PlaneGeometry(width,height),'over')
  const abraham=map.stars.get('亞伯拉罕')
  place(home,(abraham?.x??236)-96,(abraham?.y??WORLD.horizon)+8-height*(TENT.groundLine-.5),-1)
  const parts=scene.children.slice(first)
  return {show(on:boolean){for(const part of parts)part.visible=on}}
}
