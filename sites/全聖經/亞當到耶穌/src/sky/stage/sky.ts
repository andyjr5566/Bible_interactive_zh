import * as T from 'three'
import { mapToWorld, SKY_QUATERNION } from '../world'
import { fullscreen, layer, release, type Uniforms } from './render'

const control=[[236,842],[282,742],[330,640],[420,515],[560,395],[760,275],[1010,208],
  [1190,214],[1360,290],[1470,392],[1590,540],[1680,690],[1728,800]]
const curve=new T.CatmullRomCurve3(control.map(([x,y])=>new T.Vector3(x,y,0)),false,'catmullrom')
export const arch=curve.getPoints(48)

export function sky(scene:T.Scene,u:Uniforms,renderer:T.WebGLRenderer,camera:T.Camera){
  layer(scene,u,0,fullscreen,`
    varying vec3 ray;
    void main(){
      float v=1.-sat(normalize(ray).y);
      vec3 col=vec3(5,8,22)+vec3(9,15,30)*v+vec3(16,18,22)*sq(sat((v-.55)/.45));
      if(dawn>0.){
        vec2 d=dawnXY(gl_FragCoord.xy/ratio-size*.5);
        d.y+=morning*.095;
        float x=sq(d.x/.55),y=sq(max(0.,d.y+.055)/.62);
        col+=dawn*(vec3(214,118,38)*exp(-1.25*x-9.*y)
          +vec3(52,26,30)*exp(-.8*x-3.2*y)+vec3(6,22,40)*exp(-.4*x-1.2*y));
        col+=morning*vec3(24,36,64)*(1.-smoothstep(.05,.7,d.y));
        col+=morning*vec3(28,6,-24)*exp(-sq(d.y/.19));
        float hills=1.-aboveHorizon(gl_FragCoord.xy/ratio-size*.5);
        col=mix(col,vec3(10,10,20),morning*hills);
        col=mix(col,vec3(5,5,11),morning*smoothstep(.017,.034,-d.y+.009*grainAt(vec2(d.x*12.,8.))));
      }
      float grain=texture(noiseMap,gl_FragCoord.xy/256.).r-.5;
      gl_FragColor=vec4((col+grain*2.6)*light/255.,1);
    }`,undefined,'base')

  const target=new T.WebGLRenderTarget(2048,1280,{depthBuffer:false,generateMipmaps:true,
    minFilter:T.LinearMipmapLinearFilter})
  const bakeScene=new T.Scene()
  const table=arch.map(p=>new T.Vector2(p.x,p.y))
  layer(bakeScene,{...u,arch:{value:table}},0,fullscreen,`
    uniform vec2 arch[49];
    void main(){
      vec2 p=vec2(gl_FragCoord.x-64.,1180.-gl_FragCoord.y);
      float best=1e10,along=0.;
      for(int i=0;i<48;i++){
        vec2 a=arch[i],b=arch[i+1]-a;
        float t=sat(dot(p-a,b)/dot(b,b));
        vec2 delta=p-a-b*t;
        float dist=dot(delta,delta);
        if(dist<best){best=dist;along=(float(i)+t)/48.;}
      }
      float n=fbm(p/150.+vec2(3,0)),m=fbm(p/46.+vec2(0,40));
      float cloud=exp(-best/sq(105.+80.*n))*(.25+1.25*max(0.,n-.22))*(.55+.9*m);
      cloud=max(0.,cloud-.75*exp(-best/900.)*max(0.,m-.38));
      float warm=.35+.65*sat(1.-abs(along-.52)*1.6);
      vec3 col=cloud*(vec3(62,74,114)+warm*vec3(50,30,2))
        +max(0.,n-.42)*vec3(11,13,30);
      vec2 edge=min(gl_FragCoord.xy,vec2(2048,1280)-gl_FragCoord.xy);
      gl_FragColor=vec4(col*smoothstep(0.,165.,min(edge.x,edge.y))/255.,1);
    }`,undefined,'base')
  function bake(){
    renderer.setRenderTarget(target)
    renderer.render(bakeScene,camera)
    renderer.setRenderTarget(null)
  }
  bake()
  u.cloud={value:target.texture}
  const plane=layer(scene,u,1,`
    varying vec2 coord;
    void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1);}
  `,`
    uniform sampler2D cloud;
    varying vec2 coord;
    void main(){
      vec2 p=coord*vec2(2048,1280);
      float detail=1.+.5*(fbm(mat2(.8,.6,-.6,.8)*p*.09)-.48);
      vec2 d=dawnXY(gl_FragCoord.xy/ratio-size*.5)/vec2(.34,.42);
      float fade=1.-.9*dawn*exp(-dot(d,d));
      fade*=skyVisibility(gl_FragCoord.xy/ratio-size*.5);
      gl_FragColor=vec4(texture(cloud,coord).rgb*detail*band*light*fade*(1.-.7*gather*(1.-withdraw)),0);
    }`,new T.PlaneGeometry(2048,1280))
  plane.position.copy(mapToWorld(960,540,-4))
  plane.quaternion.copy(SKY_QUATERNION)
  return {plane,bake,dispose(){release(bakeScene);target.dispose()}}
}
