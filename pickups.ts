// Modèles 3D des munitions, gilets et grenades (géométries et matériaux partagés)
import * as THREE from 'three';
import { scene, box } from './world';
import type { Item, SupplyManager } from './supplies';
const LOOK = { ammo: [0x56633a, 0xffc414], armor: [0x3d5a78, 0xe8e8e0], nade: [0x2f4a22, 0xc92f2f], drop: [0x6d5138, 0xffc414] };
export function createPickups(supplies: SupplyManager) {
  const models = new Map<Item, THREE.Group>();
  const make = (i: Item) => {
    const g = new THREE.Group(); scene.add(g); models.set(i, g);
    if (i.kind === 'station') return g; // caisses fixes déjà dans le décor
    const [a, b] = LOOK[i.kind], s = i.kind === 'drop' ? .6 : 1;
    for (const m of [box(0, 0, .7 * s, .35 * s, .45 * s, a, .05, false, g), box(0, 0, .72 * s, .08 * s, .47 * s, b, .05 + .15 * s, false, g)]) m.castShadow = false;
    return g;
  };
  return (time: number) => supplies.items.forEach(i => {
    const g = models.get(i) ?? make(i); g.visible = i.charges > 0; g.position.set(i.x, 0, i.z); g.rotation.y = time;
  });
}
