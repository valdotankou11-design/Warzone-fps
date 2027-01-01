// Modèle de la grenade et aperçu de la trajectoire
import * as THREE from 'three';
import { merge, solid } from './parts';

export function grenadeModel() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(merge([
    ['ball', 0x3f5230, 0, 0, 0, .045, .056, .045],
    ['cyl', 0x2c3a22, 0, 0, 0, .0462, .007, .0462], ['cyl', 0x2c3a22, 0, .022, 0, .042, .005, .042], ['cyl', 0x2c3a22, 0, -.022, 0, .042, .005, .042],
    ['cyl', 0x23261f, 0, .062, 0, .017, .02, .017], ['cyl', 0x55584c, 0, .078, 0, .012, .014, .012],
    ['box', 0x6b6e60, .022, .066, 0, .036, .008, .018, 0, 0, -.35], ['box', 0x6b6e60, .046, .032, 0, .008, .07, .018, 0, 0, .18], // cuiller
  ]), solid));
  const pin = new THREE.Mesh(merge([['ring', 0xc9a244, -.032, .078, 0, .016, .016, .02], ['cyl', 0xc9a244, -.01, .078, 0, .003, .024, .003, 0, 0, Math.PI / 2]]), solid);
  g.add(pin);
  return Object.assign(g, { pin });
}
export function createArc(scene: THREE.Scene) {
  const dot = new THREE.MeshBasicMaterial({ color: 0xffd35a, transparent: true, opacity: .9, depthWrite: false, depthTest: false });
  const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), dot, 64); dots.frustumCulled = false; dots.raycast = () => {};
  const ring = new THREE.Mesh(new THREE.RingGeometry(.5, .72, 28), new THREE.MeshBasicMaterial({ color: 0xff7a2d, transparent: true, opacity: .8, side: THREE.DoubleSide, depthWrite: false, depthTest: false }));
  ring.rotation.x = -Math.PI / 2; ring.raycast = () => {}; dots.visible = ring.visible = false; scene.add(dots, ring);
  const m = new THREE.Matrix4();
  return {
    show(points: { x: number; y: number; z: number }[]) {
      const n = Math.min(64, points.length); dots.count = n;
      for (let i = 0; i < n; i++) { const s = i < 2 ? 0 : Math.min(.11, .025 + .008 * i); dots.setMatrixAt(i, m.makeScale(s, s, s).setPosition(points[i].x, points[i].y, points[i].z)); }
      dots.instanceMatrix.needsUpdate = true; const end = points[points.length - 1]; ring.position.set(end.x, Math.max(.05, end.y - .08), end.z); dots.visible = ring.visible = true;
    },
    hide() { dots.visible = ring.visible = false; },
  };
}
