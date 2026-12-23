import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { paint } from '../three/kit.js';
import { PROPS } from './props.js';

const mat=(color,metalness=0,roughness=.85)=>new T.MeshStandardMaterial({color,metalness,roughness});
function mesh(g,geo,m,x=0,y=0,z=0){const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o;}
function box(g,m,w,h,d,x,y,z){return mesh(g,new RoundedBoxGeometry(w,h,d,2,Math.min(.025,h/4,w/4,d/4)),m,x,y,z);}
function rng(seed=129){return ()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;}
function ground(g,m,size){const o=mesh(g,new T.PlaneGeometry(size,size),m);o.rotation.x=-Math.PI/2;o.castShadow=false;return o;}
function sky(g,low,high){
  const geo=new T.SphereGeometry(100,48,24);
  const horizon={value:new T.Color(low)},zenith={value:new T.Color(high)};
  const m=mat('#000');m.side=T.BackSide;m.fog=false;m.emissive.set('white');
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{horizon,zenith});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float domeY;').replace('#include <begin_vertex>','#include <begin_vertex>\ndomeY=position.y;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float domeY;uniform vec3 horizon,zenith;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance=mix(horizon,zenith,smoothstep(0.,68.,domeY));');
  };
  const dome=mesh(g,geo,m);dome.castShadow=dome.receiveShadow=false;
  dome.userData.colors=(low,high)=>{horizon.value.set(low);zenith.value.set(high);};
  return dome;
}
function mountains(g,inner,outer,y,colors){
  const rand=rng(912),far=new T.Group();g.add(far);
  colors.forEach((color,j)=>{const count=100,pts=[],idx=[],radius=inner+(outer-inner)*j/Math.max(1,colors.length-1);
    for(let i=0;i<=count;i++){const a=i/count*Math.PI*2,h=3+rand()*6+3*Math.sin(a*7+j);pts.push(Math.cos(a)*radius,y-20,Math.sin(a)*radius,Math.cos(a)*radius,y+h,Math.sin(a)*radius);if(i){const k=2*i;idx.push(k-2,k-1,k,k,k-1,k+1);}}
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setIndex(idx);geo.computeVertexNormals();const m=mat(color);m.side=T.DoubleSide;mesh(far,geo,m).castShadow=false;
  });return far;
}
function camp(g,radius,y=0,count=220){
  const source=PROPS.tent().children[0],m=mat('#74604c'),o=new T.InstancedMesh(source.geometry,m,count),dummy=new T.Object3D(),rand=rng(76);m.side=T.DoubleSide;
  for(let i=0;i<count;i++){const a=rand()*Math.PI*2,r=radius+rand()*22,s=.65+rand()*.45;dummy.position.set(Math.cos(a)*r,y,Math.sin(a)*r);dummy.rotation.y=rand()*Math.PI;dummy.scale.set(s,s,s);dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix);}
  o.castShadow=o.receiveShadow=true;g.add(o);source.material.dispose();return o;
}
function people(g,area){
  const count=160,parts=[
    [new T.CylinderGeometry(.19,.29,1.27,7),[0,.635,0],false],
    [new T.IcosahedronGeometry(.135,1),[0,1.43,0],true],
    [new T.CylinderGeometry(.12,.18,.35,7),[0,1.31,-.035],false]
  ],colors=['#81664c','#a58a69','#bcaa89','#625143','#907355'],rand=rng(29),dummy=new T.Object3D();
  const samples=[];for(let attempt=0;samples.length<count && attempt<20000;attempt++){const a=rand(),b=rand(),c=rand();let x,z,face;if(area==='gate'){x=23+a*13;z=(b-.5)*21;face=-Math.PI/2;}else if(area==='court'){x=-19+a*40;z=(b<.5?-1:1)*(7.4+c*2.8);face=z>0?Math.PI:0;}else{x=10+a*10;z=(b<.5?-1:1)*(1.4+c*8.4);face=-Math.PI/2;}if(samples.every(([u,v])=>Math.hypot(x-u,z-v)>.66))samples.push([x,z,face]);}
  const meshes=parts.map(([geo])=>{const o=new T.InstancedMesh(geo,mat('white'),count);o.castShadow=o.receiveShadow=true;o.setColorAt(0,new T.Color());o.count=0;o.frustumCulled=false;g.add(o);return o;});
  return (area,p)=>{const n=Math.round(T.MathUtils.clamp(p,0,1)*samples.length);meshes.forEach((o,j)=>{o.count=n;for(let i=0;i<n;i++){const [x,z,face]=samples[i];const s=[.91,1,1.09][i%3],pos=parts[j][1];dummy.position.set(x+Math.sin(face)*pos[2]*s,pos[1]*s,z+Math.cos(face)*pos[2]*s);dummy.rotation.y=face;dummy.scale.setScalar(s);dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix);o.setColorAt(i,new T.Color(parts[j][2]?'#a68565':colors[i%5]));}o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true;});};
}
function pleats(o,kind){
  o.traverse(m=>{if(!m.isMesh)return;const geo=m.geometry.clone(),p=geo.attributes.position,uv=geo.attributes.uv;
    for(let i=0;i<p.count;i++){const y=p.getY(i),z=p.getZ(i);if(kind==='veil'){p.setX(i,p.getX(i)+.035*Math.sin(z*8));if(uv)uv.setXY(i,(z+5)*.444/1.48,y*.444/2.07);}else p.setX(i,p.getX(i)+.026*Math.sin(z*9));}
    p.needsUpdate=true;if(uv)uv.needsUpdate=true;geo.computeVertexNormals();m.geometry=geo;
  });
}
export async function loadSet(name,{base='./',look,renderer}){
  const group=new T.Group(),nodes={};
  if(name==='shop'){
nodes.ground=ground(group,paint(mat('#cdb893'),'diffuseColor.rgb*=.80+.26*fbm(p*2.2)+.10*vn(p*34.);'),120);
    const table=new T.Group();group.add(table);nodes.table=table;const wood=look('wood'),old=paint(mat('#b08a62',0,.9),'float w=vn(vec3(p.x*2.2,p.y*46.,p.z*46.)),w2=vn(vec3(p.x*7.,p.y*150.,p.z*150.));diffuseColor.rgb*=.66+.42*w+.18*w2;diffuseColor.rgb*=1.-.35*smoothstep(.025,.0,abs(fract(p.z*4.44+.5)-.5)*.225);');
    box(table,old,2.2,.085,.9,0,.7575,0);
    for(const x of [-.95,.95])for(const z of [-.34,.34])box(table,wood,.105,.72,.105,x,.36,z);
    box(table,old,1.9,.12,.07,0,.66,-.33);
    const rail=new T.Group();group.add(rail);nodes.rail=rail;rail.position.set(-1.35,0,-.7);
    for(const x of [-.6,.6])box(rail,wood,.055,1.5,.055,x,.75,0);
    box(rail,wood,1.2,.055,.055,0,1.47,0);
// 在帳棚底下做工：頭上是羊毛織的棚布，外面看得到營地和山
    const hair=paint(mat('#4a3a2e',0,1),'float w=vn(vec3(p.x*9.,p.y*150.,p.z*9.));diffuseColor.rgb*=.62+.62*w;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.27,.20),step(.93,fract(p.x*.72))*.55);');hair.side=T.DoubleSide;
    const roof=new T.PlaneGeometry(8.4,4.6,84,46),q=roof.attributes.position,uvw=(x)=>Math.abs(((x+4.2)%2.8)/2.8-.5)*2;
    for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i);q.setZ(i,-.20*(1-uvw(x)**2)*(.5+.5*Math.cos(y*1.2))+.012*Math.sin(x*14+y*5));}roof.computeVertexNormals();
    const top=mesh(group,roof,hair,0,2.66,-.75);top.rotation.x=-Math.PI/2+.05;top.castShadow=false;nodes.roof=top;
    const poles=new T.Group();group.add(poles);nodes.poles=poles;
    for(const x of [-4.1,-1.4,1.4,4.1])for(const z of [-2.95,1.45]){const o=mesh(poles,new T.CylinderGeometry(.035,.045,2.72,12),wood,x,1.36,z);o.rotation.z=.012*Math.sin(x*3+z);const far=z<0?-1:1,r=mesh(poles,new T.CylinderGeometry(.007,.007,2.95,5),wood,x,1.32,z+far*.62);r.rotation.x=far*-.43;o.castShadow=r.castShadow=false;}
    // 後面掛一塊布擋風，右邊留空看得到外面
    const geo=new T.PlaneGeometry(3.6,2.35,90,20),p=geo.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,.035*Math.sin(p.getX(i)*9)+.018*Math.sin(p.getX(i)*23+p.getY(i)));geo.computeVertexNormals();
    const back=look('linen2');back.color.set('#a58d6b');nodes.back=mesh(group,geo,back,-2.7,1.42,-2.9);
    const clutter=new T.Group();group.add(clutter);nodes.clutter=clutter;
    const put=(name,x,z,turn=0,k=1,y=0)=>{const o=PROPS[name](look,base);o.position.set(x,y,z);o.rotation.y=turn;o.scale.setScalar(k);clutter.add(o);return o;};
    put('jar',-2.05,-2.3);put('jar',-2.5,-2.05,1,.8);put('basket',-1.62,-2.15,0,1.15);put('basket',1.75,-2.35,.4,1.2);put('basket',2.2,-2.2,.9,.95);put('jar',3.55,-2.2,.3,1.1);
    put('bolt',-.62,-2.35,.2);put('bolt',-.55,-2.22,-.05);put('bolt',-.6,-2.3,.1,1,.13);
    ['#27367f','#5b2a6b','#8e2020','#8e2020','#27367f','#e2d6bb'].forEach((c,i)=>{const h=PROPS.skein();h.userData.color(c);h.position.set(-.5+i*.2,1.27,0);h.rotation.set(0,i,Math.PI/2,'YXZ');h.scale.setScalar(1.3);h.traverse(o=>{o.castShadow=false;});rail.add(h);});
    nodes.sky=sky(group,'#e2cda9','#8fb0cf');nodes.camp=camp(group,17,0,170);nodes.far=mountains(group,55,112,-4,['#b39a80','#c2ad94','#d0c0aa']);
  }else if(name==='plain'){
    const m=mat('#3b2b20');m.transparent=true;m.depthWrite=false;
    m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vSpot;').replace('#include <begin_vertex>','#include <begin_vertex>\nvSpot=position.xy;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vSpot;').replace('#include <alphatest_fragment>','diffuseColor.a *= 1.0-smoothstep(1.2,3.8,length(vSpot));\n#include <alphatest_fragment>');};
    nodes.ground=ground(group,m,8);
  }else if(name==='hor'){
    nodes.sky=sky(group,'#d79b73','#555577');
    const rock=paint(mat('#987b60'),'diffuseColor.rgb*=.66+.58*fbm(p*5.);');
    const geo=new T.CylinderGeometry(2.8,1.85,1.5,32,2);const p=geo.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);if(p.getY(i)<.7){p.setX(i,x*(1+.09*Math.sin(z*5)));p.setZ(i,z*(1+.11*Math.cos(x*5)));}}geo.computeVertexNormals();
    nodes.ground=mesh(group,geo,rock,0,-.75,0);
    const rand=rng();for(let i=0;i<28;i++){const a=rand()*Math.PI*2,r=2.5+rand()*.8,s=.14+rand()*.4;const o=mesh(group,new T.DodecahedronGeometry(s,0),rock,Math.cos(a)*r,-.12-rand()*.22,Math.sin(a)*r);o.scale.y=.65+rand()*.8;o.rotation.set(rand(),rand(),rand());}
    nodes.far=mountains(group,25,105,-15,['#886e63','#a1857c','#b39791','#c7a89b']);camp(nodes.far,61,-11,110);
  }else if(name==='court'){
    const {scene:root}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(base+'models/courtyard.glb');root.scale.setScalar(.444);group.add(root);
    const metals={gold:mat('#e5b752',.86,.34),bronze:mat('#ae774b',.75,.42),bronze_dark:mat('#745037',.65,.55),silver:mat('#d0c6b0',.75,.38),seam:mat('#947034',.7,.5),acacia:look('wood'),linen:look('linen'),ramskin:mat('#89533b'),covering:mat('#655447'),tent_floor:mat('#a78c6f'),ash:mat('#83796e'),bread:mat('#c2a06b'),water:mat('#809fa4',.25,.22)};
    const screen=paint(look('linen'),'float stripe=mod(floor(p.z*1.8),3.);vec3 c=stripe<1.?vec3(.16,.24,.52):stripe<2.?vec3(.38,.16,.41):vec3(.55,.15,.13);diffuseColor.rgb=mix(diffuseColor.rgb,c,.65);');
    const veil=mat('white');veil.side=T.DoubleSide;const tex=await new T.TextureLoader().loadAsync(base+'tex/veil.webp');tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=8;veil.map=tex;
    // 洗濯盆的面在原模型裡內外相反：外側看得穿，底面又和地面貼在同一個高度，兩樣加起來就會閃
    root.getObjectByName('laver').traverse(m=>{if(!m.isMesh)return;const g=m.geometry=m.geometry.clone(),ix=g.index,n=g.attributes.normal;for(let i=0;i<ix.count;i+=3){const k=ix.getX(i);ix.setX(i,ix.getX(i+1));ix.setX(i+1,k);}for(let i=0;i<n.count;i++)n.setXYZ(i,-n.getX(i),-n.getY(i),-n.getZ(i));});
    for(const o of root.children){nodes[o.name]=o;o.traverse(m=>{if(!m.isMesh)return;const old=m.material.name;m.material=old==='veil_weave'?veil:old==='gate_weave'?screen:metals[old]??mat('#a78969');m.castShadow=m.receiveShadow=true;});if(['veil','gate_screen','tent_door_screen'].includes(o.name))pleats(o,o.name);}
    nodes.ground=ground(group,paint(mat('#c1a17a'),'diffuseColor.rgb*=.85+.2*fbm(p*1.8)+.08*vn(p*28.);'),80);
    const outer=ground(group,nodes.ground.material,220);outer.position.y=-.015;nodes.sky=sky(group,'#c5af93','#7698bd');nodes.camp=camp(group,30);
    mountains(group,55,115,-3,['#b19b86','#bcb1a3','#c9bcb0']);
    const sun=mesh(group,new T.SphereGeometry(2.4,24,12),mat('#ffca73')),moon=mesh(group,new T.SphereGeometry(1.7,24,12),mat('#d9dfec'));
    for(const o of [sun,moon]){o.material.emissive.copy(o.material.color);o.material.emissiveIntensity=2;o.material.fog=false;o.castShadow=o.receiveShadow=false;}
    const crowds=Object.fromEntries(['door','court','gate'].map(area=>[area,people(group,area)]));
    const day=k=>{const a=(k-.25)*2*Math.PI,h=Math.sin(a),light=T.MathUtils.smoothstep(h,-.23,.45),twilight=Math.exp(-((h/.26)**2));
      const low=new T.Color('#252b46').lerp(new T.Color('#c5af93'),light).lerp(new T.Color('#d88c5c'),twilight*.8),high=new T.Color('#09152d').lerp(new T.Color('#7698bd'),light);nodes.sky.userData.colors(low,high);
      sun.position.set(90*Math.cos(a),90*h,0);moon.position.copy(sun.position).negate();sun.visible=h>-.05;moon.visible=h<.05;
    };day(.5);
    let called=false, explicit=false; nodes.sky.onBeforeRender=(r,scene)=>{if(!explicit && scene.background?.isColor){const low=scene.background;const high=low.clone().lerp(new T.Color('#567ba7'),.38);nodes.sky.userData.colors(low,high);sun.visible=moon.visible=false;}}; return {group,nodes,crowd:(area,p)=>crowds[area]?.(area,p),sun:k=>{called=true;explicit=true;day(k);},update(){explicit=called;called=false;return false;}};
  }else throw new Error('未知場景 '+name);
  return {group,nodes};
}





