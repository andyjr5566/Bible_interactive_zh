import * as T from 'three';
const clamp=T.MathUtils.clamp;
const V=a=>new T.Vector3(...a);
function random(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;}
function seed(id){return [...String(id)].reduce((h,c)=>Math.imul(h,31)+c.charCodeAt(0)|0,123);}
function softTexture(){
  const size=64,pixels=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){const r=Math.hypot((x+.5)/size*2-1,(y+.5)/size*2-1),a=Math.max(0,1-r*r);pixels.set([255,255,255,Math.round(255*a**3)],(y*size+x)*4);}
  const t=new T.DataTexture(pixels,size,size);t.needsUpdate=true;t.minFilter=T.LinearFilter;t.magFilter=T.LinearFilter;return t;
}
export function createFx(scene){
  const root=new T.Group();scene.add(root);const entries=new Map(),texture=softTexture(),sphere=new T.SphereGeometry(1,8,6),quad=new T.PlaneGeometry(1,1),cylinder=new T.CylinderGeometry(1,1,1,8),dummy=new T.Object3D();
  const flameGeo=new T.LatheGeometry([[0,0],[.27,.08],[.34,.28],[.24,.53],[.12,.76],[0,1]].map(p=>new T.Vector2(...p)),12);
  const lights=Array.from({length:4},()=>{const o=new T.PointLight('#ffb45b',0,3,2);root.add(o);return o;});
  let active=new Set();
  function get(type,id,make){
    const k=type+':'+id;active.add(k);
    if(!entries.has(k)){const o=make();root.add(o);entries.set(k,o);}
    return entries.get(k);
  }
  const material=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.42,...extra});
  function instanced(geo,m,count){const o=new T.InstancedMesh(geo,m,count);o.frustumCulled=false;o.castShadow=o.receiveShadow=true;return o;}
  function flame(id,at,size=.1,opts={}){
    const o=get('flame',id,()=>{const g=new T.Group();
      for(const [x,z,k] of size>.2?[[0,0,1],[.34,.1,.7],[-.3,.16,.78],[.1,-.34,.62],[-.16,-.26,.84]]:[[0,0,1]])for(const [col,s] of [['#d9480a',1],['#ffb23c',.6]]){const m=material('#000',{emissive:col,emissiveIntensity:1,transparent:true,opacity:s===1?.82:1});const f=new T.Mesh(flameGeo,m);f.position.set(x,0,z);f.scale.set(s*k,s*k*1.25,s*k);g.add(f);}return g;});
    o.position.copy(V(at));o.userData.size=size;o.userData.light=opts.light??size*7;o.userData.lift=opts.lift??0;o.userData.phase=seed(id)*.0001;
  }
  function smoke(id,at,amount,opts={}){
    const o=get('smoke',id,()=>{const m=material('#c2b6a4',{map:texture,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,opacity:.32,roughness:1});const o=instanced(quad,m,72);o.castShadow=false;return o;});
    o.userData={at,amount:clamp(amount,0,1),spread:opts.spread??.55,height:opts.height??1.3,phase:seed(id)};o.material.color.set(opts.color??'#bcb7af');o.material.opacity=opts.opacity??.32;
  }
  function drops(id,from,to,p,opts={}){
    const n=Math.min(256,Math.max(0,Math.floor(opts.n??12))),o=get('drops',id,()=>instanced(sphere,material('#702621'),256));o.count=n;o.material.color.set(opts.color??'#82402c');
    const rand=random(seed(id)),a=V(from),b=V(to);for(let i=0;i<n;i++){const delay=rand()*.32,q=clamp((p-delay)/(1-delay),0,1),angle=rand()*Math.PI*2,r=Math.sqrt(rand())*.12;dummy.position.copy(a).lerp(b,q);dummy.position.x+=Math.cos(angle)*r*q;dummy.position.z+=Math.sin(angle)*r*q;dummy.position.y+=4*q*(1-q)*(.12+rand()*.18);dummy.scale.setScalar(p>=delay?.004+rand()*.004:0);dummy.rotation.set(0,0,0);dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix);}o.instanceMatrix.needsUpdate=true;
  }
  function stream(id,from,to,p,opts={}){
    const o=get('stream',id,()=>instanced(cylinder,material('#a8c2d0',{transparent:true,opacity:.85}),24));o.material.color.set(opts.color??'#b7cbd3');o.count=24;
    const a=V(from),b=V(to),start=clamp(p-1,0,1),end=clamp(p,0,1),r=opts.r??.009;
    const point=q=>{const v=a.clone().lerp(b,q);v.y+=(opts.arc??.12)*Math.sin(q*Math.PI);return v;};
    for(let i=0;i<24;i++){const u=point(T.MathUtils.lerp(start,end,i/24)),v=point(T.MathUtils.lerp(start,end,(i+1)/24)),d=v.clone().sub(u);dummy.position.copy(u).add(v).multiplyScalar(.5);dummy.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize());dummy.scale.set(r,d.length()*1.07,r);dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix);}o.instanceMatrix.needsUpdate=true;o.visible=end>start;
  }
  function end(clock,camera){
    let moving=false,lightIndex=0;for(const l of lights)l.intensity=0;
    for(const [key,o] of entries){if(!active.has(key)){o.visible=false;continue;}if(!key.startsWith('stream:'))o.visible=true;
      if(key.startsWith('flame:')){const {size,phase,light,lift}=o.userData;moving=true;const t=clock*9+phase,f=1+.12*Math.sin(t)+.07*Math.sin(t*2.31);o.scale.set(size*f,size*f,size*f);o.rotation.z=.13*Math.sin(t*.8);if(lightIndex<4){const l=lights[lightIndex++];l.position.copy(o.position);l.position.y+=size*.5+lift;l.intensity=light*f;l.distance=Math.max(.5,light*1.15);}}
      if(key.startsWith('smoke:')){const {at,amount,spread,height,phase}=o.userData;moving ||= amount>0;o.count=Math.round(72*amount);const rand=random(phase);
        for(let i=0;i<o.count;i++){const q=(rand()+clock*.21)%1,a=rand()*Math.PI*2,r=rand()*spread*q,s=(.12+.55*q)*spread*(.75+rand()*.5);dummy.position.set(at[0]+Math.cos(a+q)*r,at[1]+q*height,at[2]+Math.sin(a+q)*r);dummy.quaternion.copy(camera.quaternion);dummy.scale.set(s,s,1);dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix);}o.instanceMatrix.needsUpdate=true;
      }
    }return moving;
  }
  return {root,begin(){active=new Set();},flame,smoke,drops,stream,end,dispose(){root.removeFromParent();root.traverse(o=>{if(o.isMesh)o.material.dispose();if(o.isInstancedMesh)o.dispose();});for(const g of [sphere,quad,cylinder,flameGeo])g.dispose();texture.dispose();entries.clear();}};
}
