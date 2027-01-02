import * as THREE from 'three';
import { weathered } from './surface';
import { kindOf, Kind, KIND, lit } from './matter';
import { chamfer, rugged, ragged, limbGeometry, bagGeometry, pine, conifer, peak, tuftGeometry, mesa, dome, curved } from './forms';
export const scene = new THREE.Scene();
scene.background = new THREE.Color(0x7fb4ea); scene.fog = new THREE.Fog(0xbdd6ea, 45, 170);
scene.add(new THREE.HemisphereLight(0xdcefff, 0x8a7550, 1));
lit(scene, .6);
const sun = new THREE.DirectionalLight(0xffe2b0, 2); sun.position.set(20, 40, 10); sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .06; scene.add(sun);
export const solids: THREE.Mesh[] = [], boxes: THREE.Box3[] = [];
const geo = new THREE.BoxGeometry(1, 1, 1), mats = new Map<number, THREE.Material>();
export function mat(c: number, kind?: Kind): THREE.Material {
  const k = kind ? KIND[kind] : kindOf(c), key = c + k * 0x1000000;
  let m = mats.get(key);
  if (!m) { m = new THREE.MeshStandardMaterial({ color: c }); m.userData.kind = { value: k }; mats.set(key, weathered(m)); }
  return m;
}
export const statics = new THREE.Group(); scene.add(statics);
export const baseMap = new THREE.Group(); scene.add(baseMap); // décor propre à la base d'origine
export const G: Record<string, THREE.BufferGeometry> & { box: THREE.BufferGeometry; cyl: THREE.BufferGeometry; cone: THREE.BufferGeometry; rock: THREE.BufferGeometry; ball: THREE.BufferGeometry } = {
  box: geo, cyl: new THREE.CylinderGeometry(1, 1, 1, 16), cone: ragged(14), rock: rugged(new THREE.IcosahedronGeometry(1, 2), .3), ball: new THREE.SphereGeometry(1, 16, 11),
  mesa: mesa(), strata: mesa(true), pine: pine(), conifer: conifer(), peak: peak(), snowcap: peak(true), tuft: tuftGeometry(), limb: limbGeometry(), bag: bagGeometry(), ring: new THREE.TorusGeometry(1, .14, 6, 18), dome: dome(), plate: curved(), backplate: curved(true),
};
// géométrie définitive d'un décor, placée dans son repère : les boîtes y gagnent des arêtes adoucies
export function placed(o: THREE.Mesh) {
  o.updateMatrix();
  if (o.geometry !== geo) return (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrix);
  const { x, y, z } = o.scale, small = Math.min(x, y, z);
  return chamfer(x, y, z, small < .06 ? small * .2 : Math.min(.035, small * .12)).applyMatrix4(new THREE.Matrix4().compose(o.position, o.quaternion, new THREE.Vector3(1, 1, 1)));
}
export function shape(g: THREE.BufferGeometry, c: number, x: number, y: number, z: number, w: number, h: number, d: number, parent: THREE.Object3D = statics) {
  const m = new THREE.Mesh(g, mat(c)); m.position.set(x, y, z); m.scale.set(w, h, d); parent.add(m); return m;
}
export function box(x: number, z: number, w: number, h: number, d: number, c: number, y = 0, solid = true, parent: THREE.Object3D = statics) {
  const m = new THREE.Mesh(geo, mat(c)); m.scale.set(w, h, d); m.position.set(x, y + h / 2, z);
  m.castShadow = m.receiveShadow = true; parent.add(m);
  if (solid) { m.updateMatrixWorld(); solids.push(m); boxes.push(new THREE.Box3().setFromObject(m)); }
  return m;
}
export const collider = (x: number, z: number, w: number, h: number, d: number, y = 0) => { const m = box(x, z, w, h, d, 0, y); m.userData.hidden = true; m.visible = false; };
