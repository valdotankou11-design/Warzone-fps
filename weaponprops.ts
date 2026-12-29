// Armes au sol ou sur une table : modèle réel de l'arme, reflet discret et liseré au sol
import * as THREE from 'three';
import { scene } from './world';
import { buildGun } from './gunmodels';
import { merge, solid } from './parts';
import type { WeaponStock, Ground } from './weaponstock';

const TABLE = () => merge([['box', 0x6b5334, 0, .74, 0, 1.3, .08, .65], ...[-1, 1].flatMap(i => [-1, 1].map(j => ['box', 0x2f3328, i * .56, .36, j * .25, .08, .72, .08] as ['box', number, number, number, number, number, number, number])),
  ['box', 0x596a3c, 0, .24, 0, 1.0, .26, .5], ['box', 0xffc414, 0, .24, .256, .4, .06, .004]]);
export function createWeaponProps(stock: WeaponStock) {
  let table: THREE.BufferGeometry | null = null;
  const made = new Map<Ground, { g: THREE.Group; gun: THREE.Group; ring: THREE.Mesh; glint: THREE.Mesh }>();
  const ringGeo = new THREE.RingGeometry(.5, .56, 32).rotateX(-Math.PI / 2), glintGeo = new THREE.OctahedronGeometry(.035);
  const make = (i: Ground) => {
    const g = new THREE.Group(); scene.add(g);
    if (i.table) g.add(new THREE.Mesh(table ??= TABLE(), solid));
    const gun = buildGun(i.id).group; gun.rotation.set(0, Math.PI / 2, Math.PI / 2); gun.position.y = i.table ? .81 : .05; g.add(gun);
    const glow = () => new THREE.MeshBasicMaterial({ color: 0xffe6a0, transparent: true, opacity: .2, depthWrite: false, blending: THREE.AdditiveBlending });
    const ring = new THREE.Mesh(ringGeo, glow()), glint = new THREE.Mesh(glintGeo, glow()); ring.position.y = i.table ? .79 : .02; glint.position.y = gun.position.y + .08; g.add(ring, glint);
    for (const o of [ring, glint]) o.raycast = () => {};
    const view = { g, gun, ring, glint }; made.set(i, view); return view;
  };
  const free = (i: Ground) => { const v = made.get(i)!; v.g.removeFromParent(); (v.ring.material as THREE.Material).dispose(); (v.glint.material as THREE.Material).dispose(); made.delete(i); };
  return {
    update(time: number, near?: Ground) {
      for (const i of made.keys()) if (!stock.items.includes(i)) free(i);
      stock.items.forEach((i, n) => {
        const v = made.get(i) ?? make(i);
        v.g.position.set(i.x, i.y, i.z); v.g.visible = i.table || i.active; v.gun.visible = v.ring.visible = i.active;
        // éclat bref toutes les trois secondes ; liseré plus net quand on peut ramasser
        const t = (time + n * .7) % 3, flash = t < .45 ? Math.sin(t / .45 * Math.PI) : 0;
        v.glint.visible = i.active && flash > 0; v.glint.scale.set(flash * 3, flash, flash * .6); (v.glint.material as THREE.MeshBasicMaterial).opacity = flash * .9;
        (v.ring.material as THREE.MeshBasicMaterial).opacity = i === near ? .34 + Math.sin(time * 5) * .1 : .1 + Math.sin(time * 2 + n) * .04;
      });
    },
  };
}
