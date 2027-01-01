// Les propulseurs des bottes : modules mécaniques (géométrie) et flammes brèves à chaque impulsion.
import * as THREE from 'three';
import { Part, limb } from './parts';

const SHELL = 0x2c3136, NOZZLE = 0x6a737c, VENT = 0x0c0e10, LED = 0x58e0c8, CABLE = 0x14171a;
// repère du tibia : la semelle est à y = -0,464 ; les modules sont au talon et ne passent pas sous le sol
export function thrusterParts(shell = SHELL): Part[] {
  const p: Part[] = [['box', CABLE, 0, -.2, -.012, .168, .022, .178], ['box', shell, 0, -.335, -.118, .15, .03, .03]];
  for (const s of [-.062, .062]) p.push(
    ['box', shell, s, -.385, -.128, .052, .115, .048], ['box', VENT, s, -.372, -.154, .032, .008, .006], ['box', VENT, s, -.392, -.154, .032, .008, .006],
    ['cyl', NOZZLE, s, -.45, -.13, .023, .026, .023], ['cyl', VENT, s, -.462, -.13, .015, .004, .015], ['box', LED, s, -.342, -.153, .016, .012, .004],
    limb(CABLE, [s, -.33, -.13], [s * 1.25, -.2, -.095], .01));
  return p;
}
let shared: { core: THREE.BufferGeometry; outer: THREE.BufferGeometry; mats: THREE.MeshBasicMaterial[] } | undefined;
const flameAssets = () => shared ??= {
  core: new THREE.ConeGeometry(.018, .2, 8, 1, true).rotateX(Math.PI).translate(0, -.1, 0),
  outer: new THREE.ConeGeometry(.042, .34, 10, 1, true).rotateX(Math.PI).translate(0, -.17, 0),
  mats: [0xeafffb, 0x35c8e8].map((c, i) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: i ? .55 : .95, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })),
};
// quatre flammes (deux par botte) accrochées aux genoux ; invisibles hors impulsion
export function createFlames(knees: THREE.Object3D[]) {
  const a = flameAssets(), flames: THREE.Group[] = [];
  for (const knee of knees) for (const s of [-.062, .062]) {
    const g = new THREE.Group(); g.position.set(s, -.462, -.13); g.visible = false;
    for (const [geo, m] of [[a.core, a.mats[0]], [a.outer, a.mats[1]]] as const) { const mesh = new THREE.Mesh(geo, m); mesh.raycast = () => {}; g.add(mesh); }
    knee.add(g); flames.push(g);
  }
  return (power: number) => flames.forEach((g, i) => { g.visible = power > .03; if (g.visible) g.scale.set(1 + power * .7, power * (1.5 + .35 * Math.sin(performance.now() / 23 + i * 2)), 1 + power * .7); });
}
