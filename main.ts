import * as THREE from 'three';
import './style.css';
import { scene, solids, boxes, box } from './world';
import './terrain';
import './buildings';
import './vehicles';
import { bake, animateProps } from './props';
import { Enemy, free } from './enemy';
import { weapons } from './config';
import { createViewmodel } from './viewmodel';
import { hitmarker, feed } from './effects';
const $ = (id: string) => document.getElementById(id) as any;
const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.shadowMap.enabled = true;
renderer.setPixelRatio(Math.min(devicePixelRatio, matchMedia('(pointer: coarse)').matches ? 1.35 : 1.75)); document.body.prepend(renderer.domElement);
const cam = new THREE.PerspectiveCamera(75, 1, .05, 200); cam.rotation.order = 'YXZ'; scene.add(cam);
const resize = () => { renderer.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); };
addEventListener('resize', resize); resize();

const view = createViewmodel(cam);
bake();
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true; // décor fixe : ombres calculées une fois
let ammo: number[], res: number[], w = 0, hp = 100, armor = 75, kills = 0, deaths = 0, nades = 2, time = 0;
const touch = matchMedia('(pointer: coarse)').matches;
let playing = false, jx = 0, jy = 0, cool = 0, reloading = 0, vy = 0, y = 0, firing = false, aiming = false, respawn = 0, over = false;
const pos = new THREE.Vector3(), keys: Record<string, boolean> = {};
const enemies = Array.from({ length: 6 }, () => new Enemy());
const grenades: { m: THREE.Mesh; v: THREE.Vector3; t: number }[] = [];
const ray = new THREE.Raycaster();

let audio: AudioContext;
function sound(f: number, d = .12) {
  if (!audio) return; const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
  o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(30, t + d);
  g.gain.setValueAtTime(+$('vol').value * .4, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
  o.connect(g).connect(audio.destination); o.start(); o.stop(t + d);
}
function spawn() { pos.set(0, 0, 34); y = vy = 0; hp = 100; armor = 75; cam.rotation.set(0, 0, 0); }
function reset() { ammo = weapons.map(g => g.mag); res = weapons.map(g => g.res); kills = deaths = time = respawn = reloading = 0; nades = 2; over = false; enemies.forEach(e => e.spawn()); spawn(); }
// aide à la visée tactile : attire doucement le viseur vers l'ennemi visible le plus proche du centre
function assist(dt: number) {
  const aim = cam.getWorldDirection(new THREE.Vector3()); let best = .12, dir: THREE.Vector3 | null = null;
  for (const e of enemies) {
    if (e.dead) continue; const d = e.g.position.clone().setY(1.3).sub(cam.position), dist = d.length(), a = aim.angleTo(d.normalize());
    if (a >= best) continue; ray.set(cam.position, d); ray.far = dist;
    if (!ray.intersectObjects(solids, false).length) { best = a; dir = d; }
  }
  if (!dir) return; const k = Math.min(1, dt * 6), yaw = Math.atan2(-dir.x, -dir.z) - cam.rotation.y;
  cam.rotation.y += Math.atan2(Math.sin(yaw), Math.cos(yaw)) * k; cam.rotation.x += (Math.asin(dir.y) - cam.rotation.x) * k;
}
function hurt(d: number) {
  if (respawn > 0) return; const a = Math.min(armor, d * .5); armor -= a; hp -= d - a; $('hurt').style.opacity = 1;
  if (hp <= 0) { deaths++; respawn = 5; if (deaths >= 5) end('DÉFAITE'); }
}
function damage(e: Enemy, d: number) { if (!e.hit(d)) return; feed(`Vous ➤ Ennemi (${weapons[w].name})`); if (++kills >= 15) end('VICTOIRE !'); }
function end(t: string) { over = true; $('msg').textContent = `${t} ${kills} éliminations, ${deaths} morts`; $('play').textContent = 'REJOUER'; document.exitPointerLock(); setPlaying(false); }
function fire() {
  const g = weapons[w]; if (cool > 0 || reloading > 0) return; if (!ammo[w]) return reload();
  ammo[w]--; cool = g.rate; sound(w === 1 ? 500 : 250);
  const s = g.spread * (aiming ? .3 : 1), targets = [...solids, ...enemies.filter(e => !e.dead).map(e => e.g)];
  for (let i = 0; i < g.pellets; i++) {
    ray.setFromCamera(new THREE.Vector2((Math.random() - .5) * s * 2, (Math.random() - .5) * s * 2), cam); ray.far = g.range;
    const h = ray.intersectObjects(targets, true)[0]; if (!h) continue;
    const e = h.object.userData.enemy as Enemy | undefined;
    if (e && !e.dead) { hitmarker(h.point.y > 1.5); damage(e, g.dmg * (h.point.y > 1.5 ? 2 : 1)); }
    const p = box(h.point.x, h.point.z, .1, .1, .1, e ? 0xaa1111 : 0x222222, h.point.y, false); setTimeout(() => p.removeFromParent(), 250);
  }
  cam.rotation.x += g.recoil; view.shoot();
}
function reload() { if (!reloading && res[w] && ammo[w] < weapons[w].mag) { reloading = weapons[w].rel; sound(120, .3); } }
function throwNade() {
  if (!nades) return; nades--; const m = box(pos.x, pos.z, .2, .2, .2, 0x2f4a22, cam.position.y, false);
  grenades.push({ m, t: 2, v: cam.getWorldDirection(new THREE.Vector3()).multiplyScalar(16).add(new THREE.Vector3(0, 4, 0)) });
}

function setPlaying(on: boolean) {
  playing = on; $('menu').style.display = on ? 'none' : 'flex'; document.body.classList.toggle('on', on);
  firing = aiming = false; $('scope').style.display = 'none'; jx = jy = 0; $('knob').style.transform = ''; for (const k in keys) keys[k] = false;
  if (!on && !over) { $('msg').textContent = 'Jeu en pause'; $('play').textContent = '▶ REPRENDRE'; }
}
$('play').onclick = () => {
  audio ??= new AudioContext(); if (over || !ammo) reset();
  if (!touch) return renderer.domElement.requestPointerLock();
  setPlaying(true);
  document.documentElement.requestFullscreen?.().then(() => (screen.orientation as any).lock?.('landscape')).catch(() => {});
};
document.addEventListener('pointerlockchange', () => setPlaying(!!document.pointerLockElement));
document.addEventListener('visibilitychange', () => { if (document.hidden && playing) setPlaying(false); });
function look(dx: number, dy: number, k = 1) {
  view.sway(dx, dy);
  const s = +$('sens').value * .001 * k * cam.fov / 75; cam.rotation.y -= dx * s;
  cam.rotation.x = THREE.MathUtils.clamp(cam.rotation.x - dy * s, -1.5, 1.5);
}
// chaque doigt est suivi séparément : bouger, viser et tirer en même temps
function pad(el: HTMLElement, down: (e: PointerEvent) => void, move?: (e: PointerEvent, dx: number, dy: number) => void, up?: () => void) {
  let id: number | null = null, lx = 0, ly = 0;
  el.addEventListener('pointerdown', e => { if (!touch || !playing || id !== null) return; e.preventDefault(); id = e.pointerId; lx = e.clientX; ly = e.clientY; el.setPointerCapture(id); down(e); });
  el.addEventListener('pointermove', e => { if (e.pointerId !== id) return; move?.(e, e.clientX - lx, e.clientY - ly); lx = e.clientX; ly = e.clientY; });
  const end = (e: PointerEvent) => { if (e.pointerId !== id) return; id = null; up?.(); };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
}
function stick(e: PointerEvent) {
  const r = $('joy').getBoundingClientRect(); let x = (e.clientX - r.x - 65) / 50, y = (e.clientY - r.y - 65) / 50;
  const n = Math.max(1, Math.hypot(x, y)); jx = x / n; jy = y / n; $('knob').style.transform = `translate(${jx * 40}px,${jy * 40}px)`;
}
pad($('joy'), stick, stick, () => { jx = jy = 0; $('knob').style.transform = ''; });
pad(renderer.domElement, () => {}, (_, dx, dy) => look(dx, dy, 2.5));
pad($('fire'), () => { firing = true; fire(); }, (_, dx, dy) => look(dx, dy, 2.5), () => firing = false);
pad($('fire2'), () => { firing = true; fire(); }, undefined, () => firing = false);
pad($('jump'), () => { keys.Space = true; keys.KeyC = false; }, undefined, () => keys.Space = false);
pad($('aim'), () => aiming = !aiming);
pad($('duck'), () => keys.KeyC = !keys.KeyC);
pad($('rel'), () => reload());
pad($('nade'), () => throwNade());
pad($('pause'), () => setPlaying(false));
pad($('ammo'), () => { w = (w + 1) % weapons.length; reloading = 0; });
addEventListener('mousemove', e => { if (document.pointerLockElement) look(e.movementX, e.movementY); });
addEventListener('mousedown', e => { if (!document.pointerLockElement) return; if (e.button === 0) { firing = true; fire(); } if (e.button === 2) aiming = true; });
addEventListener('mouseup', e => { if (e.button === 0) firing = false; if (e.button === 2) aiming = false; });
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  if (!document.pointerLockElement) return; e.preventDefault(); keys[e.code] = true; if (e.repeat) return;
  if (e.code === 'KeyR') reload(); if (e.code === 'KeyG') throwNade();
  const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code); if (n >= 0) { w = n; reloading = 0; }
});
addEventListener('keyup', e => keys[e.code] = false);

const ctx = $('map').getContext('2d');
function hud() {
  $('top').textContent = `Vous ${kills}  |  ${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2, '0')}  |  Morts ${deaths}/5`;
  $('vit').textContent = `✚ ${Math.max(0, Math.ceil(hp))}  ⛨ ${Math.ceil(armor)}`;
  $('ammo').textContent = respawn > 0 ? `Réapparition : ${Math.ceil(respawn)}` : `${touch ? '⇄ ' : ''}${weapons[w].name} ${reloading > 0 ? '…' : ammo[w]}/${res[w]}  G:${nades}`;
  $('vit').style.background = `linear-gradient(90deg,#3fbf4a ${hp}%,#333 0) bottom/100% 5px no-repeat,#101722cc`;
  ctx.clearRect(0, 0, 150, 150);
  const dot = (x: number, z: number, c: string) => { ctx.fillStyle = c; ctx.fillRect(72 + x * 1.8, 72 + z * 1.8, 5, 5); };
  for (const b of boxes) if (b.max.y > 3 && b.max.x - b.min.x < 20 && b.max.z - b.min.z < 20) { ctx.fillStyle = '#8886'; ctx.fillRect(75 + b.min.x * 1.8, 75 + b.min.z * 1.8, (b.max.x - b.min.x) * 1.8, (b.max.z - b.min.z) * 1.8); }
  for (const e of enemies) if (!e.dead && e.alert > 0) dot(e.g.position.x, e.g.position.z, '#f33');
  dot(pos.x, pos.z, '#3cf');
}
function update(dt: number) {
  time += dt; cool -= dt;
  if (respawn > 0 && (respawn -= dt) <= 0) spawn();
  const alive = respawn <= 0, crouch = keys.KeyC || keys.ControlLeft;
  if (alive) {
    const f = +!!keys.KeyW - +!!keys.KeyS - jy, r = +!!keys.KeyD - +!!keys.KeyA + jx, a = cam.rotation.y;
    const speed = dt * (crouch ? 2.5 : (keys.ShiftLeft || jy < -.92) && !aiming ? 8 : 5) / Math.max(1, Math.hypot(f, r));
    const dx = (r * Math.cos(a) - f * Math.sin(a)) * speed, dz = (-f * Math.cos(a) - r * Math.sin(a)) * speed;
    if (free(pos.x + dx, pos.z, y)) pos.x += dx;
    if (free(pos.x, pos.z + dz, y)) pos.z += dz;
    let ground = 0;
    for (const b of boxes) if (pos.x > b.min.x - .3 && pos.x < b.max.x + .3 && pos.z > b.min.z - .3 && pos.z < b.max.z + .3 && b.max.y <= y + .36) ground = Math.max(ground, b.max.y);
    if (keys.Space && y <= ground + .01) vy = 7;
    vy -= 20 * dt; y += vy * dt; if (y < ground) { y = ground; vy = 0; }
    if (firing && w === 0) fire();
    if (reloading > 0 && (reloading -= dt) <= 0) { const n = Math.min(weapons[w].mag - ammo[w], res[w]); ammo[w] += n; res[w] -= n; }
  }
  cam.position.set(pos.x, y + (!alive ? .3 : crouch ? 1.05 : 1.65), pos.z);
  cam.fov += ((aiming ? weapons[w].fov : 75) - cam.fov) * Math.min(1, dt * 12); cam.updateProjectionMatrix();
  if (touch && alive && (firing || aiming)) assist(dt);
  const moving = alive && (keys.KeyW || keys.KeyS || keys.KeyA || keys.KeyD || jx || jy) ? (jy < -.92 || keys.ShiftLeft ? 8 : 5) : .4;
  view.update(dt, w, weapons[w].len, aiming, moving, reloading > 0);
  const scoped = alive && aiming && w === 2 && reloading <= 0;
  cam.children.forEach(c => c.visible = alive && !scoped); $('scope').style.display = scoped ? 'block' : 'none';
  if (alive && !ammo[w]) reload(); animateProps(time); cam.updateMatrixWorld();
  for (const e of enemies) e.update(dt, cam.position, enemies, d => { sound(160, .08); hurt(d); });
  for (let i = grenades.length - 1; i >= 0; i--) {
    const n = grenades[i]; n.v.y -= 15 * dt;
    const next = n.m.position.clone().addScaledVector(n.v, dt);
    if (next.y < .1 || boxes.some(b => b.containsPoint(next))) n.v.multiplyScalar(-.35); else n.m.position.copy(next);
    if ((n.t -= dt) > 0) continue;
    for (const e of enemies) if (e.g.position.distanceTo(n.m.position) < 6) damage(e, 120);
    if (cam.position.distanceTo(n.m.position) < 5) hurt(60);
    sound(90, .6); n.m.removeFromParent(); grenades.splice(i, 1);
  }
  $('hurt').style.opacity = Math.max(0, +$('hurt').style.opacity - dt * 2);
}
reset(); cam.position.set(0, 1.65, 34);
let last = performance.now();
renderer.setAnimationLoop(now => {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (playing && !over) { update(Math.max(0, dt)); hud(); }
  renderer.render(scene, cam);
});
