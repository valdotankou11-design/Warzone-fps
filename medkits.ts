// Modèles 3D des trousses de soins (visibles tant qu'il reste une charge)
import * as THREE from 'three';
import { scene, box } from './world';
import type { Healer } from './healing';
export function createMedkits(items: Healer[]) {
  const models = items.map(h => {
    const g = new THREE.Group(); g.position.set(h.x, 0, h.z); scene.add(g);
    for (const m of [box(0, 0, .8, .4, .55, 0xe8e8e0, .05, false, g), box(0, 0, .44, .04, .12, 0xc92f2f, .45, false, g), box(0, 0, .12, .045, .4, 0xc92f2f, .45, false, g)]) m.castShadow = false;
    return g;
  });
  return (time: number) => models.forEach((g, i) => { g.visible = items[i].charges > 0; g.position.y = Math.sin(time * 2 + i) * .04 + .04; g.rotation.y = time * .8; });
}
