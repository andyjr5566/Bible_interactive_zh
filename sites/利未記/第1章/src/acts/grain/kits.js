import { U, NOISE_GLSL } from '../../film/craft.js';
import { rnd, clamp } from '../../film/kit.js';

export function materials(T, craft, wood) {
  const metal = (colors, metalness) => {
    const m = craft('metal', colors);
    m.metalness = metalness;
    return m;
  };
  const bread = wood({ a: '#d7a15b', b: '#b87632', c: '#82522d', s: 3, ring: 3, cut: 24, chip: .2, seed: 6 });
  const bake = bread.onBeforeCompile;
  bread.onBeforeCompile = (shader) => {
    bake(shader);
    shader.fragmentShader = shader.fragmentShader.replace('diffuseColor.rgb=col;', `
      float toast = fbm(vB * 64. + vec3(3., 7., 1.));
      diffuseColor.rgb = mix(col, vec3(.10, .037, .012), smoothstep(.60, .82, toast) * .72);`);
  };
  bread.customProgramCacheKey = () => 'grain-bread';

  const flour = new T.MeshStandardMaterial({ color: '#fff1ce', roughness: .96 });
  flour.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFlour;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlour=position;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vFlour; ${NOISE_GLSL}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        float grain = fbm(vFlour*330.);
        diffuseColor.rgb *= mix(vec3(.89,.82,.69),vec3(1.05,1.03,.96),grain);
        // 凹下去的地方照不到光，挖過的痕跡才看得出來。
        diffuseColor.rgb *= mix(vec3(.50,.41,.30),vec3(1.),max(smoothstep(.112,.146,vFlour.y),1.-step(.06,vFlour.y)));
      `)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal=bumpN(-vViewPosition,normal,grain*.00017,1.);
      `)
      .replace('#include <opaque_fragment>', `outgoingLight += diffuseColor.rgb*.25;\n#include <opaque_fragment>`);
  };

  const oil = new T.MeshPhysicalMaterial({ color: '#e5ad38', roughness: .085, clearcoat: 1, clearcoatRoughness: .045,
    envMapIntensity: 2.2 });
  const soak = oil.clone();
  soak.transparent = true; soak.opacity = .94; soak.depthWrite = false;
  const liquidShader = (patch) => (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOil;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOil=position;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vOil; ${NOISE_GLSL}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        float edge = length(vOil.xz/vec2(.068,.046)) + (fbm(vOil*210.)-.5)*.18;
        ${patch ? 'diffuseColor.a *= 1.-smoothstep(.68,1.04,edge); diffuseColor.rgb *= mix(vec3(1.),vec3(.78,.64,.40),smoothstep(.58,1.,edge));' : ''}
      `)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        ${patch ? 'roughnessFactor=mix(roughnessFactor,.61,smoothstep(.66,1.,edge));' : ''}
      `)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float ripple = sin(vOil.x*106.+sin(vOil.z*74.)*.4)*.00006+fbm(vOil*150.)*.00005;
        normal=bumpN(-vViewPosition,normal,ripple,1.);
      `)
      .replace('#include <opaque_fragment>', `
        // The broad sky reflection is strongest where the oil is still pooled.
        vec3 reflected = reflect(-normalize(vViewPosition),normal);
        vec3 direction = normalize((viewMatrix*vec4(-.55,.9,-.28,0.)).xyz);
        float sheen = pow(max(0.,dot(reflected,direction)),18.);
        float fresnel = pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
        outgoingLight += vec3(1.,.82,.45)*(.09+.5*sheen+.24*fresnel)${patch ? '*(1.-smoothstep(.55,.96,edge))' : ''};
        #include <opaque_fragment>`);
  };
  oil.onBeforeCompile = liquidShader(false);
  soak.onBeforeCompile = liquidShader(true);
  oil.customProgramCacheKey = () => 'grain-pool';
  soak.customProgramCacheKey = () => 'grain-soak';
  const ember = new T.MeshStandardMaterial({ color: '#34312e', roughness: .93, emissive: '#ff6a12', emissiveIntensity: 2.7 });
  ember.onBeforeCompile = (shader) => {
    shader.uniforms.grainTime = U.time;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCoal;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCoal=position;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      uniform float grainTime; varying vec3 vCoal; ${NOISE_GLSL}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        float ash = fbm(vCoal*120.);
        float fissure = abs(vn(vCoal*88.)-.5);
        float crack = 1.-smoothstep(.012,.055,fissure);
        diffuseColor.rgb *= .55+ash*2.2;
        diffuseColor.rgb *= 1.-crack*.68;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float pulse = .75+.25*sin(grainTime*3.1+vCoal.x*35.+vCoal.z*41.);
        float hot = crack*smoothstep(.35,.62,fbm(vCoal*31.));
        totalEmissiveRadiance *= pulse*hot;`);
  };
  return {
    g_flour: flour,
    g_oil: oil, g_soak: soak,
    g_resin: new T.MeshPhysicalMaterial({ color: '#edc27a', roughness: .27, clearcoat: .6, transparent: true, opacity: .91, emissive: '#a66424', emissiveIntensity: .12 }),
    g_salt: metal({ a: '#e9e6dc', b: '#fffdf2', c: '#c5c4bd' }, 0),
    g_honey: new T.MeshPhysicalMaterial({ color: '#8c3b0a', roughness: .09, clearcoat: 1, clearcoatRoughness: .06 }),
    g_mud: metal({ a: '#8b593b', b: '#a8784d', c: '#674631' }, 0),
    g_ember: ember,
    g_bread: bread,
    g_iron: metal({ a: '#343537', b: '#585654', c: '#242729' }, .55),
    g_ear: new T.MeshStandardMaterial({ color: '#eace85', roughness: .73, side: T.DoubleSide, emissive: '#c29244', emissiveIntensity: .16 }),
    g_stalk: new T.MeshStandardMaterial({ color: '#dfbe70', roughness: .76, side: T.DoubleSide, emissive: '#a67b35', emissiveIntensity: .12 }),
  };
}

/** 一叢八株，穗身連成兩排，薄芒與葉片由窄三角片構成。 */
function barleyClump(T, fine) {
  const positions = [], colors = [], normals = [], detail = [];
  const stem = new T.Color('#b58b49'), leaf = new T.Color('#d7b36a');
  const husk = new T.Color('#fff0be'), awn = new T.Color('#fff8de');
  const tri = (a, b, c, tone, smooth, uv) => {
    const face = new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a)).cross(new T.Vector3().fromArray(c).sub(new T.Vector3().fromArray(a))).normalize();
    for (const [j, p] of [a, b, c].entries()) {
      normals.push(...(smooth?.[j] ?? face.toArray()));
      positions.push(...p);
      colors.push(tone.r, tone.g, tone.b);
      detail.push(...(uv?.[j] ?? [-1,0]));
    }
  };
  for (let i = 0; i < 8; i++) {
    const a = i * 2.39996, r = Math.sqrt((i + .5) / 8) * .28;
    const x = r * Math.cos(a), z = r * Math.sin(a);
    const h = .66 + rnd(i, 40) * .24, angle = rnd(i, 42) * Math.PI * 2;
    const u = Math.cos(angle), v = Math.sin(angle);
    const p = (y, w = 0, across = 0) => {
      const bend = y * y * (.045 + .09 * rnd(i, 44)) + Math.max(0, y - h) ** 2 * 2.4;
      return [x + u * (bend + w) - v * across, y, z + v * (bend + w) + u * across];
    };
    // 細長的葉：先往上，再彎下來，寬不到一公分。
    const blade = (y, len, dir, w) => {
      const c = Math.cos(dir), s = Math.sin(dir), at = (k, e) => {
        const o = len * k, up = len * (.95 * k - 1.05 * k * k), half = e * w * (k < .3 ? .7 + k : 1.15 * (1 - k) / .8);
        return p(y + up, o * c - half * s, o * s + half * c);
      };
      for (let k = 0; k < 4; k++) {
        const a = k / 4, b = (k + 1) / 4;
        tri(at(a, -1), at(a, 1), at(b, 1), leaf); if (k < 3) tri(at(a, -1), at(b, 1), at(b, -1), leaf);
      }
    };
    // 彎稈上窄下粗，細版有兩個交叉面。
    const stalk = (side) => {
      const s = (y, w) => side ? p(y, w) : p(y, 0, w);
      const low = s(0, -.005), high = s(0, .005);
      const a = s(h * .58, -.0035), b = s(h * .58, .0035), tip = p(h);
      tri(low, high, b, stem); tri(low, b, a, stem); tri(a, b, tip, leaf);
    };
    if (fine) { stalk(false); stalk(true); }
    else {
      tri(p(0,0,-.006),p(0,0,.006),p(h),stem);
      tri(p(0,-.006),p(0,.006),p(h),stem);
    }
    for (const direction of [-1, 1]) {
      const y = h * (.30 + (direction + 1) * .17);
      if (fine) blade(y, .26 + .08 * rnd(i, 50 + direction), (direction > 0 ? 0 : Math.PI) + rnd(i, 54) * .9, .006);
      else tri(p(y), p(y + .13, direction * .095, .022), p(y + .11, direction * .27), leaf);
    }
    // 穗子的輪廓沿長軸彎曲，近處的兩排穀粒仍然貼緊。
    const top = h + .13, width = fine ? .013 : .021;
    if (fine) {
      // 兩圈扁橢圓截面，用連續法線保留圓潤的穀粒輪廓。
      const count = 5, low = [], high = [], n = [];
      for (let j = 0; j < count; j++) {
        const phi = j * Math.PI * 2 / count, c = Math.cos(phi), s = Math.sin(phi);
        low.push(p(h + .025, c * width * .60, s * width));
        high.push(p(top - .022, c * width * .44, s * width * .77));
        n.push(new T.Vector3(u*c-v*s, .08, v*c+u*s).normalize().toArray());
      }
      for (let j = 0; j < count; j++) {
        const k = (j+1)%count;
        const a=j/count,b=(j+1)/count;
        tri(p(h), low[j], low[k], husk, [[0,-1,0],n[j],n[k]], [[0,a],[.20,a],[.20,b]]);
        tri(low[j],high[k],low[k],husk,[n[j],n[k],n[k]],[[.20,a],[.82,b],[.20,b]]);
        tri(low[j],high[j],high[k],husk,[n[j],n[j],n[k]],[[.20,a],[.82,a],[.82,b]]);
        tri(high[j],p(top),high[k],husk,[n[j],[0,1,0],n[k]],[[.82,a],[1,a],[.82,b]]);
      }
    } else {
      for (const side of [false, true]) {
        const s = (y, w) => side ? p(y, w * .52) : p(y, 0, w);
        const a = s(h, 0), b = s(h + .052, -width), c = s(h + .052, width);
        tri(a, b, c, husk); tri(b,p(top),c,husk);
      }
    }
    // 一片向外垂下的低葉，填滿田間植株的空隙。
    if (fine) { blade(h * .24, .30, 1.6 + rnd(i, 56), .006); blade(h * .12, .24, 4.4 + rnd(i, 57), .006); }
    else tri(p(h*.27), p(h*.42,-.02,.13), p(h*.36,.035,.30), leaf);
    const n = fine ? 10 : 6;
    for (let j = 0; j < n; j++) {
      const side = j % 2 ? -1 : 1, y = h + .018 + Math.floor(j / 2) / (n / 2) * .112;
      const spread = side * (.027 + rnd(i, j + 70) * .039);
      const length = .13 + rnd(i, j + 80) * .050;
      tri(p(y, 0, side * width * .72), p(y, .004, side * width * .72 + .0025),
        p(y + length, .035, spread), awn);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
  geo.setAttribute('grainDetail', new T.Float32BufferAttribute(detail, 2));
  return geo;
}

function addField(W, scene, { T, craft }) {
  let field, wind, sway;
  // 與院外原本的地勢相接，田土比地面略高。
  const height = (x, z) => {
    const d = Math.max(0, Math.hypot(x + 8, z * 1.3) - 60);
    return .036 + .012 * Math.sin(x * 1.1) * Math.sin(z * 1.4 + 1) + Math.min(1, d / 160) * (Math.sin(x * .021 + 2) * Math.cos(z * .017) * 9 + 3);
  };
  function create() {
    const mobile = Math.min(innerWidth, innerHeight) < 600;
    field = new T.Group();
    scene.add(field);
    const soil = new T.PlaneGeometry(46, 30, 46, 30);
    soil.rotateX(-Math.PI / 2);
    const positions = soil.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i) + 60, z = positions.getZ(i);
      positions.setXYZ(i, x, height(x, z), z);
    }
    soil.computeVertexNormals();
    const wet = craft('metal', { a: '#70502d', b: '#956e3b', c: '#543a1c', env: .35 });
    wet.metalness = 0;
    const soilShader = wet.onBeforeCompile;
    wet.onBeforeCompile = (shader) => {
      soilShader(shader);
      shader.fragmentShader = shader.fragmentShader.replace('clamp(rough,.06,1.)', '(.74 + .2 * rough)')
        .replace('diffuseColor.rgb=col;', `
          float verge = smoothstep(.38,.78,abs(vB.z)+.12*fbm(vB*5.));
          vec3 stubble = mix(vec3(.46,.26,.082),vec3(.66,.43,.16),fbm(vB*18.));
          diffuseColor.rgb=mix(col,stubble,verge);
        `);
    };
    wet.customProgramCacheKey = () => 'grain-soil';
    const plot = new T.Mesh(soil, wet);
    plot.receiveShadow = true;
    field.add(plot);

    wind = { value: 1 }; sway = { value: 1 };
    const material = new T.MeshStandardMaterial({ color: '#ffffff', roughness: .83, vertexColors: true, side: T.DoubleSide });
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { grainTime: U.time, grainWind: wind, grainSway: sway, grainSun: U.sunDir });
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float grainTime, grainWind, grainSway; varying float vHeight; varying vec3 vField; varying vec2 vGrain; attribute vec2 grainDetail;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vec3 base = instanceMatrix[3].xyz;
          float h = clamp(position.y,0.,1.);
          float wave = sin(base.x*.63+base.z*.37-grainTime*1.9*grainWind);
          float ripple = sin(base.x*1.7-base.z*1.2-grainTime*2.7*grainWind);
          vec3 dir = vec3(1.,0.,.35);
          vec2 localDir = vec2(dot(normalize(instanceMatrix[0].xyz),dir),dot(normalize(instanceMatrix[2].xyz),dir));
          transformed.xz += localDir*h*h*grainSway*(.08+wave*.105+ripple*.035);
          vHeight = h; vGrain=grainDetail;
          vField = (modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;`);
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 grainSun; varying float vHeight; varying vec3 vField; varying vec2 vGrain;')
        .replace('#include <opaque_fragment>', `
          float through = pow(max(0.,dot(normalize(vField-cameraPosition),normalize(grainSun))),2.);
          float crown = smoothstep(.35,.96,vHeight);
          float rim = pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
          vec3 warm = diffuseColor.rgb * vec3(1.4,1.16,.79);
          outgoingLight = mix(outgoingLight,warm,.30+.22*crown);
          outgoingLight += warm*(.16+.72*through+.27*rim)*crown;
          outgoingLight *= mix(.71,1.,smoothstep(.04,.8,vHeight));
          // 避免低角度鏡頭貼到一片葉子時，整張畫面被一株遮住。
          float proximity = distance(vField,cameraPosition);
          if (proximity < .24) discard;
          #include <opaque_fragment>`)
        .replace('#include <fog_fragment>', `#include <fog_fragment>
          #ifdef USE_FOG
            gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, .97*smoothstep(16.,39.,vFogDepth));
          #endif`);
    };
    const dummy = new T.Object3D(), color = new T.Color(), gold = new T.Color('#f0cf86');
    // 走道兩邊的細叢密栽，遠處改用較寬的簡化叢。田邊留自然的高低起伏。
    for (const fine of [true, false]) {
      const step = fine ? (mobile ? .82 : .50) : (mobile ? 1.14 : .72);
      const minZ = fine ? .77 : 3.5, maxZ = fine ? 3.5 : 15;
      const nx = Math.ceil(46 / step), nz = Math.ceil((maxZ - minZ) / step);
      const placements = [];
      for (const side of [-1, 1]) for (let ix = 0; ix < nx; ix++) for (let iz = 0; iz < nz; iz++) {
        const i = ix * 100 + iz + (side === 1 ? 100000 : 0);
        const x = 37 + (ix + .18 + .64*rnd(i, 1)) * 46 / nx;
        const z = side * (minZ + (iz + .18 + .64*rnd(i, 2)) * (maxZ-minZ) / nz);
        const edge = Math.min(x-37,83-x,15-Math.abs(z));
        const fade = Math.max(0, Math.min(1, edge / 3 + .22*Math.sin(x*1.3+z*.9)));
        if (rnd(i, 15) > .3 + .7*fade) continue;
        placements.push({ x, z, i, fade });
      }
      const geo = barleyClump(T, fine);
      const mesh = new T.InstancedMesh(geo, material, placements.length);
      mesh.name = fine ? 'barley-near' : 'barley-far';
      placements.forEach(({ x, z, i, fade }, j) => {
        dummy.position.set(x, height(x,z)-.004, z);
        dummy.rotation.set(0, rnd(i,3)*Math.PI*2, 0);
        const width = (fine ? (mobile ? 1.45 : 1.12) : (mobile ? 2.25 : 1.52)) * (.9+.2*rnd(i,4));
        dummy.scale.set(width, (.83+.32*rnd(i,5))*(.68+.32*fade), width);
        dummy.updateMatrix(); mesh.setMatrixAt(j,dummy.matrix);
        color.set('#d9b05a').lerp(gold,rnd(i,6));
        mesh.setColorAt(j,color);
      });
      mesh.computeBoundingBox(); mesh.boundingBox.expandByScalar(.5);
      mesh.computeBoundingSphere(); mesh.boundingSphere.radius += .5;
      field.add(mesh);
    }
  }
  // wind 是風波移動速度，sway 是穗子擺動幅度。每格要用時呼叫。
  W.field = ({ wind: speed = 1, sway: strength = 1 } = {}) => {
    if (!field) create();
    wind.value = speed; sway.value = strength;
    field.visible = true;
    return field;
  };
  W.onReset(() => { if (field) field.visible = false; });
}
function addBowl(W, source, scene, { T, V }) {
  const ray = new T.Raycaster(), down = V(0, -1, 0);
  source.updateMatrixWorld(true);
  const surface = [W.part(source, 'flourbowl_f'), W.part(source, 'flourbowl_d')];
  // 固定的位置取兩種麵面的實際高度，挖掉一把之後仍然貼合。
  const point = (x, z, dent) => {
    ray.set(V(x, .5, z), down);
    return ray.intersectObject(surface[dent], true)[0]?.point ?? V(x, .12, z);
  };
  const tears = Array.from({ length: 6 }, (_, i) => {
    const angle = i * Math.PI / 3 + (rnd(i, 11) - .5) * .4;
    const r = .087 + rnd(i, 12) * .044;
    return [0, 1].map((dent) => point(r * Math.cos(angle), r * Math.sin(angle), dent));
  });
  const grainCount = 85;
  const crystals = Array.from({ length: grainCount }, (_, i) => {
    const angle = rnd(i, 21) * Math.PI * 2, r = Math.sqrt(rnd(i, 22)) * .157;
    return [0, 1].map((dent) => point(r * Math.cos(angle), r * Math.sin(angle), dent));
  });
  const salts = new Map(), saltGeo = new T.IcosahedronGeometry(.0018, 0);
  const saltMat = new T.MeshStandardMaterial({ color: '#fffef6', roughness: .45 });
  const dummy = new T.Object3D();
  W.onReset(() => { for (const mesh of salts.values()) mesh.visible = false; });
  // at 是盆底世界座標，tear(j) 是第 j 粒乳香底部的世界座標（0～5）。
  W.bowl = ({ at = V(0, 0, 0), yaw = 0, oil = 1, dent = 0, tears: n = 6, salt = 1, i = 0 } = {}) => {
    const o = W.prop('flourbowl', i), d = dent ? 1 : 0;
    o.position.copy(at.isVector3 ? at : V(...at));
    o.rotation.y = yaw;
    W.part(o, 'flourbowl_f').visible = !d;
    W.part(o, 'flourbowl_d').visible = !!d;
    const patch = W.part(o, 'flourbowl_o'), k = Math.sqrt(clamp(oil));
    patch.visible = k > 0;
    patch.scale.set(k, k, k);
    o.updateMatrixWorld(true);
    const tear = (j) => o.localToWorld(tears[j][d].clone());
    for (let j = 0; j < 6; j++) {
      const resin = W.prop(['tear', 'tearb', 'tearc'][j % 3], i * 6 + j);
      resin.visible = j < n;
      resin.position.copy(tear(j)); resin.rotation.y = yaw + rnd(j, 31) * Math.PI * 2;
    }
    if (!salts.has(i)) {
      const mesh = new T.InstancedMesh(saltGeo, saltMat, grainCount);
      mesh.frustumCulled = false;
      scene.add(mesh); salts.set(i, mesh);
    }
    const mesh = salts.get(i);
    mesh.visible = salt > 0;
    mesh.count = Math.round(clamp(salt) * grainCount);
    for (let j = 0; j < mesh.count; j++) {
      dummy.position.copy(crystals[j][d]); dummy.position.y += .001;
      dummy.rotation.set(rnd(j, 25) * 6, rnd(j, 26) * 6, rnd(j, 27) * 6);
      dummy.scale.setScalar(.48 + rnd(j, 28) * .75);
      dummy.updateMatrix(); mesh.setMatrixAt(j, dummy.matrix);
    }
    mesh.matrix.copy(o.matrixWorld); mesh.matrixAutoUpdate = false; mesh.matrixWorldNeedsUpdate = true;
    mesh.instanceMatrix.needsUpdate = true;
    return { o, tear };
  };
}

export const grain = {
  files: ['grain'],
  build(W, g, api) {
    const { T, craft, wood, addProps } = api, scene = W.world.set.parent;
    const mats = materials(T, craft, wood);
    addProps(g.grain, mats);
    g.grain.scene.traverse((mesh) => {
      if (!mesh.isMesh) return;
      if (mesh.name === 'flourbowl_o') mesh.material = mats.g_soak;
      if (mesh.material === mats.g_oil || mesh.material === mats.g_soak) mesh.castShadow = false;
      if (mesh.material === mats.g_flour) mesh.receiveShadow = false;
    });
    const Puffs = W.fx.water.constructor;
    const fx = (n, color, lit, opacity, round = true) => {
      const p = new Puffs(n, () => [0, -9, 0, 0, 0, 0], { color, lit, opacity, round, order: 7 });
      p.mesh.visible = false; scene.add(p.mesh);
      return p;
    };
    Object.assign(W.fx, {
      flour: fx(100, '#ddd1b8', '#fff8e6', .48),
      salt: fx(65, '#e1e3de', '#ffffff', .95),
      oil: fx(100, '#be7e22', '#ffe29a', .95),
      scent: fx(55, '#d7d4cb', '#fffef6', .38, false),
    });
    addField(W, scene, api);
    addBowl(W, g.grain.scene.getObjectByName('flourbowl'), scene, api);
  },
};
