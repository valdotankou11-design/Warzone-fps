// Mise en évidence des objets utiles : liseré au sol, éclat périodique, plus net à portée.
// Chaque catégorie a sa couleur et son rythme ; rien n'éclaire la scène.
import * as THREE from 'three';

export type LootKind = 'ammo' | 'armor' | 'nade' | 'drop' | 'med' | 'key';
const STYLE: Record<LootKind, { color: number; period: number; pulse: number }> = {
  ammo: { color: 0xffd36a, period: 2.6, pulse: 1.6 }, armor: { color: 0x8cc4ff, period: 3.4, pulse: 1.1 }, nade: { color: 0xff9a5c, period: 1.9, pulse: 3.2 },
  drop: { color: 0xffe6a0, period: 2.2, pulse: 2 }, med: { color: 0x8dffc0, period: 3, pulse: 2.4 }, key: { color: 0xfff2b0, period: 1.6, pulse: 4 },
};
const ringGeo = new THREE.RingGeometry(.52, .6, 40).rotateX(-Math.PI / 2), discGeo = new THREE.CircleGeometry(.52, 32).rotateX(-Math.PI / 2), glintGeo = new THREE.OctahedronGeometry(.04);
export function halo(kind: LootKind, height = .5, radius = 1) {
  const style = STYLE[kind], group = new THREE.Group();
  const mat = (opacity: number) => new THREE.MeshBasicMaterial({ color: style.color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending });
  const ring = new THREE.Mesh(ringGeo, mat(.2)), disc = new THREE.Mesh(discGeo, mat(.06)), glint = new THREE.Mesh(glintGeo, mat(0));
  ring.position.y = .03; disc.position.y = .025; ring.scale.setScalar(radius); disc.scale.setScalar(radius); glint.position.set(.18 * radius, height, .1);
  for (const m of [ring, disc, glint]) { m.raycast = () => {}; group.add(m); }
  return {
    group,
    // near : le joueur est à portée de ramassage
    update(t: number, near: boolean) {
      const beat = .5 + .5 * Math.sin(t * style.pulse), phase = t % style.period, flash = phase < .42 ? Math.sin(phase / .42 * Math.PI) : 0;
      ring.material.opacity = near ? .55 + .25 * beat : .16 + .1 * beat; disc.material.opacity = near ? .2 : .06; ring.scale.setScalar(radius * (near ? 1.08 + .06 * beat : 1));
      glint.visible = flash > .02; glint.scale.set(flash * 3.2, flash, flash * .7); glint.material.opacity = flash * .95; glint.rotation.y = t * 3;
    },
  };
}
