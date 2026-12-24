// 後製：景深、光暈、暗角、底片顆粒。
import * as T from 'three';
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Post {
  constructor(r, samples) {
    this.r = r; const o = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter };
    this.a = new T.WebGLRenderTarget(4, 4, { ...o, samples }); this.a.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType); this.b = new T.WebGLRenderTarget(4, 4, o); this.c = new T.WebGLRenderTarget(4, 4, o);
    const q = new T.Mesh(new T.PlaneGeometry(2, 2)); q.frustumCulled = false; this.q = q; this.s = new T.Scene(); this.s.add(q); this.k = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); const m = (fs, u) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
    this.down = m('varying vec2 u;uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i%2,i/2)*2.-1.;c+=min(texture2D(t,u+o*px).rgb,vec3(8.));}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.95,2.2,l),1.);}', { t: { value: null }, px: { value: new T.Vector2() } });
    this.blur = m('varying vec2 u;uniform sampler2D t;uniform vec2 d;void main(){vec3 c=vec3(0.);float w=0.;for(int i=-8;i<=8;i++){float k=exp(-float(i*i)/26.);c+=texture2D(t,u+d*float(i)).rgb*k;w+=k;}gl_FragColor=vec4(c/w,1.);}', { t: { value: null }, d: { value: new T.Vector2() } });
    this.end = m(`varying vec2 u;uniform sampler2D t,dp,bl;uniform vec2 px;uniform float near,far,focus,ap,time;uniform int taps;
      float Z(vec2 p){float d=texture2D(dp,p).x;return near*far/(far-d*(far-near));}
      float coc(float z){return clamp(abs(1./focus-1./z)*ap,0.,1.);}
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){ float z=Z(u),c0=coc(z);vec3 c=texture2D(t,u).rgb;float w=1.;float R=13.*px.y*1080.*.00092593;float a0=h(gl_FragCoord.xy)*6.2831;
        for(int i=1;i<=taps;i++){float r=sqrt(float(i)/float(taps)),a=float(i)*2.39996+a0;vec2 o=vec2(cos(a)*px.x/px.y,sin(a))*r*R;float zz=Z(u+o),k=coc(zz);if(zz>z)k=min(k,c0);float q=smoothstep(r-.12,r+.12,k);c+=min(texture2D(t,u+o).rgb,vec3(6.))*q;w+=q;}
        c/=w;c+=texture2D(bl,u).rgb*.42;vec2 v=(u-.5)*vec2(1.05,.95);c*=1.-dot(v,v)*.62;
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        float L=dot(gl_FragColor.rgb,vec3(.3,.59,.11));gl_FragColor.rgb=mix(vec3(L),gl_FragColor.rgb,1.12);gl_FragColor.rgb=mix(gl_FragColor.rgb,gl_FragColor.rgb*gl_FragColor.rgb*(3.-2.*gl_FragColor.rgb),.34);gl_FragColor.rgb+=(h(gl_FragCoord.xy+fract(time)*61.)-.5)*.018; }`, { t: { value: null }, dp: { value: null }, bl: { value: null }, px: { value: new T.Vector2() }, near: { value: .1 }, far: { value: 600 }, focus: { value: 4 }, ap: { value: 1 }, time: { value: 0 }, taps: { value: 28 } }); this.end.toneMapped = true;
  }
  size(w, h) { this.a.setSize(w, h); this.b.setSize(w >> 2, h >> 2); this.c.setSize(w >> 2, h >> 2); this.w = w; this.h = h; }
  pass(m, to) { this.q.material = m; this.r.setRenderTarget(to); this.r.render(this.s, this.k); }
  // 先備好要用的著色程式。設定要和下面 render 畫主畫面時一樣，不然會白做一次，第一格還是卡住
  prepare(scene, cam) {
    const r = this.r, tm = r.toneMapping, to = r.getRenderTarget(); r.setRenderTarget(this.a); r.toneMapping = T.NoToneMapping;
    try { return r.compileAsync(scene, cam); } finally { r.toneMapping = tm; r.setRenderTarget(to); }
  }
  render(scene, cam, focus, ap, time) {
    const r = this.r, tm = r.toneMapping; r.setRenderTarget(this.a); r.toneMapping = T.NoToneMapping; r.render(scene, cam);
    this.down.uniforms.t.value = this.a.texture; this.down.uniforms.px.value.set(1 / this.w, 1 / this.h); this.pass(this.down, this.b);
    for (const k of [1, 2.2]) { this.blur.uniforms.t.value = this.b.texture; this.blur.uniforms.d.value.set(k * 4 / this.w, 0); this.pass(this.blur, this.c); this.blur.uniforms.t.value = this.c.texture; this.blur.uniforms.d.value.set(0, k * 4 / this.h); this.pass(this.blur, this.b); }
    r.toneMapping = tm; const u = this.end.uniforms; u.t.value = this.a.texture; u.dp.value = this.a.depthTexture; u.bl.value = this.b.texture; u.px.value.set(1 / this.w, 1 / this.h); u.near.value = cam.near; u.far.value = cam.far; u.focus.value = focus; u.ap.value = ap; u.time.value = time; this.pass(this.end, null);
  }
}
