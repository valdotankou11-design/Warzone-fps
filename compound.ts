// Station Kessar : décor de la campagne. La partie fixe est fusionnée comme les autres maps ;
// porte, clavier, document, personnages et hélicoptère restent à part pour pouvoir bouger.
import { mesh as model3d, crateParts, sandbagWall } from './crates';
import * as THREE from 'three';
import { scene, box, shape, G, solids, boxes } from './world';
import { maps } from './maps';
import { buildHeli } from './vehicles';
import { halo } from './loot';
import { INTEL } from './story';
import { atmosphere } from './atmosphere';
import { resetWorld } from './enemy';
import { buildSoldier } from './soldier';
import { animate, newAnim } from './soldieranim';
import { cleanOutfit, Outfit } from './catalog';

export const ROOMS = { briefing: [-26, -14, 23, 33], post: [13, 19, 13.5, 18.5], server: [-6, 6, -35, -25] } as const;
export const within = (r: keyof typeof ROOMS, x: number, z: number) => { const [a, b, c, d] = ROOMS[r]; return x > a && x < b && z > c && z < d; };
export const SPOTS = {
  start: { x: -16, z: 28, yaw: Math.PI / 2 }, field: { x: -11, z: 28, yaw: -1.1 }, inside: { x: 0, z: -1, yaw: 0 }, server: { x: 0, z: -27.5, yaw: 0 },
  lenz: { x: -21.2, z: 30 }, sarr: { x: -23.8, z: 27 }, mbarga: { x: -22.6, z: 25 },
  document: { x: 17.4, z: 14.6 }, keypad: { x: 3.2, z: 2.6 }, generator: { x: -24, z: -12 }, terminal: { x: 0, z: -33.4 }, pad: { x: 28, z: -6 },
};

function build(g: THREE.Group) {
  const wall = (x: number, z: number, w: number, h: number, d: number, c: number, y = 0) => box(x, z, w, h, d, c, y, true, g);
  const deco = (x: number, z: number, w: number, h: number, d: number, c: number, y = 0) => box(x, z, w, h, d, c, y, false, g);
  const block = (x: number, z: number, w: number, h: number, d: number) => { wall(x, z, w, h, d, 0).userData.hidden = true; };
  const put = (geo: THREE.BufferGeometry, c: number, x: number, y: number, z: number, w: number, h: number, d: number) => shape(geo, c, x, y, z, w, h, d, g);
  // toits des salles (dessinés à part) : on s'y pose au lieu de les traverser
  for (const [x, y, z, w, d] of [[-20, 3.3, 28, 12.6, 10.6], [16, 2.9, 16, 6.6, 5.6], [0, 3.7, -30, 12.8, 10.6]]) wall(x, z, w, .2 / 1.1, d, 0, (y - .1) / 1.1).userData.hidden = true;
  wall(0, 2, 4, .6, .6, 0x55554c, 3.8);
  wall(0, 0, 80, 1, 80, 0x8d8566, -1); put(G.box, 0x8d8566, 0, -1.2, 0, 300, .2, 300);
  for (const s of [-40, 40]) { wall(0, s, 81, 2.4, 1, 0x6c6a55); wall(s, 0, 1, 2.4, 81, 0x6c6a55); }
  deco(0, -12, 5, .02, 52, 0x6b6455);
  let seed = 7; const r = (a: number, b: number) => a + (seed = seed * 16807 % 2147483647) / 2147483647 * (b - a);
  for (let i = 0; i < 120; i++) put(G.cyl, i % 2 ? 0x827a5c : 0x968e6e, r(-38, 38), .003 + i * .00003, r(-38, 38), r(.5, 1.8), .002, r(.4, 1.4));
  for (let i = 0; i < 220; i++) put(G.cone, 0x76804a, r(-39, 39), .15, r(-39, 39), .14, r(.2, .45), .14);

  // base avancée : salle de briefing
  const C = 0x6f7458;
  wall(-26, 28, .4, 3.2, 10.4, C); wall(-20, 23, 12, 3.2, .4, C); wall(-20, 33, 12, 3.2, .4, C);
  wall(-14, 25, .4, 3.2, 4, C); wall(-14, 31, .4, 3.2, 4, C); deco(-14, 28, .4, .7, 2, C, 2.5);
  deco(-20, 28, 11.6, .03, 9.6, 0x57523f);
  wall(-21.4, 28, 2.4, .8, 1.3, 0x5b4630); deco(-21.4, 28, 1.7, .02, .9, 0xd9cba3, .8);
  for (const [dx, dz, c] of [[-.4, .1, 0xb3231f], [.3, -.2, 0x2f62a8], [.55, .25, 0xb3231f]]) deco(-21.4 + dx, 28 + dz, .12, .05, .12, c, .82);
  deco(-25.7, 28, .08, 1.5, 3.4, 0x11161a, 1.1); deco(-25.64, 28, .02, 1.3, 3.1, 0x1f4a4a, 1.2);
  for (let i = 0; i < 5; i++) deco(-25.62, 26.8 + i * .6, .02, .06, .4, 0x7fd8c0, 1.5 + (i * 37 % 7) * .12);
  for (const [x, z] of [[-18, 23.7], [-19.5, 23.7], [-25, 32.2]]) { wall(x, z, 1.2, .9, .8, 0x596a3c); deco(x, z, 1.25, .1, .85, 0x33291c, .4); }

  // poste de garde
  const P = 0xa79a78;
  wall(13, 16, .4, 2.8, 5.4, P); wall(19, 16, .4, 2.8, 5.4, P); wall(16, 13.5, 6, 2.8, .4, P);
  wall(14, 18.5, 2, 2.8, .4, P); wall(18, 18.5, 2, 2.8, .4, P); deco(16, 18.5, 2, .4, .4, P, 2.4);
  wall(17.4, 14.5, 1.6, .8, .9, 0x6d5138); deco(14, 14.3, .7, 1.6, .5, 0x4a5560); deco(19.25, 16, .06, .9, 1.4, 0x25333f, 1.3);

  // enceinte et portail
  const W = 0x77776b;
  wall(-21.1, 2, 37.8, 4, .6, W); wall(21.1, 2, 37.8, 4, .6, W);
  for (const x of [-2.4, 2.4]) wall(x, 2, .9, 4.4, .9, 0x55554c);
  for (let x = -39; x < 40; x += 1.3) if (Math.abs(x) > 2.5) put(G.ball, 0x33352f, x, 4.15, 2, .28, .16, .16);

  // intérieur : conteneurs, sacs, caisses
  const container = (x: number, z: number, w: number, d: number, c: number) => { wall(x, z, w, 2.6, d, c); for (let k = -w / 2 + .4; k < w / 2; k += .65) deco(x + k, z, .12, 2.4, d + .1, c, .1); };
  container(-10, -6, 6, 2.6, 0x3f7a55); container(11, -14, 6, 2.6, 0x9a4034); container(-15, -20, 6, 2.6, 0x2f62a8); container(12, -2.4, 4, 2.4, 0xb0872f);
  const bags = (x: number, z: number) => { block(x, z, 3.6, 1.1, .9); model3d(sandbagWall(3.6, 3), x, 0, z, g); };
  for (const [x, z] of [[-3, -13], [6, -20], [-10, -29], [15, -29], [-6, 14], [8, 9], [2, 21], [23, 8]]) bags(x, z);
  for (const [x, z] of [[-11, 12], [11, 24], [-20, -4], [4, -7], [-30, -22], [32, -26]]) { for (const [dx, y] of [[0, 0], [1.5, 0], [.7, 1]]) { wall(x + dx, z, 1.4, 1, 1.2, 0, y).userData.hidden = true; model3d(crateParts(1.4, 1, 1.2, !y), x + dx, y, z, g); } }

  // salle serveur
  const S = 0x808a90;
  wall(-6, -30, .4, 3.6, 10, S); wall(6, -30, .4, 3.6, 10, S); wall(0, -35, 12.4, 3.6, .4, S);
  wall(-3.75, -25, 4.5, 3.6, .4, S); wall(3.75, -25, 4.5, 3.6, .4, S); deco(0, -25, 3, .9, .4, S, 2.7);
  deco(0, -30, 11.6, .03, 9.6, 0x2e3438);
  for (const x of [-4.9, 4.9]) for (const z of [-27.5, -29.7, -31.9]) { wall(x, z, 1, 2.4, 1.6, 0x1b1f22); for (let k = 0; k < 7; k++) deco(x - Math.sign(x) * .52, z - .5 + (k % 3) * .4, .03, .05, .12, k % 3 ? 0x39d98a : 0xffc414, .4 + k * .27); }
  wall(0, -34.2, 2.4, .8, .8, 0x3a3f44);

  // groupe électrogène (bloc) et mât d'antenne
  block(-24, -12, 2.6, 1.8, 1.6); deco(-24, -12, 2.4, 1.3, 1.4, 0xb0872f, .2); deco(-24, -12, 2.7, .2, 1.7, 0x2a2d2f); deco(-24, -11.27, 1.4, .7, .06, 0x1b1f22, .6);
  put(G.cyl, 0x33352f, -23, 1.9, -12.3, .12, 1.1, .12);
  for (const a of [-1.4, 1.4]) for (const b of [-1.4, 1.4]) wall(21 + a, -30 + b, .22, 14, .22, 0x8a9096);
  for (let y = 2; y < 14; y += 2.4) for (const s of [-1.4, 1.4]) { deco(21, -30 + s, 3, .12, .12, 0x8a9096, y); deco(21 + s, -30, .12, .12, 3, 0x8a9096, y); }
  put(G.ball, 0xdfe3e6, 21, 14.4, -30, 1.8, 1.8, .5); put(G.cyl, 0xb3231f, 21, 16.4, -30, .08, 3, .08);

  // camions, héliport, abords
  const truck = (x: number, z: number) => { block(x, z, 2.4, 2.4, 5.6); deco(x, z - 1.9, 2.3, 1.5, 1.7, 0x4b5236, .8); deco(x, z + .9, 2.4, 1.8, 3.8, 0x6a6a44, .8); deco(x, z - 2.6, 1.9, .6, .2, 0x25333f, 1.5); for (const s of [-1.15, 1.15]) for (const k of [-1.8, .6, 2]) put(G.cyl, 0x14160f, x + s, .55, z + k, .55, .35, .55).rotation.z = Math.PI / 2; };
  truck(-29, -31); truck(31, -19); truck(-31, -4);
  put(G.cyl, 0x4a4c44, 28, .02, -6, 4, .02, 4); for (const dx of [-1, 1]) deco(28 + dx, -6, .35, .02, 2.6, 0xe8e6dc, .03); deco(28, -6, 2, .02, .35, 0xe8e6dc, .035);
  for (let i = 0; i < 60; i++) { const a = i / 60 * 6.283, d = r(48, 56), s = r(1.4, 2.4), out = Math.max(1, (41.5 + s * 1.8) / (d * Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))))), x = Math.cos(a) * d * out, z = Math.sin(a) * d * out; put(G.cyl, 0x4e3624, x, s * 1.4, z, .3, s * 2.8, .3); put(G.conifer, i % 2 ? 0x30592f : 0x274a2c, x, s * 3, z, 1.8 * s, 3.8 * s, 1.8 * s); }
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; put(G.cone, 0x6b7466, Math.cos(a) * 95, 9, Math.sin(a) * 95, 28, 26, 28); }
}

let index = -1;
export const compoundMap = () => index < 0 ? index = maps.register({ sky: 0xaebfc9, fog: [50, 175], make: build }) : index;

type Npc = { g: THREE.Group; rig: ReturnType<typeof buildSoldier>; seated: boolean; anim: ReturnType<typeof newAnim>; path?: [number, number][]; leg: number; look?: number };

export function createSet() {
  const root = new THREE.Group(); root.visible = false; scene.add(root);
  const lambert = (c: number) => new THREE.MeshStandardMaterial({ color: c, roughness: .75 }), glow = (c: number) => new THREE.MeshBasicMaterial({ color: c });
  const mesh = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number, parent: THREE.Object3D = root) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(w, h, d); parent.add(o); return o; };
  // toits sans ombre portée : les salles restent lisibles
  const roof = lambert(0x3f4a2e);
  const roofGroup = new THREE.Group(); root.add(roofGroup); atmosphere.occluder(compoundMap(), roofGroup);
  for (const [x, y, z, w, d] of [[-20, 3.3, 28, 12.6, 10.6], [16, 2.9, 16, 6.6, 5.6], [0, 3.7, -30, 12.8, 10.6]]) mesh(G.box, roof, x, y, z, w, .2, d, roofGroup);
  for (const [x, z] of [[-20, 28], [0, -30]]) { const l = new THREE.PointLight(0xfff1d0, 9, 13, 1.6); l.position.set(x, 2.8, z); root.add(l); }
  // portail coulissant
  const door = new THREE.Group(); root.add(door);
  const leaf = mesh(G.box, lambert(0x41463c), 0, 1.9, 2, 3.9, 3.8, .35, door);
  for (let x = -1.6; x <= 1.6; x += .8) mesh(G.box, lambert(0x2a2e27), x, 1.9, 2.2, .18, 3.6, .1, door);
  mesh(G.box, lambert(0xc9a227), 0, 1.3, 2.22, 3.9, .22, .08, door);
  leaf.updateMatrixWorld();
  const doorBox = new THREE.Box3().setFromObject(leaf);
  let locked = false, open = 0, opening = false;
  const block = (on: boolean) => {
    if (on === locked) return; locked = on;
    if (on) { solids.push(leaf); boxes.push(doorBox); } else { solids.splice(solids.indexOf(leaf), 1); boxes.splice(boxes.indexOf(doorBox), 1); }
    resetWorld();
  };
  // clavier à code près du portail
  mesh(G.box, lambert(0x55554c), 3.2, .7, 2.42, .16, 1.4, .16);
  mesh(G.box, lambert(0x262b2e), 3.2, 1.45, 2.45, .46, .62, .14);
  const led = glow(0xff3b30); mesh(G.box, led, 3.2, 1.68, 2.53, .34, .07, .02);
  const keys: THREE.Mesh[] = [];
  for (let i = 0; i < 12; i++) keys.push(mesh(G.box, lambert(0xd8d8d0), 3.08 + (i % 3) * .12, 1.56 - Math.floor(i / 3) * .11, 2.53, .085, .075, .03));
  // fiche d'accès sur le bureau du poste de garde
  const doc = new THREE.Group(); doc.position.set(17.4, .83, 14.6); doc.rotation.y = .3; root.add(doc);
  mesh(G.box, lambert(0xeee6cc), 0, 0, 0, .34, .012, .46, doc); mesh(G.box, lambert(0xb3231f), 0, .008, -.17, .3, .004, .05, doc);
  for (let i = 0; i < 6; i++) mesh(G.box, lambert(0x4a4a44), 0, .008, -.08 + i * .045, .24 - (i % 3) * .03, .004, .012, doc);
  const marker = mesh(G.cone, glow(0xffc414), 17.4, 1.5, 14.6, .09, .18, .09); marker.rotation.x = Math.PI;
  // témoin du groupe électrogène et écran du terminal
  const power = glow(0x39d98a); mesh(G.box, power, -23.2, 1.15, -11.22, .14, .14, .04);
  const screen = glow(0x1f4a4a); mesh(G.box, lambert(0x14171a), 0, 1.25, -34.3, 1.3, .8, .1); mesh(G.box, screen, 0, 1.25, -34.23, 1.18, .68, .02);
  // hélicoptère d'extraction
  const chopper = buildHeli(), heli = chopper.group; root.add(heli); heli.visible = false;

  // personnages
  const black = lambert(0x14160f);
  const npcs: Record<string, Npc> = {}, walkers: Npc[] = [];
  const person = (x: number, z: number, yaw: number, outfit: Outfit | null, seated = false, type = 0): Npc => {
    const g = new THREE.Group(), rig = buildSoldier(type, type, {}); g.add(rig.root); g.position.set(x, 0, z); g.rotation.y = yaw; root.add(g);
    if (outfit) { rig.dress(outfit, false); rig.armed(false); }
    return { g, rig, seated, anim: newAnim(x * 3), leg: 0 };
  };
  const wear = (spec: Record<string, [string, string]>) => cleanOutfit(Object.fromEntries(Object.entries(spec).map(([slot, [id, finish]]) => [slot, { id: `${slot}.${id}`, finish }])));
  npcs.sarr = person(SPOTS.sarr.x, SPOTS.sarr.z, Math.PI / 2, wear({ uniform: ['jacket', 'ranger'], pants: ['cargo', 'ranger'], helmet: ['beret', 'black'], vest: ['rig', 'coyote'], comms: ['headset', 'black'] }));
  npcs.mbarga = person(SPOTS.mbarga.x, SPOTS.mbarga.z, .5, wear({ uniform: ['field', 'olive'], pants: ['straight', 'olive'], helmet: ['cap', 'olive'], eyes: ['clear', 'black'], vest: ['none', 'olive'] }));
  npcs.lenz = person(SPOTS.lenz.x, SPOTS.lenz.z, Math.PI, wear({ uniform: ['shirt', 'coyote'], pants: ['straight', 'gray'], helmet: ['none', 'olive'], vest: ['none', 'olive'], gloves: ['none', 'olive'], knees: ['none', 'olive'] }), true);
  mesh(G.box, lambert(0x4a3b28), SPOTS.lenz.x, .43, SPOTS.lenz.z + .05, .62, .08, .6); mesh(G.box, lambert(0x4a3b28), SPOTS.lenz.x, .85, SPOTS.lenz.z + .34, .62, .8, .07);
  for (const s of [-.24, .24]) for (const t of [-.2, .28]) mesh(G.box, black, SPOTS.lenz.x + s, .2, SPOTS.lenz.z + t, .06, .4, .06);
  // patrouille visible pendant l'introduction
  for (const [i, path] of ([[[-9, -10], [9, -10]], [[14, -20], [-4, -18]], [[-22, -26], [-10, -24]], [[20, -10], [20, -2]]] as [number, number][][]).entries()) { const n = person(path[0][0], path[0][1], 0, null, false, i % 4); n.path = path; n.leg = 1; walkers.push(n); }

  // documents facultatifs posés sur une caissette, avec leur liseré
  const papers = new Map(INTEL.map(n => {
    const g = new THREE.Group(); g.position.set(n.x, 0, n.z); root.add(g);
    mesh(G.box, lambert(0x596a3c), 0, .35, 0, .5, .7, .4, g); mesh(G.box, lambert(0xe6dfc4), 0, .71, 0, .26, .012, .34, g); mesh(G.box, lambert(0x2f62a8), 0, .72, -.1, .22, .006, .05, g);
    const light = halo('key', 1, .7); g.add(light.group); return [n.id, { g, light }] as const;
  }));
  // liseré sur l'objet à utiliser maintenant (consigne, clavier, groupe, terminal, héliport)
  const beacon = halo('key', 1.7, 1.2); beacon.group.visible = false; root.add(beacon.group);
  const set = {
    npcs, keys, doc, heli,
    get opened() { return opening || open >= 1; },
    show() { root.visible = true; block(open < 1 && !opening); },
    hide() { root.visible = false; block(false); },
    reset() { papers.forEach(p => p.g.visible = true); open = 0; opening = false; door.position.x = 0; led.color.setHex(0xff3b30); doc.visible = marker.visible = true; power.color.setHex(0x39d98a); screen.color.setHex(0x1f4a4a); heli.visible = false; walkers.forEach(w => w.g.visible = false); if (root.visible) block(true); },
    openDoor(instant = false) { opening = true; led.color.setHex(0x39d98a); block(false); if (instant) { open = 1; door.position.x = -3.9; } },
    takeDocument() { doc.visible = marker.visible = false; },
    cutPower() { power.color.setHex(0x3a1512); },
    terminal(state: 'idle' | 'busy' | 'done') { screen.color.setHex(state === 'busy' ? 0xffc414 : state === 'done' ? 0x39d98a : 0x1f4a4a); },
    takeIntel(id: string) { const p = papers.get(id); if (p) p.g.visible = false; },
    mark(at: { x: number; z: number } | null) { beacon.group.visible = !!at; if (at) beacon.group.position.set(at.x, 0, at.z); },
    patrol(on: boolean) { walkers.forEach(w => w.g.visible = on); },
    update(dt: number, t: number, px: number, pz: number) {
      if (opening && open < 1) { open = Math.min(1, open + dt / 1.5); door.position.x = -3.9 * open * open * (3 - 2 * open); }
      marker.position.y = 1.5 + Math.sin(t * 4) * .06; marker.rotation.y = t * 2; chopper.spin(t); papers.forEach(p => p.light.update(t, Math.hypot(px - p.g.position.x, pz - p.g.position.z) < 2.4)); beacon.update(t, Math.hypot(px - beacon.group.position.x, pz - beacon.group.position.z) < 2.8);
      for (const n of [...Object.values(npcs), ...walkers]) {
        if (!n.g.visible) continue;
        let speed = 0;
        if (n.path) {
          const [tx, tz] = n.path[n.leg], dx = tx - n.g.position.x, dz = tz - n.g.position.z, d = Math.hypot(dx, dz);
          if (d < .2) n.leg = (n.leg + 1) % n.path.length; else { speed = 1.5; n.g.position.x += dx / d * speed * dt; n.g.position.z += dz / d * speed * dt; n.g.rotation.y = Math.atan2(dx, dz); }
        }
        const r = n.rig;
        animate(r, n.anim, { fwd: speed, side: 0, crouch: false, ready: false, reload: -1, kick: 0, flinch: 0, scan: false, air: false }, dt);
        if (n.seated) { r.root.position.y = -.43; for (let i = 0; i < 2; i++) { r.legs[i].rotation.x = -1.52; r.knees[i].rotation.x = 1.5; } r.up.rotation.x = .04; }
        if (!n.path) {
          r.aim.rotation.x = .85;
          // la tête suit le joueur quand il est tout près
          let a = 0;
          if (Math.hypot(px - n.g.position.x, pz - n.g.position.z) < 3.2) { a = Math.atan2(px - n.g.position.x, pz - n.g.position.z) - n.g.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); }
          n.look = (n.look ?? 0) + (THREE.MathUtils.clamp(a, -1.1, 1.1) - (n.look ?? 0)) * Math.min(1, dt * 5); r.head.rotation.y = n.look;
        }
      }
    },
  };
  return set;
}
