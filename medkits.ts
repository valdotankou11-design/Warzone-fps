// Modèles 3D des trousses de soins (visibles tant qu'il reste une charge)
import * as THREE from 'three';
import { scene } from './world';
import { merge, Part } from './parts';
import { worldSolid } from './vehicles';
import { halo } from './loot';
import type { Healer } from './healing';

const R = Math.PI / 2;
// mallette : coque claire, joint, croix sur le couvercle et la face, poignée et loquets
const kit = (): Part[] => {
  const p: Part[] = [['box', 0xe8e8e0, 0, .2, 0, .7, .3, .46], ['box', 0x9a9c96, 0, .21, 0, .72, .025, .48], ['box', 0xc92f2f, 0, .36, 0, .34, .02, .1], ['box', 0xc92f2f, 0, .362, 0, .1, .02, .34],
    ['box', 0xc92f2f, 0, .2, .232, .2, .06, .006], ['box', 0xc92f2f, 0, .2, .233, .06, .2, .006], ['cyl', 0x2b2e30, 0, .44, -.12, .022, .24, .022, 0, 0, R]];
  for (const s of [-.11, .11]) p.push(['box', 0x2b2e30, s, .4, -.12, .03, .08, .03]);
  for (const s of [-.24, .24]) p.push(['box', 0x5d6266, s, .24, .245, .07, .09, .03]);
  for (const x of [-.33, .33]) for (const y of [.07, .33]) p.push(['box', 0x56633a, x, y, 0, .06, .05, .48]);
  return p;
};
export function createMedkits(items: Healer[]) {
  const geo = merge(kit());
  const models = items.map(h => {
    const g = new THREE.Group(), prop = new THREE.Mesh(geo, worldSolid), light = halo('med', .55); g.position.set(h.x, 0, h.z); scene.add(g); g.add(prop, light.group); prop.castShadow = false;
    return { g, prop, light };
  });
  return (time: number, at?: { x: number; z: number }) => models.forEach((m, i) => {
    m.g.visible = items[i].charges > 0; if (!m.g.visible) return;
    m.prop.position.y = .03 + Math.sin(time * 2 + i) * .025; m.prop.rotation.y = time * .6 + i;
    m.light.update(time + i, !!at && Math.hypot(at.x - items[i].x, at.z - items[i].z) < 2.6);
  });
}
