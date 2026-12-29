import * as T from 'three'
import { roadPoint,LAMP_COUNT,LAMP_SPACING,TENT,FLAME } from '../world'
import { fullscreen,layer,type Uniforms } from './render'

export const flame=new T.Vector3((FLAME.x/TENT.imageWidth-.5)*TENT.width,
  (TENT.groundLine*TENT.imageHeight-FLAME.y)*TENT.width/TENT.imageWidth,TENT.z)

export function ground(scene:T.Scene,u:Uniforms){
  const road=Array.from({length:LAMP_COUNT},(_,i)=>roadPoint(i))
  const far=road[0].z
  const lights=road.map(p=>new T.Vector4(p.x,p.z,0,0))
  u.road={value:lights}
  u.lampAt={value:flame}
  const floor=layer(scene,u,7,fullscreen,`
    varying vec3 ray;
    uniform vec4 road[20];
    uniform vec3 lampAt;
    float reflection(vec2 p,vec2 source,float ripple){
      vec2 line=source-cameraPosition.xz;
      vec2 v=p-cameraPosition.xz;
      float len=max(.01,length(line));
      float side=abs(v.x*line.y-v.y*line.x)/len;
      float t=dot(v,line)/sq(len);
      return exp(-side*4.-abs(t-.86)*4.)*ripple;
    }
    void main(){
      vec3 dir=normalize(ray);
      vec2 heading=normalize(dir.xz+1e-6);
      float a=dir.y;
      float ridge=fbm(heading*5.);
      float farHill=.012+.05*ridge;
      if(a>farHill+.003)discard;
      float mid=.005+.031*grainAt(heading*8.+17.);
      float nearHill=.002+.014*grainAt(heading*13.+5.);
      vec3 col=vec3(15,20,36);
      col=mix(col,vec3(10,13,25),1.-smoothstep(mid-.001,mid+.001,a));
      col=mix(col,vec3(7,8,14),1.-smoothstep(nearHill-.001,nearHill+.001,a));
      if(a<0.){
        float depth=cameraPosition.y/max(.0001,-a);
        vec2 p=cameraPosition.xz+dir.xz*depth;
        float grain=grainAt(p*1.8)+.45*grainAt(p*9.)+.18*grainAt(p*37.);
        float idx=clamp((${far.toFixed(1)}-p.y)/${LAMP_SPACING.toFixed(1)},0.,19.);
        int j=min(18,int(idx));
        float path=mix(road[j].x,road[j+1].x,idx-float(j));
        float worn=exp(-sq((p.x-path)/1.4))*step(-13.,p.y)*step(p.y,${(far+1).toFixed(1)});
        float warm=0.;
        for(int i=0;i<20;i++){
          vec2 d=p-road[i].xy;
          warm+=road[i].z*exp(-dot(d,d)*.23);
        }
        vec2 door=p-lampAt.xz-vec2(0,1.);
        warm+=fire*1.3*exp(-sq(door.x*.74)-sq(door.y*.48));
        float wave=length(p-lampAt.xz)-blessing*620.;
        float ring=exp(-sq(wave/18.))*smoothstep(0.,.02,blessing)*exp(-depth/65.)*(1.-rise);
        vec3 sand=vec3(7,7,11)+vec3(9,6,3)*worn*(.25+lamps*.04)
          +vec3(110,59,24)*warm*(.45+grain*.65);
        sand+=vec3(78,43,17)*ring*(.5+grain*.5);
        if(ark>0.){
          vec2 waves=vec2(p.x*2.,p.y*19.);
          float ripple=grainAt(waves+vec2(tick*.6,tick*2.))+grainAt(waves*2.2-tick*1.5);
          float glint=pow(sat(ripple-.67),5.);
          float reflections=0.;
          for(int i=0;i<8;i++){
            vec2 source=road[9].xy+vec2((float(i%4)-1.5)*1.22,(float(i/4)-.5)*1.2);
            reflections+=reflection(p,source,.24+glint*1.6);
          }
          vec3 water=vec3(6,10,20)+vec3(13,20,28)*ripple*.39+
            vec3(174,95,39)*reflections+vec3(55,67,88)*glint;
          sand=mix(sand,water,ark);
        }
        col=mix(sand,col,smoothstep(140.,400.,depth));
      }
      col+=texture(noiseMap,gl_FragCoord.xy/256.).r*2.-1.;
      gl_FragColor=vec4(col*light*ground/255.,ground);
    }`,undefined,'over')
  const geometry=new T.InstancedBufferGeometry()
  const quad=new T.PlaneGeometry(2,2)
  geometry.setIndex(quad.index)
  geometry.setAttribute('position',quad.attributes.position)
  const lamps=new T.InstancedBufferAttribute(new Float32Array(28*4),4)
  geometry.setAttribute('lamp',lamps)
  const sprites=layer(scene,u,10,`
    attribute vec4 lamp;
    varying vec2 local;
    varying float intensity,phase;
    void main(){
      vec4 center=projectionMatrix*viewMatrix*vec4(lamp.xyz,1);
      float warm=1.-smoothstep(-8.,8.,length(lamp.xz-vec2(0.,-15.))-620.*blessing);
      intensity=lamp.w*(1.+warm*.55)*(1.-smoothstep(.02,.3,rise));
      phase=float(gl_InstanceID)*4.7;
      if(center.w<=.1){gl_Position=vec4(2,2,2,1);return;}
      float zoom=size.y/(2.*field.y*center.w);
      float extent=max(12.,zoom*.85);
      local=position.xy*extent/max(zoom,15.);
      gl_Position=vec4(center.xy/center.w+position.xy*extent*2./size,0,1);
    }`,`
    varying vec2 local;
    varying float intensity,phase;
    void main(){
      vec2 p=local;
      float aa=max(.003,fwidth(p.x)*.55);
      float width=.135*sqrt(sat(1.-sq((p.y+.18)/.085)));
      float bowl=1.-smoothstep(width-aa,width+aa,abs(p.x));
      bowl*=1.-smoothstep(-.15-aa,-.15+aa,p.y);
      float lip=1.-smoothstep(.012,.012+aa,abs(p.y+.15));
      lip*=1.-smoothstep(.145,.145+aa,abs(p.x));
      float clay=max(bowl,lip)*sat(intensity*5.); // 還沒點的燈不畫，才不會在暗處留下黑塊
      float sway=sin(tick*4.+phase)*.12+sin(tick*7.1+phase)*.07;
      float h=sat((p.y+.145)/(.24*(.8+.2*intensity)));
      float x=p.x-h*h*sway*.2;
      float flameWidth=.057*sqrt(h)*(1.-h)*2.5;
      float shape=(1.-smoothstep(flameWidth-aa,flameWidth+aa,abs(x)))
        *smoothstep(-.15-aa,-.15+aa,p.y)*(1.-smoothstep(.99,1.,h));
      float r=length(p);
      float glow=.46*exp(-r*6.)+.16*exp(-r*3.1);
      float flicker=.96+.06*sin(tick*5.+phase)+.04*sin(tick*8.1+phase);
      vec3 col=clay*(vec3(.065,.039,.025)+intensity*vec3(.54,.25,.1)
        *(.2+.8*lip+.45*sat(1.-abs(p.x)*8.)));
      col+=intensity*flicker*(vec3(1,.53,.16)*glow+
        shape*mix(vec3(1,.55,.18),vec3(1,1,.83),1.-h));
      gl_FragColor=vec4(col*light*ground,clay*ground);
    }`,geometry,'over')
  // 挪亞那一幕：他的一盞燈散成八盞（一家八口，彼前 3:20）
  function update(){
    const ark=u.ark.value
    const count=ark>0?28:20
    geometry.instanceCount=count
    for(let i=0;i<20;i++){
      const p=road[i]
      const energy=Math.min(1,Math.max(0,u.lamps.value-i))*(1-ark)*(1-u.rise.value)
      lights[i].z=energy
      lamps.setXYZW(i,p.x,.255,p.z,energy)
    }
    for(let i=0;i<count-20;i++){
      const x=(i%4-1.5)*1.22,z=(Math.floor(i/4)-.5)*1.2
      const rocking=.055*x*Math.sin(u.tick.value*1.1)+.08*z*Math.cos(u.tick.value*.9)
      lamps.setXYZW(i+20,road[9].x+x*ark,.255+ark*(.24+rocking),road[9].z+z*ark,ark)
    }
    lamps.needsUpdate=true
  }
  return {floor,sprites,update,road}
}
