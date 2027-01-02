// Décor et personnages propres aux missions 2 à 9 : posés sur une map existante, retirés à la fin de la mission.
import * as THREE from 'three';
import { scene, solids, boxes, G } from './world';
import { resetWorld } from './enemy';
import { model } from './vehicles';
import { crateParts } from './crates';
import type { Part } from './parts';
import { buildSoldier } from './soldier';
import { animate, newAnim } from './soldieranim';
import { cleanOutfit, Outfit } from './catalog';
import { halo } from './loot';
import type { Prop, Who } from './chapters';

const METAL = 0x8a9096, DARK = 0x2b2e30, WOOD = 0x6d5138, OLIVE = 0x56633a, PAPER = 0xd9cba3, RED = 0xb3231f, AMBER = 0xc9a227, WHITE = 0xd8d8d0;
const R = Math.PI / 2;
// [largeur, hauteur, profondeur] du volume qui arrête le soldat et les balles
const SOLID: Partial<Record<Prop['kind'], [number, number, number]>> = { antenna: [1.4, 2, 1.4], desk: [1.8, .9, .9], transformer: [2.6, 2.2, 1.8], terminal: [.9, 1.5, .7], post: [.3, 2.6, .3], crates: [2.2, 1.1, 1.2], markers: [2.2, 1.1, 1.2] };

function parts(p: Prop): Part[] {
  switch (p.kind) {
    case 'antenna': {
      const out: Part[] = [['box', OLIVE, 0, .5, 0, 1.4, 1, 1.4], ['cyl', METAL, 0, 4, 0, .1, 6.2, .1], ['cyl', WHITE, 0, 5.4, .3, .8, .12, .8, R], ['ball', RED, 0, 7.2, 0, .14, .14, .14]];
      for (let y = 2; y < 6.5; y += .9) out.push(['box', DARK, 0, y, 0, 1.2, .05, .05], ['box', DARK, 0, y + .3, 0, .05, .05, .9]);
      return out;
    }
    case 'desk': return [['box', WOOD, 0, .84, 0, 1.8, .09, .9], ['box', DARK, -.75, .4, 0, .1, .8, .8], ['box', DARK, .75, .4, 0, .1, .8, .8], ['box', 0x777b80, -.35, .9, .05, .42, .05, .56], ['box', PAPER, .4, .9, .1, .3, .02, .42], ['box', PAPER, .45, .915, -.05, .28, .02, .4, 0, .4], ['cyl', METAL, .7, 1, -.25, .06, .22, .06]];
    case 'cell': { const out: Part[] = [['box', DARK, 0, 2.36, 0, 2.4, .12, .16], ['box', DARK, 0, .06, 0, 2.4, .12, .16]]; for (let x = -1.1; x <= 1.15; x += .24) out.push(['cyl', METAL, x, 1.2, 0, .035, 2.3, .035]); return out; }
    case 'transformer': {
      const out: Part[] = [['box', 0x9a968b, 0, .12, 0, 3, .24, 2.2], ['box', 0x6d7a68, 0, 1.15, 0, 2.2, 1.8, 1.4]];
      for (let x = -.9; x <= .95; x += .3) out.push(['box', 0x515d4e, x, 1.1, .76, .12, 1.5, .14], ['box', 0x515d4e, x, 1.1, -.76, .12, 1.5, .14]);
      for (const x of [-.7, 0, .7]) { out.push(['cyl', 0x7a4234, x, 2.35, 0, .11, .6, .11], ['ball', METAL, x, 2.72, 0, .11, .11, .11]); for (let y = 2.16; y < 2.6; y += .12) out.push(['cyl', 0x8a4b3a, x, y, 0, .17, .035, .17]); }
      out.push(['box', AMBER, 0, 1.4, .85, .5, .4, .03]); return out;
    }
    case 'terminal': return [['box', DARK, 0, .6, 0, .9, 1.2, .6], ['box', 0x41464a, 0, 1.24, .06, .95, .08, .7], ['box', DARK, 0, 1.6, -.18, .8, .52, .08], ['box', 0x1f6a5a, 0, 1.6, -.13, .7, .42, .02], ['box', AMBER, .3, 1.3, .2, .08, .04, .08]];
    case 'post': return [['cyl', METAL, 0, 1.5, 0, .07, 3, .07], ['box', 0x9a968b, 0, .06, 0, 1.1, .12, 1.1]];
    case 'helipad': { const out: Part[] = [['cyl', 0x4a4c44, 0, .03, 0, 4, .05, 4]]; for (const x of [-1, 1]) out.push(['box', WHITE, x, .07, 0, .35, .02, 2.6]); out.push(['box', WHITE, 0, .072, 0, 2, .02, .35]); return out; }
    case 'crates': return crateParts(2.2, 1.1, 1.2, true);
    case 'markers': {
      const out = crateParts(2.2, .7, 1.2, true);
      for (let i = 0; i < 5; i++) out.push(['box', 0xb9b6ac, -.8 + i * .4, 1, 0, .16, .62, .16], ['box', RED, -.8 + i * .4, 1.34, 0, .17, .08, .17], ['box', DARK, -.8 + i * .4, 1.1, .09, .1, .14, .01]);
      return out;
    }
    case 'civil-line': { const out: Part[] = [['cyl', METAL, 0, 2.4, -2.2, .14, 4.8, .14], ['cyl', METAL, 0, 2.4, 2.2, .14, 4.8, .14], ['box', AMBER, 0, 1.5, 2.34, .5, .5, .03]]; for (const y of [3.9, 4.5]) out.push(['box', DARK, 0, y, 0, .07, .07, 4.4], ['box', METAL, 0, y, -2.2, .8, .08, .08], ['box', METAL, 0, y, 2.2, .8, .08, .08]); return out; }
    default: return [];
  }
}

const glow = (c: number, opacity = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: opacity < 1, opacity, depthWrite: opacity >= 1, side: THREE.DoubleSide });
const wear = (spec: Record<string, [string, string]>) => cleanOutfit(Object.fromEntries(Object.entries(spec).map(([slot, [id, finish]]) => [slot, { id: `${slot}.${id}`, finish }])));
const CIVIL = (top: string, legs: string) => wear({ uniform: ['shirt', top], pants: ['straight', legs], helmet: ['none', 'olive'], vest: ['none', 'olive'], gloves: ['none', 'olive'], knees: ['none', 'olive'], comms: ['none', 'black'] });
const LOOKS: Record<Who, Outfit> = {
  mbarga: wear({ uniform: ['field', 'olive'], pants: ['straight', 'olive'], helmet: ['none', 'olive'], vest: ['none', 'olive'] }),
  lenz: CIVIL('coyote', 'gray'), calder: wear({ uniform: ['jacket', 'black'], pants: ['cargo', 'black'], helmet: ['beret', 'black'], vest: ['rig', 'black'] }),
  ingenieur1: CIVIL('bluegray', 'black'), ingenieur2: CIVIL('gray', 'coyote'), civil1: CIVIL('bluegray', 'gray'), civil2: CIVIL('coyote', 'black'), civil3: CIVIL('gray', 'black'),
};
export type Person = { who: Who; g: THREE.Group; rig: ReturnType<typeof buildSoldier>; anim: ReturnType<typeof newAnim>; speed: number; crouch: boolean };

export function createChapterSet() {
  const root = new THREE.Group(); scene.add(root);
  const mine: THREE.Mesh[] = [], myBoxes: THREE.Box3[] = [];
  const props = new Map<string, { def: Prop; g: THREE.Group; light?: ReturnType<typeof halo> }>();
  const people = new Map<Who, Person>();
  const beacon = halo('key', 1.7, 1.2); beacon.group.visible = false; root.add(beacon.group);
  function block(x: number, z: number, w: number, h: number, d: number) {
    const m = new THREE.Mesh(G.box); m.position.set(x, h / 2, z); m.scale.set(w, h, d); m.visible = false; m.userData.hidden = true; root.add(m); m.updateMatrixWorld();
    const b = new THREE.Box3().setFromObject(m); mine.push(m); myBoxes.push(b); solids.push(m); boxes.push(b); return m;
  }
  function clear() {
    for (const m of mine) { const i = solids.indexOf(m); if (i >= 0) solids.splice(i, 1); }
    for (const b of myBoxes) { const i = boxes.indexOf(b); if (i >= 0) boxes.splice(i, 1); }
    mine.length = myBoxes.length = 0; root.clear(); props.clear(); people.clear(); root.add(beacon.group); beacon.group.visible = false; resetWorld();
  }
  return {
    root, people, props, clear,
    build(list: Prop[]) {
      for (const def of list) {
        const g = new THREE.Group(); g.position.set(def.x, 0, def.z); root.add(g); const entry: { def: Prop; g: THREE.Group; light?: ReturnType<typeof halo> } = { def, g }; props.set(def.id, entry);
        const p = parts(def); if (p.length) model(p, 0, 0, 0, g);
        const s = SOLID[def.kind];
        if (s) block(def.x, def.z, ...s);
        if (def.kind === 'civil-line') for (const dz of [-2.2, 2.2]) block(def.x, def.z + dz, .35, 4.8, .35);
        if (def.kind === 'fire') {
          for (let i = 0; i < 9; i++) { const f = new THREE.Mesh(G.cone, glow([0xff5a00, 0xff9b1a, 0xffd860][i % 3], .82)); const a = i * 2.4, d = (i % 3) * .55 + (i > 5 ? .4 : 0); f.position.set(Math.cos(a) * d, .6 - (i % 3) * .14, Math.sin(a) * d); f.scale.set(.5 - (i % 3) * .12, 1.5 - (i % 3) * .34, .5 - (i % 3) * .12); f.raycast = () => {}; g.add(f); }
          const l = new THREE.PointLight(0xff7a20, 14, 12, 1.6); l.position.y = 1.4; g.add(l); g.visible = false;
        }
        if (def.kind === 'searchlight') {
          const disc = new THREE.Mesh(new THREE.CircleGeometry(2.6, 28), glow(0xfff2b8, .3)); disc.rotation.x = -R; disc.position.y = .05; disc.name = 'spot'; g.add(disc);
          const beam = new THREE.Mesh(new THREE.ConeGeometry(2.6, 9, 24, 1, true), glow(0xfff2b8, .09)); beam.name = 'beam'; g.add(beam);
          model([['cyl', DARK, 0, 4.5, 0, .14, 9, .14], ['box', METAL, 0, 9.1, 0, .6, .45, .6]], 0, 0, 0, g); block(def.x, def.z, .35, 9, .35);
          for (const o of [disc, beam]) o.raycast = () => {};
        }
        if (def.kind === 'post') { const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.4, .85), glow(0xd8d8d0)); flag.position.set(.75, 2.5, 0); flag.name = 'flag'; g.add(flag); const ring = new THREE.Mesh(new THREE.TorusGeometry(3.6, .07, 6, 40), glow(0xd8d8d0, .7)); ring.rotation.x = -R; ring.position.y = .08; ring.name = 'ring'; ring.raycast = () => {}; g.add(ring); }
      }
      resetWorld();
    },
    person(who: Who, x: number, z: number, yaw = 0) {
      const g = new THREE.Group(), rig = buildSoldier(0, 0, {}); g.add(rig.root); g.position.set(x, 0, z); g.rotation.y = yaw; root.add(g);
      rig.dress(LOOKS[who], false); rig.armed(false); rig.root.traverse(o => { o.userData.enemy = undefined; });
      const p = { who, g, rig, anim: newAnim(x * 3), speed: 0, crouch: false }; people.set(who, p); return p;
    },
    color(id: string, part: string, c: number) { const o = props.get(id)?.g.getObjectByName(part) as THREE.Mesh | undefined; if (o) (o.material as THREE.MeshBasicMaterial).color.setHex(c); },
    // le transformateur saboté noircit et penche
    wreck(id: string) { const e = props.get(id); if (!e) return; e.g.rotation.z = .08; e.g.traverse(o => { if (o instanceof THREE.Mesh) o.material = glow(0x17120e); }); },
    mark(at: { x: number; z: number } | null) { beacon.group.visible = !!at; if (at) beacon.group.position.set(at.x, 0, at.z); },
    update(dt: number, t: number, px: number, pz: number) {
      beacon.update(t, Math.hypot(px - beacon.group.position.x, pz - beacon.group.position.z) < 2.8);
      for (const e of props.values()) if (e.def.kind === 'fire' && e.g.visible) e.g.children.forEach((f, i) => { if (f instanceof THREE.Mesh) { f.scale.y = (1.5 - (i % 3) * .34) * (1 + Math.sin(t * 11 + i * 2) * .18); f.rotation.y = t * (1 + i % 3); } });
      for (const p of people.values()) {
        animate(p.rig, p.anim, { fwd: p.speed, side: 0, crouch: p.crouch, ready: false, reload: -1, kick: 0, flinch: 0, scan: false, air: false }, dt);
        p.rig.aim.rotation.x = .85;
      }
    },
  };
}
