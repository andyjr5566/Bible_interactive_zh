export const MAX_LAMPS = 20;

export const landVertex = /* glsl */ `
varying vec2 vUv;
varying vec3 vWorld;
void main() {
  vUv = uv;
  vWorld = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

/** 夜裡的地形：冷的月光打出山形，燈和支派的光疊在上面。 */
export const landFragment = /* glsl */ `
precision highp float;
#define MAX_LAMPS ${MAX_LAMPS}
varying vec2 vUv;
varying vec3 vWorld;
uniform sampler2D uSlopeX, uSlopeY, uRelief, uWater, uRivers, uTribes;
uniform vec4 uLamps[MAX_LAMPS];   // x, y, z, 半徑（公里）
uniform vec4 uLampTone[MAX_LAMPS]; // rgb, 強度
uniform float uMoon;
uniform float uWhole;
uniform vec3 uBack;

void main() {
  vec2 slope = (vec2(texture2D(uSlopeX, vUv).r, texture2D(uSlopeY, vUv).r) - 0.5) * 1.2;
  float relief = texture2D(uRelief, vUv).r;
  float water = smoothstep(0.35, 0.65, texture2D(uWater, vUv).r);
  float river = texture2D(uRivers, vUv).r * (1.0 - water);
  vec3 n = normalize(vec3(-slope.x * 3.6, 1.0, slope.y * 3.6));
  n = mix(n, vec3(0.0, 1.0, 0.0), water);

  // 月光從西北來
  vec3 moon = normalize(vec3(-0.62, 0.62, -0.48));
  float lit = max(dot(n, moon), 0.0);
  float shape = smoothstep(0.12, 0.98, lit);
  float ridge = pow(shape, 2.1);
  vec3 ink = vec3(0.0055, 0.0115, 0.0150);
  vec3 stone = vec3(0.150, 0.205, 0.215);
  vec3 land = mix(ink, stone, ridge * (0.22 + 1.05 * relief));
  land *= 0.45 + 0.9 * relief;

  vec3 sea = mix(vec3(0.0022, 0.0060, 0.0095), vec3(0.0042, 0.0125, 0.0180), vUv.y);
  float shore = texture2D(uWater, vUv).r;
  shore = 1.0 - abs(shore - 0.5) * 2.0;
  vec3 color = mix(land, sea, water) * uMoon;
  color += vec3(0.10, 0.16, 0.17) * shore * 0.34 * uMoon;
  color += vec3(0.07, 0.15, 0.18) * river * 0.75 * uMoon;

  // 支派的光：紅＝響應、綠＝沒有來（冷光）、藍＝被攻打
  vec3 tribe = texture2D(uTribes, vUv).rgb;
  tribe = smoothstep(vec3(0.10), vec3(0.92), tribe + (relief - 0.5) * 0.34 * step(0.02, tribe));
  tribe.r *= 1.0 - tribe.b;
  float form = 0.13 + 1.25 * ridge * (0.30 + relief);
  vec3 warm = vec3(1.00, 0.50, 0.16);
  color += warm * tribe.r * form * 0.74 * (1.0 - water * 0.9);
  color += vec3(0.12, 0.31, 0.50) * tribe.g * form * 0.50 * (1.0 - water);
  color += vec3(1.00, 0.085, 0.035) * tribe.b * form * 0.95 * (1.0 - water);
  color += warm * river * tribe.r * 0.35;

  // 燈：真的從那個位置往外照，山坡向燈的一面會亮
  for (int i = 0; i < MAX_LAMPS; i++) {
    float power = uLampTone[i].a;
    if (power <= 0.001) continue;
    vec3 d = uLamps[i].xyz - vWorld;
    float r = uLamps[i].w;
    float k = length(d.xz) / r;
    if (k > 1.0) continue;
    float fall = 0.50 * (1.0 - k) * (1.0 - k) / (1.0 + 6.0 * k * k);
    vec3 dir = normalize(vec3(d.x, r * 0.20, d.z));
    float face = 0.22 + 1.1 * max(dot(n, dir), 0.0);
    vec3 glow = uLampTone[i].rgb * power * fall * face;
    color += glow * mix(0.55 + 0.75 * relief, 0.24, water) * 1.75;
    color += uLampTone[i].rgb * power * exp(-k * k * 260.0) * 0.12;
  }

  // 圖的邊緣沉進夜色裡
  vec2 e = min(vUv, 1.0 - vUv);
  float edge = smoothstep(0.0, 0.11, e.x) * smoothstep(0.0, 0.10, e.y);
  float far = smoothstep(0.98, 0.80, vUv.x);
  color = mix(uBack, color, edge * mix(0.35, 1.0, far));

  color = color / (1.0 + color * 0.34);
  gl_FragColor = vec4(pow(color, vec3(1.0 / 2.05)), 1.0);
}`;

export const pathVertex = /* glsl */ `
attribute vec3 aSide;
attribute float aAlong;
uniform float uWidth, uHead, uTotal, uTip;
varying float vAlong;
varying float vEdge;
void main() {
  vAlong = aAlong;
  vEdge = uv.y * 2.0 - 1.0;
  // 走到哪裡，箭頭就在哪裡：線由細變粗，最前面張開成箭頭
  float head = uHead * uTotal, tip = uTip * uWidth;
  float wide = 1.0;
  if (uTip > 0.0) {
    wide = mix(0.4, 1.0, clamp(aAlong / max(head, 0.001), 0.0, 1.0));
    float k = (aAlong - (head - tip)) / tip;
    if (k > 0.0) wide = 3.0 * clamp(1.0 - k, 0.0, 1.0);
  }
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position + aSide * uWidth * wide * vEdge, 1.0);
}`;

export const pathFragment = /* glsl */ `
precision highp float;
uniform vec3 uColor;
uniform float uHead, uTotal, uDash, uFlow, uOpacity;
varying float vAlong;
varying float vEdge;
void main() {
  float head = uHead * uTotal;
  if (vAlong > head) discard;
  float dash = uDash > 0.0 ? smoothstep(0.40, 0.52, abs(fract(vAlong / uDash) - 0.5) + 0.22) : 1.0;
  float body = 1.0 - smoothstep(0.62, 1.0, abs(vEdge));
  float tail = uFlow < 0.0 ? 1.0 : mix(0.30, 1.0, smoothstep(0.0, uTotal * 0.8, vAlong)) * (0.86 + 0.14 * sin((vAlong - uFlow) * 0.55));
  float a = body * dash * tail * uOpacity;
  if (a < 0.01) discard;
  gl_FragColor = vec4(uColor, a);
}`;
