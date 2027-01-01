// L'année en chiffres géants : quatre chiffres indépendants, faits de segments réutilisables.
// Au changement d'année, seuls les chiffres concernés se métamorphosent ; le reste de la map ne bouge pas.
import * as THREE from 'three';
import { mat } from './world';
import { chamfer } from './forms';
import { EVENT } from './event';
import { plan, Step, Seg, SLOTS, W, H, T, length, DIGITS } from './yearplan';

const GAP = .95, BASE = .9, ease = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
type Piece = { g: THREE.Group; body: THREE.Mesh; lamps: THREE.Mesh };

export function createYearSign(x: number, z: number, parent: THREE.Object3D, first: number) {
  const root = new THREE.Group(); root.position.set(x, 0, z); parent.add(root);
  const gold = (mat(EVENT.colors.digit, 'metal') as THREE.MeshStandardMaterial).clone(); gold.emissive.setHex(EVENT.colors.digit); gold.emissiveIntensity = .05;
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff0c0 }), haloMat = new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: .05, depthWrite: false, blending: THREE.AdditiveBlending });
  // géométries partagées par tous les segments : une couchée, une debout
  const geo = [true, false].map(flat => {
    const len = length(flat), body = chamfer(flat ? len : T, flat ? T : len, .34, .04), lamps: THREE.BufferGeometry[] = [], bulb = new THREE.SphereGeometry(.055, 8, 6);
    for (let t = -len / 2 + .15; t < len / 2; t += .3) for (const face of [-.2, .2]) lamps.push(bulb.clone().translate(flat ? t : 0, flat ? 0 : t, face));
    return { body, lamps: merged(lamps), halo: new THREE.BoxGeometry(flat ? len + .2 : T + .2, flat ? T + .2 : len + .2, .42) };
  });
  const piece = (parentG: THREE.Object3D, flat: boolean): Piece => {
    const s = geo[flat ? 0 : 1], g = new THREE.Group(), body = new THREE.Mesh(s.body, gold), lamps = new THREE.Mesh(s.lamps, lampMat), halo = new THREE.Mesh(s.halo, haloMat);
    body.castShadow = true; lamps.raycast = halo.raycast = () => {}; g.add(body, lamps, halo); parentG.add(g); return { g, body, lamps };
  };
  let text = '', slots: THREE.Group[] = [], pieces: Map<Seg, Piece>[] = [];
  let morph: null | { t: number; from: string; to: string; moving: { digit: number; step: Step; p: Piece }[] } = null;
  const width = (n: number) => n * W + (n - 1) * GAP;
  const put = (p: Piece, s: Seg) => { p.g.position.set(SLOTS[s].x, BASE + SLOTS[s].y, 0); p.g.rotation.set(0, 0, 0); p.g.scale.setScalar(1); };
  function build(value: string) {
    for (const g of slots) root.remove(g);
    text = value; morph = null;
    slots = [...value].map((ch, i) => { const g = new THREE.Group(); g.position.x = -width(value.length) / 2 + i * (W + GAP) + W / 2; root.add(g); return g; });
    pieces = [...value].map((ch, i) => new Map(([...DIGITS[ch]] as Seg[]).map(s => { const p = piece(slots[i], SLOTS[s].flat); put(p, s); return [s, p]; })));
  }
  build(String(first));
  return {
    root,
    get year() { return Number(text); },
    get busy() { return !!morph; },
    // animate = false : affichage direct (arrivée sur la map)
    set(year: number, animate = true) {
      const next = String(year);
      if (next === (morph?.to ?? text)) return false;
      if (!animate || next.length !== text.length) { build(next); return true; }
      if (morph) build(morph.to);
      const moving: NonNullable<typeof morph>['moving'] = [];
      [...next].forEach((ch, i) => {
        if (ch === text[i]) return;
        for (const step of plan(text[i], ch).steps) {
          let p = step.from ? pieces[i].get(step.from)! : piece(slots[i], SLOTS[step.to!].flat);
          if (!step.from) { put(p, step.to!); p.g.scale.setScalar(.001); }
          moving.push({ digit: i, step, p });
        }
      });
      morph = { t: 0, from: text, to: next, moving };
      return true;
    },
    update(dt: number) {
      if (!morph) return;
      morph.t += dt; const u = morph.t / EVENT.effects.transitionSeconds;
      // 1. l'ancien chiffre s'illumine · 2. métamorphose · 3. le nouveau prend sa forme et s'apaise
      const glow = u < .22 ? u / .22 : Math.max(0, 1 - (u - .75) / .25);
      gold.emissiveIntensity = .05 + glow * 1.1; haloMat.opacity = .05 + glow * .45;
      const k = ease((u - .22) / .53);
      for (const m of morph.moving) {
        const { step, p } = m, g = p.g;
        if (step.kind === 'move') {
          const a = SLOTS[step.from!], b = SLOTS[step.to!], turn = a.flat === b.flat ? 0 : (a.flat ? -1 : 1) * Math.PI / 2;
          g.position.set(a.x + (b.x - a.x) * k, BASE + a.y + (b.y - a.y) * k, Math.sin(k * Math.PI) * .9);
          g.rotation.z = turn * k;
          // en tournant, le segment prend la longueur de sa nouvelle place
          const s = 1 + (length(b.flat) / length(a.flat) - 1) * k; g.scale.set(a.flat ? s : 1, a.flat ? 1 : s, 1);
        } else if (step.kind === 'grow') {
          const s = SLOTS[step.to!], over = k < 1 ? k * (1 + .35 * Math.sin(k * Math.PI)) : 1;
          g.scale.set(s.flat ? Math.max(.001, over) : Math.max(.001, k), s.flat ? Math.max(.001, k) : Math.max(.001, over), Math.max(.001, k));
        } else if (step.kind === 'drop') {
          const s = SLOTS[step.from!];
          g.position.set(s.x + s.x * k, BASE + s.y + Math.sin(k * Math.PI) * .6 - k * k * .6, k * 1.4);
          g.rotation.set(k * 2.4, 0, k * 1.6 * (s.x < 0 ? 1 : -1)); g.scale.setScalar(Math.max(.001, 1 - k));
        } else g.position.z = Math.sin(k * Math.PI) * .12;
      }
      if (u >= 1) { const to = morph.to; build(to); gold.emissiveIntensity = .05; haloMat.opacity = .22; }
    },
  };
}
// fusion de sphères indexées en une seule géométrie
function merged(list: THREE.BufferGeometry[]) {
  const pos: number[] = [];
  for (const g of list) pos.push(...g.toNonIndexed().getAttribute('position').array);
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); return out;
}
export const signWidth = (digits = 4) => digits * W + (digits - 1) * GAP;
export { H };
