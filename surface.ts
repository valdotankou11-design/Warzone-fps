// Matériaux du décor : grain, salissures, surfaces mouillées, flaques et neige, calculés par le matériau.
// Aucune texture à télécharger ; le motif est calé sur le monde, donc jamais étiré.
import * as THREE from 'three';
import { MATTER_GLSL, injectMatter } from './matter';

// réglés par la météo ; partagés par tous les matériaux du décor
export const surfaceUniforms = {
  uWet: { value: 0 }, uSnow: { value: 0 }, uTime: { value: 0 }, uRipple: { value: 0 },
  uSky: { value: new THREE.Color(0x9cccf0) }, uDay: { value: 1 },
  uRoofs: { value: null as THREE.Texture | null }, // hauteur du plus haut obstacle vu du ciel
};
// ampoules des lampes de bâtiment : éteintes en plein jour, allumées le soir et la nuit
export const lampMaterial = new THREE.MeshBasicMaterial({ color: 0x8b8a80 });
// la carte de hauteur couvre 96 m de côté, centrée ; les hauteurs vont de -2 à 30 m
export const ROOF = { half: 48, lo: -2, span: 32 };
export const EXPOSED = /* glsl */`
uniform sampler2D uRoofs;
float exposedAt(vec3 p){
  vec2 uv = p.xz / ${(ROOF.half * 2).toFixed(1)} + .5;
  if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) return 1.;
  vec2 c = texture2D(uRoofs, vec2(uv.x, 1. - uv.y)).rg;
  float roof = (c.r + c.g / 255.) * ${ROOF.span.toFixed(1)} + ${ROOF.lo.toFixed(1)};
  return smoothstep(roof - .45, roof - .2, p.y);
}`;
const NOISE = /* glsl */`
float sh(vec2 p){ p = fract(p * vec2(.3183099, .3678794)) * 17.; return fract(p.x * p.y * (p.x + p.y)); }
float sn(vec2 x){ vec2 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(sh(i), sh(i + vec2(1, 0)), f.x), mix(sh(i + vec2(0, 1)), sh(i + 1.), f.x), f.y); }`;

const done = new WeakSet<THREE.Material>();
export function weathered<T extends THREE.Material>(material: T): T {
  if (done.has(material)) return material;
  done.add(material);
  material.onBeforeCompile = s => {
    Object.assign(s.uniforms, surfaceUniforms);
    s.uniforms.uKind = material.userData.kind ??= { value: 0 };
    const per = !!material.userData.perVertex;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWorld;' + (per ? '\nattribute float matk; varying float vKind;' : ''))
      .replace('#include <begin_vertex>', '#include <begin_vertex>' + (per ? '\nvKind = matk;' : ''))
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWorld = (modelMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWorld; uniform float uWet, uSnow, uTime, uRipple, uDay, uKind; uniform vec3 uSky;' + (per ? 'varying float vKind;' : '') + EXPOSED + NOISE + MATTER_GLSL)
      .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
  vec3 wn = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
  float flatness = smoothstep(.55, .85, wn.y), dist = length(vWorld - cameraPosition), near = 1. - smoothstep(18., 45., dist);
  vec2 face = abs(wn.y) > .6 ? vWorld.xz : vec2(vWorld.x + vWorld.z, vWorld.y);
  // grain fin, taches larges, coulures et crasse au pied des murs
  float wear = (sn(face * 9.) - .5) * .13 * near + (sn(face * 1.3) - .5) * .13 + (sn(face * .23) - .5) * .09;
  float wall = 1. - smoothstep(.2, .5, abs(wn.y));
  wear -= wall * max(0., sn(vec2(face.x * 3.1, face.y * .35)) - .62) * .42;
  wear -= wall * (1. - smoothstep(.05, .75, vWorld.y)) * (.12 + .12 * sn(face * 4.));
  diffuseColor.rgb *= 1. + wear;
  float open = (uWet + uSnow) > .001 ? exposedAt(vWorld + wn * .06) : 0.;
  float wet = uWet * open;
  float puddle = wet * flatness * smoothstep(.56, .66, sn(vWorld.xz * .33) * .75 + sn(vWorld.xz * 1.7) * .25) * (1. - smoothstep(.12, .35, vWorld.y));
  diffuseColor.rgb *= 1. - .34 * wet - .3 * puddle;
  float cover = uSnow * open * flatness * smoothstep(.0, .35, uSnow * 1.25 - sn(vWorld.xz * .8) * .5 - sn(vWorld.xz * 4.) * .2);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.78, .82, .88) * (.95 + .08 * sn(vWorld.xz * 14.)), min(1., cover));`)
      .replace('#include <opaque_fragment>', /* glsl */`
  if (wet > .001) { // reflet du ciel sur les surfaces mouillées, ondes de pluie dans les flaques
    vec3 view = normalize(cameraPosition - vWorld); float fres = pow(1. - clamp(dot(view, wn), 0., 1.), 3.);
    float ring = 0.;
    if (puddle > .01 && uRipple > 0. && near > 0.) {
      vec2 cell = floor(vWorld.xz * 2.2), f = fract(vWorld.xz * 2.2) - .5; float seed = sh(cell), t = fract(uTime * 1.6 + seed);
      ring = (1. - smoothstep(0., .07, abs(length(f - (vec2(sh(cell + 3.), sh(cell + 7.)) - .5) * .4) - t * .42))) * (1. - t) * uRipple * near;
    }
    outgoingLight = mix(outgoingLight, uSky * (.55 + .45 * uDay), clamp(puddle * (.28 + .6 * fres) + wet * fres * .22, 0., .8));
    outgoingLight += uSky * ring * puddle * .55;
  }
  #include <opaque_fragment>`);
    injectMatter(s, 'vWorld', 'normalize(cross(dFdx(vWorld), dFdy(vWorld)))', per ? 'vKind' : 'uKind', 'if (mk == 5) diffuseColor.rgb *= 1. + (matter(vWorld * .13, vec3(0., 1., 0.), 5).r - .5) * .3;');
  };
  material.customProgramCacheKey = () => material.userData.perVertex ? 'weathered-v' : 'weathered';
  material.needsUpdate = true;
  return material;
}
