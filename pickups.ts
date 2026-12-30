// Modèles 3D des munitions, gilets, grenades et sacs abandonnés, mis en évidence selon leur catégorie
import * as THREE from 'three';
import { scene } from './world';
import { merge, Part } from './parts';
import { worldSolid } from './vehicles';
import { halo, LootKind } from './loot';
import type { Item, SupplyManager } from './supplies';

const R = Math.PI / 2;
const DARK = 0x1c1e18, METAL = 0x8a9096, BRASS = 0xc9a227, OLIVE = 0x56633a, WOOD = 0x7a5c34;
// caisse à munitions : couvercle, loquets, poignée, pochoir jaune et cartouches posées dessus
const ammo = (): Part[] => {
  const p: Part[] = [['box', OLIVE, 0, .2, 0, .66, .3, .38], ['box', 0x4a5631, 0, .38, 0, .7, .08, .42], ['box', DARK, 0, .44, 0, .3, .03, .06], ['box', BRASS, 0, .21, .195, .42, .1, .01], ['box', DARK, -.1, .21, .203, .03, .06, .005], ['box', DARK, .02, .21, .203, .1, .025, .005], ['box', DARK, .13, .21, .203, .03, .06, .005]];
  for (const s of [-.24, .24]) p.push(['box', METAL, s, .34, .215, .07, .12, .03], ['box', METAL, s, .34, -.215, .07, .1, .03]);
  for (const s of [-1, 1]) p.push(['box', DARK, s * .34, .24, 0, .03, .05, .24]);
  for (let i = 0; i < 4; i++) p.push(['cyl', BRASS, -.2 + i * .07, .45, -.12, .022, .11, .022, R], ['cone', 0x9a6a3a, -.2 + i * .07, .45, -.04, .022, .05, .022, R]);
  return p;
};
// gilet pare-balles sur son support : plastron, bretelles, poches et boucles
const armor = (): Part[] => {
  const p: Part[] = [['box', 0x3d5a78, 0, .52, 0, .5, .5, .22], ['box', 0x34506c, 0, .52, .13, .38, .36, .05], ['box', 0x9a9c9e, 0, .66, .16, .2, .06, .01], ['cyl', DARK, 0, .16, 0, .03, .3, .03], ['box', DARK, 0, .03, 0, .4, .05, .3]];
  for (const s of [-.18, .18]) p.push(['box', 0x2b425a, s, .83, 0, .1, .14, .2], ['box', METAL, s, .77, .12, .08, .04, .03]);
  for (let i = -1; i <= 1; i++) p.push(['box', 0x2b425a, i * .13, .4, .17, .11, .16, .06], ['box', DARK, i * .13, .47, .205, .1, .02, .01]);
  return p;
};
// caisse de grenades ouverte : quatre grenades avec cuillère et goupille
const nade = (): Part[] => {
  const p: Part[] = [['box', WOOD, 0, .1, 0, .62, .16, .42], ['box', 0x5e4526, 0, .2, .2, .64, .05, .03], ['box', 0x5e4526, 0, .2, -.2, .64, .05, .03], ['box', WOOD, 0, .34, -.27, .62, .34, .03, -.35], ['box', 0xc92f2f, 0, .1, .215, .3, .07, .01]];
  for (const s of [-.31, .31]) p.push(['box', 0x5e4526, s, .2, 0, .03, .05, .42]);
  for (const x of [-.17, .17]) for (const z of [-.09, .09]) p.push(['ball', 0x2f4a22, x, .27, z, .095, .115, .095], ['cyl', METAL, x, .39, z, .035, .06, .035], ['box', METAL, x + .06, .36, z, .025, .13, .03, 0, 0, .35], ['cyl', BRASS, x - .05, .42, z, .03, .008, .03, R]);
  return p;
};
// sac de matériel abandonné : sangles, rabat et poche
const drop = (): Part[] => [['box', 0x6d5138, 0, .2, 0, .5, .34, .3], ['box', 0x5c432f, 0, .39, .02, .52, .08, .34], ['box', 0x5c432f, 0, .17, .17, .3, .2, .06], ['box', DARK, -.15, .22, .175, .05, .36, .02], ['box', DARK, .15, .22, .175, .05, .36, .02], ['box', BRASS, -.15, .3, .19, .07, .05, .01], ['box', BRASS, .15, .3, .19, .07, .05, .01], ['cyl', 0x56633a, 0, .5, -.04, .09, .46, .09, 0, 0, R]];
const BUILD = { ammo, armor, nade, drop } as const;
const cache = new Map<string, THREE.BufferGeometry>();
export function createPickups(supplies: SupplyManager) {
  const views = new Map<Item, { g: THREE.Group; prop?: THREE.Mesh; light?: ReturnType<typeof halo> }>();
  const make = (i: Item) => {
    const g = new THREE.Group(); scene.add(g); const view: { g: THREE.Group; prop?: THREE.Mesh; light?: ReturnType<typeof halo> } = { g }; views.set(i, view);
    if (i.kind === 'station') return view; // caisses fixes déjà dans le décor
    const kind = i.kind as keyof typeof BUILD;
    view.prop = new THREE.Mesh(cache.get(kind) ?? cache.set(kind, merge(BUILD[kind]())).get(kind)!, worldSolid); view.prop.castShadow = false;
    view.light = halo(kind as LootKind, kind === 'armor' ? .9 : .55); g.add(view.prop, view.light.group);
    return view;
  };
  return (time: number, at?: { x: number; z: number }) => supplies.items.forEach((i, n) => {
    const v = views.get(i) ?? make(i); v.g.visible = i.charges > 0; v.g.position.set(i.x, 0, i.z);
    if (!v.prop || !v.light || !v.g.visible) return;
    // l'objet tourne et flotte à peine : lisible sans cesser d'avoir l'air posé
    v.prop.rotation.y = time * .6 + n; v.prop.position.y = .03 + Math.sin(time * 1.8 + n) * .025;
    v.light.update(time + n * .7, !!at && Math.hypot(at.x - i.x, at.z - i.z) < 2.6);
  });
}
