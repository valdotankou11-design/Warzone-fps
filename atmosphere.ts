// Ciel, soleil, lune, brume et météo du monde. Une seule source : la lumière, le brouillard et les surfaces suivent.
import * as THREE from 'three';
import { scene } from './world';
import { maps, XMAS, NEWYEAR } from './maps';
import { surfaceUniforms, ROOF, EXPOSED, lampMaterial } from './surface';
import { Kind, LOOKS, pickWeather, clockFor, sunAt, sightFor } from './weather';

const lite = matchMedia('(pointer:coarse)').matches;
const col = (c: number) => new THREE.Color(c);
// teinte propre à chaque map (horizon de jour) et distance de vue de base
const MAP_SKY = [0xc4d6e2, 0xe6c39a, 0xaab5bd, 0xabc8bd, 0xb7c6de, 0x39406e, 0xbccbd4];
const MAP_FOG: [number, number][] = [[50, 185], [55, 180], [45, 160], [32, 140], [42, 160], [45, 165], [50, 175]];
const GRASS = [0x6d8a3a, 0xa8934f, 0x6f7653, 0x6b8a36, 0xc3cbd2, 0x5a5866, 0x77804b];

// ───── voûte céleste ─────
const skyUniforms = {
  uTop: { value: col(0x2f6fc4) }, uHorizon: { value: col(0xc4d6e2) }, uSunDir: { value: new THREE.Vector3(.5, .7, .4) },
  uSunColor: { value: col(0xfff0c8) }, uCloud: { value: .3 }, uCloudColor: { value: col(0xffffff) }, uNight: { value: 0 }, uMoon: { value: 0 }, uTime: { value: 0 }, uHaze: { value: 0 },
};
const sky = new THREE.Mesh(new THREE.SphereGeometry(175, 32, 18), new THREE.ShaderMaterial({
  uniforms: skyUniforms, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: /* glsl */`
uniform vec3 uTop, uHorizon, uSunDir, uSunColor, uCloudColor; uniform float uCloud, uNight, uMoon, uTime, uHaze; varying vec3 vDir;
float h(vec2 p){ p = fract(p * vec2(.3183099, .3678794)) * 17.; return fract(p.x * p.y * (p.x + p.y)); }
float n(vec2 x){ vec2 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+1.), f.x), f.y); }
float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < ${lite ? 3 : 5}; i++) { v += a * n(p); p = p * 2.03 + 11.7; a *= .5; } return v; }
void main(){
  vec3 d = normalize(vDir); float y = max(d.y, 0.);
  vec3 c = mix(uHorizon, uTop, pow(y, .55));
  float s = max(0., dot(d, uSunDir));
  float clear = 1. - smoothstep(.55, .9, uCloud);
  if (uMoon < .5) c += uSunColor * (pow(s, 900.) * 6. + pow(s, 40.) * .28 + pow(s, 5.) * .12) * clear;
  else {
    float disk = smoothstep(.99935, .99962, s), crater = .8 + .3 * n(d.xy * 190.);
    c = mix(c, vec3(.86, .89, .94) * crater, disk * clear); c += vec3(.35, .42, .6) * pow(s, 220.) * .5 * clear;
  }
  if (uNight > .01 && d.y > 0.) { vec2 q = d.xz / (d.y + .35) * 90.; float star = step(.9965, h(floor(q))) * smoothstep(.45, .1, length(fract(q) - .5)); c += vec3(star) * uNight * clear * (.55 + .45 * sin(uTime * 2. + h(floor(q) + 4.) * 30.)); }
  if (d.y > 0.) {
    vec2 q = d.xz / (d.y + .16) * 1.25 + uTime * .006;
    float f = fbm(q), cover = smoothstep(1. - uCloud, 1.32 - uCloud * .6, f * 1.25);
    vec3 shade = uCloudColor * (.7 + .45 * fbm(q * 2.1 + 3.)) + uSunColor * pow(s, 8.) * .18;
    c = mix(c, shade, cover * smoothstep(0., .14, d.y));
  }
  c = mix(c, uHorizon, max(1. - smoothstep(0., .09, d.y), uHaze * (1. - smoothstep(0., .5, d.y))));
  gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
}));
sky.name = 'sky'; sky.renderOrder = -10; sky.frustumCulled = false; sky.raycast = () => {}; scene.add(sky);

// ───── précipitations et poussière : un volume qui suit la caméra, masqué sous les toits ─────
const BOX = 36, HEIGHT = 22;
const wxUniforms = { uTime: { value: 0 }, uCenter: { value: new THREE.Vector3() }, uWind: { value: new THREE.Vector2(.3, .1) }, uLight: { value: 1 }, uRoofs: surfaceUniforms.uRoofs, uScale: { value: 600 } };
function precipitation(count: number, lines: boolean, fall: number, stretch: number, color: number, opacity: number, size: number, sway: number) {
  const n = lines ? count * 2 : count, pos = new Float32Array(n * 3), tip = new Float32Array(n);
  for (let i = 0; i < count; i++) {
    const p = [Math.random() * BOX, Math.random() * HEIGHT, Math.random() * BOX];
    for (let j = 0; j < (lines ? 2 : 1); j++) { const k = lines ? i * 2 + j : i; pos.set(p, k * 3); tip[k] = j; }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('tip', new THREE.BufferAttribute(tip, 1));
  const m = new THREE.ShaderMaterial({
    uniforms: { ...wxUniforms, uColor: { value: col(color) }, uOpacity: { value: opacity } }, transparent: true, depthWrite: false,
    vertexShader: /* glsl */`
uniform float uTime, uScale; uniform vec3 uCenter; uniform vec2 uWind; attribute float tip; varying float vShow;
${EXPOSED}
void main(){
  float fall = ${fall.toFixed(2)};
  vec3 p = position + vec3(uWind.x, 0., uWind.y) * uTime * 6.;
  p.y -= uTime * fall + (fall < 0.1 ? sin(uTime * .7 + position.x) * .4 : 0.);
  p.x += sin(uTime * 1.3 + position.z * 3.) * ${sway.toFixed(2)};
  p.xz = mod(p.xz - uCenter.xz + ${(BOX / 2).toFixed(1)}, ${BOX.toFixed(1)}) - ${(BOX / 2).toFixed(1)} + uCenter.xz;
  p.y = mod(p.y, ${HEIGHT.toFixed(1)});
  vShow = exposedAt(p);
  p += vec3(uWind.x * 6., -max(fall, .5), uWind.y * 6.) * tip * ${stretch.toFixed(3)};
  vec4 mv = viewMatrix * vec4(p, 1.);
  vShow *= smoothstep(.6, 2.2, -mv.z);
  gl_PointSize = min(40., ${size.toFixed(3)} * uScale / max(.1, -mv.z));
  gl_Position = projectionMatrix * mv;
}`,
    fragmentShader: /* glsl */`
uniform vec3 uColor; uniform float uOpacity, uLight; varying float vShow;
void main(){ ${lines ? '' : 'float r = length(gl_PointCoord - .5); if (r > .5) discard;'}
  float a = uOpacity * vShow ${lines ? '' : '* smoothstep(.5, .15, r)'}; if (a < .01) discard;
  gl_FragColor = vec4(uColor * uLight, a);
  #include <colorspace_fragment>
}`,
  });
  const o = lines ? new THREE.LineSegments(g, m) : new THREE.Points(g, m);
  o.frustumCulled = false; o.visible = false; o.raycast = () => {}; o.renderOrder = 5; scene.add(o); return o;
}
const rain = precipitation(lite ? 1100 : 2600, true, 17, .036, 0xbcd0e6, .46, 0, 0);
const snow = precipitation(lite ? 900 : 2200, false, 1.5, 0, 0xffffff, .9, .07, .5);
const dust = precipitation(lite ? 450 : 900, false, .05, 0, 0xc9a873, .34, .22, .3);
const motes = [rain, snow, dust];
// éclaboussures : petits points qui naissent au sol autour du joueur
const SPLASH = lite ? 90 : 200, splashPos = new Float32Array(SPLASH * 3), splashLife = new Float32Array(SPLASH);
const splashGeo = new THREE.BufferGeometry(); splashGeo.setAttribute('position', new THREE.BufferAttribute(splashPos, 3));
const splashes = new THREE.Points(splashGeo, new THREE.PointsMaterial({ color: 0xcfdcec, size: .035, transparent: true, opacity: .5, depthWrite: false }));
splashes.frustumCulled = false; splashes.visible = false; splashes.raycast = () => {}; scene.add(splashes);

// ───── herbes animées par le vent, semées là où le ciel est dégagé et hors des routes ─────
const windUniform = { value: .25 };
const tuft = (() => {
  const pos: number[] = [];
  for (let i = 0; i < 7; i++) { const a = i * 2.4, x = Math.cos(a) * (.03 + i * .009), z = Math.sin(a) * (.03 + i * .009); pos.push(x - .012, 0, z, x + .012, 0, z, x * 2.3, .17 + (i * 5 % 7) * .03, z * 2.3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
})();
const grassMat = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide });
grassMat.onBeforeCompile = s => {
  s.uniforms.uTime = surfaceUniforms.uTime; s.uniforms.uWind = windUniform; s.uniforms.uSnow = surfaceUniforms.uSnow;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime, uWind;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>
  float phase = instanceMatrix[3][0] * .7 + instanceMatrix[3][2] * .5;
  transformed.x += sin(uTime * (1.6 + uWind * 2.) + phase) * position.y * position.y * (.5 + uWind * 1.3) + uWind * position.y * .12;`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSnow;')
    .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(.8,.84,.9), uSnow * .7);');
};
const COUNT = lite ? 1400 : 3600;
const grass = new THREE.InstancedMesh(tuft, grassMat, COUNT); grass.frustumCulled = false; grass.raycast = () => {}; scene.add(grass);

// ───── vue du ciel de chaque map (abris) : calculée une fois ─────
const target = new THREE.WebGLRenderTarget(384, 384);
const roofCam = new THREE.OrthographicCamera(-ROOF.half, ROOF.half, ROOF.half, -ROOF.half, .1, 80);
roofCam.position.set(0, 60, 0); roofCam.rotation.set(-Math.PI / 2, 0, 0);
const heightMat = new THREE.ShaderMaterial({
  side: THREE.DoubleSide,
  vertexShader: 'varying float vY; void main(){ vec4 w = modelMatrix * vec4(position,1.); vY = w.y; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `varying float vY; void main(){ float v = clamp((vY - (${ROOF.lo.toFixed(1)})) / ${ROOF.span.toFixed(1)}, 0., .9999) * 255.; gl_FragColor = vec4(floor(v) / 255., fract(v), 0., 1.); }`,
});
const roofs = new Map<number, { texture: THREE.Texture; spots: Float32Array }>();
const occluders = new Map<number, THREE.Object3D[]>(); // toits hors du décor fusionné (campagne)

let renderer: THREE.WebGLRenderer | null = null;
function roofMap(index: number) {
  let r = roofs.get(index);
  if (r) return r;
  const list = [maps.group(index), ...(occluders.get(index) ?? [])].filter(Boolean) as THREE.Object3D[];
  const temp = new THREE.Scene(), back = list.map(o => ({ o, parent: o.parent, visible: o.visible }));
  for (const { o } of back) { temp.add(o); o.visible = true; }
  temp.overrideMaterial = heightMat;
  const rt = target.clone(), clear = renderer!.getClearColor(new THREE.Color()), alpha = renderer!.getClearAlpha(), shadows = renderer!.shadowMap.needsUpdate;
  renderer!.setRenderTarget(rt); renderer!.setClearColor(0x000000, 1); renderer!.clear(); renderer!.render(temp, roofCam);
  const pixels = new Uint8Array(384 * 384 * 4); renderer!.readRenderTargetPixels(rt, 0, 0, 384, 384, pixels);
  renderer!.setRenderTarget(null); renderer!.setClearColor(clear, alpha); renderer!.shadowMap.needsUpdate = shadows;
  for (const { o, parent, visible } of back) { (parent ?? scene).add(o); o.visible = visible; }
  // points d'herbe : sol nu et dégagé, hors des deux routes
  const spots = new Float32Array(COUNT * 2); let found = 0, seed = 17 + index;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const height = (x: number, z: number) => { const px = Math.floor((x / (ROOF.half * 2) + .5) * 384), py = Math.floor((.5 - z / (ROOF.half * 2)) * 384), i = (py * 384 + px) * 4; return (pixels[i] + pixels[i + 1] / 255) / 255 * ROOF.span + ROOF.lo; };
  for (let tries = 0; found < COUNT && tries < COUNT * 8; tries++) {
    // en touffes : quelques brins serrés autour d'un même pied
    const x = rnd() * 78 - 39, z = rnd() * 78 - 39;
    for (let k = 0; k < 4 && found < COUNT; k++) {
      const gx = x + (rnd() - .5) * .9, gz = z + (rnd() - .5) * .9;
      if (Math.abs(gx) < 5 || Math.abs(gz) < 4 || Math.abs(gx) > 39.3 || Math.abs(gz) > 39.3 || height(gx, gz) > .012) continue;
      spots[found * 2] = gx; spots[found * 2 + 1] = gz; found++;
    }
  }
  r = { texture: rt.texture, spots: spots.subarray(0, found * 2) }; roofs.set(index, r); return r;
}
let grassFor = -1;
function sow(index: number) {
  if (grassFor === index) return; grassFor = index;
  const { spots } = roofMap(index), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
  grass.count = index === 5 ? 0 : spots.length / 2; // place pavée au réveillon
  for (let i = 0; i < grass.count; i++) {
    const k = .7 + (i * 37 % 17) / 17 * .8;
    grass.setMatrixAt(i, m.compose(p.set(spots[i * 2], 0, spots[i * 2 + 1]), q.setFromAxisAngle(up, i * 2.4), s.set(k, k, k)));
    grass.setColorAt(i, c.set(GRASS[index] ?? GRASS[0]).multiplyScalar(.85 + (i * 13 % 11) / 11 * .35));
  }
  grass.instanceMatrix.needsUpdate = true; if (grass.instanceColor) grass.instanceColor.needsUpdate = true;
}

// ───── état courant ─────
let kind: Kind = 'clair', hour = 14, rate = 0, snowDepth = 0, wetness = 0, clock = 0, shadowAt = new THREE.Vector3(), lights: { sun: THREE.DirectionalLight; hemi: THREE.HemisphereLight } | null = null;
const fog = new THREE.Fog(0xc4d6e2, 50, 185), sunDir = new THREE.Vector3();
const C = { top: col(0), horizon: col(0), sun: col(0), cloud: col(0), ground: col(0) };

export const atmosphere = {
  // nom du groupe de météo en cours, heure et portée de vue des soldats
  get kind() { return kind; }, get hour() { return hour; }, get sight() { return sightFor(kind, hour); },
  get wetness() { return wetness; }, get snowDepth() { return snowDepth; },
  // à appeler une fois, après le décor de base
  init(r: THREE.WebGLRenderer) {
    renderer = r;
    const sun = scene.children.find(o => o instanceof THREE.DirectionalLight) as THREE.DirectionalLight;
    const hemi = scene.children.find(o => o instanceof THREE.HemisphereLight) as THREE.HemisphereLight;
    lights = { sun, hemi };
    if (lite) sun.shadow.mapSize.set(1024, 1024);
  },
  occluder(index: number, o: THREE.Object3D) { occluders.set(index, [...(occluders.get(index) ?? []), o]); roofs.delete(index); },
  // nouvelle partie : choix de la météo et de l'heure (timeChoice et weatherChoice viennent des réglages)
  start(timeChoice: number, weatherChoice: number, forced?: { kind: Kind; hour: number; rate?: number }) {
    const map = maps.current, c = forced ?? { kind: pickWeather(map, weatherChoice), ...clockFor(timeChoice) };
    // à Noël, sans réglage contraire : il neige et la soirée tombe, les guirlandes s'allument
    if (!forced && map === XMAS && !timeChoice) { c.hour = 19.3; c.rate = 0; }
    // le réveillon se joue de nuit, sous un ciel dégagé pour les feux d'artifice
    if (!forced && map === NEWYEAR) { if (!timeChoice) { c.hour = 19.75; c.rate = 0; } if (!weatherChoice) c.kind = 'clair'; }
    kind = c.kind; hour = c.hour; rate = c.rate ?? 0;
    // la pluie a déjà mouillé le sol, la neige commence seulement à tenir
    wetness = kind === 'pluie' ? .75 : 0; snowDepth = kind === 'neige' ? (map === XMAS ? .8 : .25) : 0; shadowAt.set(0, 0, 0);
    return { kind, hour };
  },
  // changement de temps en cours de mission : le sol se mouille ou s'enneige progressivement
  change(k: Kind) { kind = k; },
  // à chaque image ; menu : ciel fixe et dégagé derrière les écrans
  update(dt: number, camera: THREE.Camera, menu: boolean) {
    if (!lights || !renderer) return;
    clock += dt;
    const k: Kind = menu ? 'clair' : kind, look = LOOKS[k], map = maps.current;
    if (!menu) { hour = (hour + rate * dt) % 24; wetness = Math.max(0, Math.min(1, wetness + (k === 'pluie' ? dt / 40 : -dt / 90))); snowDepth = k === 'neige' ? Math.min(1, snowDepth + dt / 110) : 0; }
    const s = sunAt(menu ? 16.5 : hour), grey = 1 - look.dim;
    // couleurs : nuit → crépuscule → jour, puis grisaille selon la météo
    C.top.set(0x060b1c).lerp(col(0x3a4d86), s.dusk).lerp(col(0x2f6fc4), s.day);
    C.horizon.set(0x17213a).lerp(col(MAP_SKY[map] ?? MAP_SKY[0]), s.day).lerp(col(0xf0915a), s.dusk * .8);
    const overcast = col(0x8d969e).multiplyScalar(.14 + .86 * s.day);
    if (k === 'poussiere') overcast.set(0xc2a476).multiplyScalar(.2 + .8 * s.day);
    if (k === 'neige') overcast.set(0xbfc8d2).multiplyScalar(.22 + .78 * s.day);
    const veil = Math.min(1, grey * 2.2);
    C.top.lerp(overcast.clone().multiplyScalar(.72), veil); C.horizon.lerp(overcast, veil);
    C.sun.set(s.night ? 0x9db6ff : 0xffe9c0).lerp(col(0xff8a3c), s.night ? 0 : s.dusk);
    C.cloud.set(0x222a40).lerp(col(0xffffff), s.day).lerp(col(0xffb07a), s.dusk * .7).multiplyScalar(1 - grey * .9);
    sunDir.set(...s.dir);
    skyUniforms.uTop.value.copy(C.top); skyUniforms.uHorizon.value.copy(C.horizon); skyUniforms.uSunDir.value.copy(sunDir);
    skyUniforms.uSunColor.value.copy(C.sun); skyUniforms.uCloud.value = look.cloud; skyUniforms.uCloudColor.value.copy(C.cloud);
    skyUniforms.uNight.value = 1 - s.day; skyUniforms.uMoon.value = +s.night; skyUniforms.uTime.value = clock;
    skyUniforms.uHaze.value = k === 'brouillard' || k === 'poussiere' ? .9 : 0;
    sky.position.setFromMatrixPosition(camera.matrixWorld);
    // lumières : la nuit reste jouable, éclairée par la lune
    const { sun, hemi } = lights, low = Math.min(1, Math.abs(s.up) * 3);
    sun.color.copy(C.sun);
    sun.intensity = (s.night ? .75 : .5 + 2.1 * s.day * low) * (s.night ? 1 : 1) * (1 - grey * 1.25);
    sun.position.copy(sunDir).multiplyScalar(48);
    hemi.color.set(0x8ea4e0).lerp(col(0xdcefff), s.day);
    hemi.groundColor.set(0x2a2b33).lerp(col(0x8a7550), s.day);
    hemi.intensity = (1.25 - .45 * s.day) * (1 - grey * .2);
    scene.environmentIntensity = (.12 + .55 * s.day) * (1 - grey * .25);
    if (shadowAt.distanceToSquared(sunDir) > .0016) { shadowAt.copy(sunDir); renderer.shadowMap.needsUpdate = true; }
    renderer.toneMappingExposure = 1.15 + (1 - s.day) * .18;
    // brume
    const [near, far] = MAP_FOG[map] ?? MAP_FOG[0];
    fog.color.copy(C.horizon); fog.near = near * look.fog * look.fog * (s.day * .35 + .65); fog.far = far * (.35 + .65 * look.fog);
    scene.fog = fog; scene.background = C.horizon;
    lampMaterial.color.set(0xfff0b8).lerp(col(0x77766c), Math.min(1, s.day * (look.dim < .7 ? .6 : 1.15)));
    // surfaces
    surfaceUniforms.uTime.value = clock; surfaceUniforms.uDay.value = s.day; surfaceUniforms.uSky.value.copy(C.horizon).lerp(C.top, .35);
    surfaceUniforms.uRoofs.value = roofMap(map).texture;
    surfaceUniforms.uWet.value = menu ? 0 : wetness; surfaceUniforms.uSnow.value = menu ? 0 : snowDepth; surfaceUniforms.uRipple.value = k === 'pluie' ? 1 : 0;
    sow(map); windUniform.value = look.wind;
    // précipitations
    const gust = look.wind * (1 + .35 * Math.sin(clock * .7) + .2 * Math.sin(clock * 2.3));
    wxUniforms.uTime.value = clock % 3600; wxUniforms.uCenter.value.setFromMatrixPosition(camera.matrixWorld);
    wxUniforms.uWind.value.set(.34 * look.wind, .12 * look.wind); wxUniforms.uLight.value = .35 + .65 * s.day;
    wxUniforms.uScale.value = renderer.domElement.height;
    motes.forEach((m, i) => m.visible = !menu && k === (['pluie', 'neige', 'poussiere'] as const)[i]);
    splashes.visible = !menu && k === 'pluie';
    if (splashes.visible) {
      const c = wxUniforms.uCenter.value;
      for (let i = 0; i < SPLASH; i++) {
        if ((splashLife[i] -= dt) <= 0) { splashLife[i] = .08 + Math.random() * .14; splashPos[i * 3] = c.x + (Math.random() - .5) * 18; splashPos[i * 3 + 2] = c.z + (Math.random() - .5) * 18; splashPos[i * 3 + 1] = .05; }
        else splashPos[i * 3 + 1] += dt * gust * .4;
      }
      splashGeo.attributes.position.needsUpdate = true;
    }
  },
};
