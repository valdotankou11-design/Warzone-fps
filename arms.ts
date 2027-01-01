// Bras articulés (épaule, coude, poignet, main) : une seule résolution à deux segments, pour le combat comme pour les émotes.
// En combat, les mains se posent sur la poignée et le garde-main de l'arme tenue.
import * as THREE from 'three';
import { merge } from './parts';
import { handGeometry, HandPose, SHOULDER, L1, L2, Body } from './anatomy';
import { GUN_SPECS } from './gunmodels';
import { weapons } from './config';

type V3 = [number, number, number];
export type Reach = {
  r: V3; l: V3; er: V3; el: V3;                 // cibles des mains (repère du buste) et directions des coudes
  rHand?: [V3, V3] | null; lHand?: [V3, V3] | null; // orientation imposée : [doigts, paume]
  pose: [HandPose, HandPose];
};
type Look = { skin: number; glove: number | null; fingerless: boolean; thin: boolean };
type Mesher = (g: THREE.BufferGeometry, p: THREE.Object3D, m?: THREE.Material) => THREE.Mesh;

const DOWN = new THREE.Vector3(0, -1, 0);
const v = (a: V3) => new THREE.Vector3(a[0], a[1], a[2]);
const d = new THREE.Vector3(), n = new THREE.Vector3(), elbow = new THREE.Vector3(), wrist = new THREE.Vector3(), tmp = new THREE.Vector3();
const x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3(), basis = new THREE.Matrix4();

export function createArms(lift: THREE.Group, aim: THREE.Group, support: THREE.Group, gun: THREE.Mesh, mesh: Mesher, badge: THREE.Material) {
  const empty = new THREE.BufferGeometry();
  const band = merge([['cyl', 0xffffff, 0, -.125, 0, .066, .045, .066]]);
  // côté 0 : main droite (-x), côté 1 : main gauche (+x)
  const arms = [-1, 1].map(side => {
    const upper = mesh(empty, lift), fore = mesh(empty, lift), hand = mesh(empty, lift), mark = mesh(band, upper, badge);
    upper.position.set(side * SHOULDER.x, SHOULDER.y, 0);
    return { side, upper, fore, hand, mark };
  });
  let look: Look = { skin: 0xa8754f, glove: 0x23261f, fingerless: false, thin: false }, weapon = 0, marked = true;
  let override: Reach | null = null, forced: HandPose | null = null;
  const shown: (HandPose | null)[] = [null, null];
  const setHand = (i: number, p: HandPose) => { if (shown[i] === p) return; shown[i] = p; arms[i].hand.geometry = handGeometry(p, i === 1, look.skin, look.glove, look.fingerless, look.thin); };

  // place le bras pour que le poignet atteigne « target », coude tourné vers « pole »
  function reach(i: number, target: THREE.Vector3, pole: V3, fingers: V3 | null, palm: V3 | null) {
    const a = arms[i], s = a.upper.position;
    d.copy(target).sub(s); const len = THREE.MathUtils.clamp(d.length(), .13, L1 + L2 - .003); d.normalize();
    const along = (L1 * L1 - L2 * L2 + len * len) / (2 * len), h = Math.sqrt(Math.max(0, L1 * L1 - along * along));
    n.set(pole[0], pole[1], pole[2]); n.addScaledVector(d, -n.dot(d)).normalize();
    elbow.copy(s).addScaledVector(d, along).addScaledVector(n, h); wrist.copy(s).addScaledVector(d, len);
    a.upper.quaternion.setFromUnitVectors(DOWN, tmp.copy(elbow).sub(s).normalize());
    a.fore.position.copy(elbow); a.fore.quaternion.setFromUnitVectors(DOWN, tmp.copy(wrist).sub(elbow).normalize());
    a.hand.position.copy(wrist);
    if (fingers && palm) { // repère de la main : doigts vers -y, paume vers +x (droite) ou -x (gauche)
      y.set(-fingers[0], -fingers[1], -fingers[2]).normalize();
      x.set(palm[0], palm[1], palm[2]).multiplyScalar(i ? -1 : 1); x.addScaledVector(y, -x.dot(y)).normalize();
      z.crossVectors(x, y); basis.makeBasis(x, y, z); a.hand.quaternion.setFromRotationMatrix(basis);
    } else a.hand.quaternion.copy(a.fore.quaternion); // main dans le prolongement de l'avant-bras
  }
  // point lié à l'arme, ramené du repère de visée au repère du buste
  const inAim = (p: V3) => v(p).applyEuler(aim.rotation).add(aim.position);
  const turned = (p: V3): V3 => { const t = v(p).applyEuler(aim.rotation); return [t.x, t.y, t.z]; };

  function combat() {
    const like = weapons[weapon].like, pistol = like === 1, spec = GUN_SPECS[weapon], s = gun.scale.x;
    // arme : épaulée contre l'épaule droite, ou tendue à deux mains pour une arme de poing
    if (pistol) gun.position.set(-.035, -.02, .49); else gun.position.set(-.09, -.17, .32);
    const at = (p: V3): V3 => [gun.position.x - p[0] * s, gun.position.y + p[1] * s, gun.position.z - p[2] * s];
    const holding = gun.visible;
    const grip = at([0, -.04, .045]);
    const right: V3 = holding ? [grip[0] - .033, grip[1] + .012, grip[2] - .052] : [-.2, -.5, .12];
    let left: V3 = holding ? pistol ? [grip[0] + .036, grip[1] - .004, grip[2] - .042]
      : (() => { const q = at([0, spec.support[1] - .02, Math.max(spec.support[2], -.19)]); return [q[0] + .05, q[1] - .028, q[2] - .02] as V3; })()
      : [.2, -.5, .12];
    // rechargement : la main gauche va au chargeur puis à la ceinture
    const reload = THREE.MathUtils.clamp(support.rotation.x, 0, 1);
    if (holding && reload > .001) {
      const mag = at(spec.magAt), k = Math.min(1, reload * 1.7), low = Math.max(0, reload - .55) * 2;
      left = [left[0] + (mag[0] + .04 - left[0]) * k + low * .09, left[1] + (mag[1] - .06 - left[1]) * k - low * .12, left[2] + (mag[2] - .02 - left[2]) * k - low * .1];
    }
    arms[0].upper.position.z = 0; arms[1].upper.position.set(SHOULDER.x - .022, SHOULDER.y, holding ? .055 : 0); // épaule de soutien avancée
    reach(0, inAim(right), [-.55, -1, -.3], holding ? turned([.08, -.28, 1]) : null, holding ? turned([1, 0, -.08]) : null);
    reach(1, inAim(left), pistol ? [.6, -1, -.1] : [.3, -1, -.1], holding ? turned(pistol ? [-.45, -.2, 1] : [-1, -.02, .3]) : null, holding ? turned(pistol ? [-1, 0, -.35] : [-.1, 1, 0]) : null);
    setHand(0, forced ?? (holding ? 'grip' : 'relax')); setHand(1, forced ?? (holding ? (pistol ? 'grip' : 'support') : 'relax'));
  }
  return {
    dress(set: Body, l: Look) {
      look = l; shown[0] = shown[1] = null;
      arms[0].upper.geometry = set.upperR; arms[1].upper.geometry = set.upperL; arms[0].fore.geometry = set.foreR; arms[1].fore.geometry = set.foreL;
      setHand(0, 'grip'); setHand(1, 'support');
    },
    hold(i: number) { weapon = i; },
    mark(on: boolean) { marked = on; for (const a of arms) a.mark.visible = on; },
    pose(p: HandPose | null) { forced = p; },
    // cibles imposées par une émote ; null : retour à l'arme
    override(r: Reach | null) { override = r; for (const a of arms) a.mark.visible = marked; },
    solve() {
      if (!override) return combat();
      const o = override; arms[0].upper.position.z = 0; arms[1].upper.position.set(SHOULDER.x, SHOULDER.y, 0);
      for (const i of [0, 1]) { // la cible désigne le creux de la main : le poignet reste en retrait
        const target = v(i ? o.l : o.r), pole = i ? o.el : o.er, turn = i ? o.lHand : o.rHand;
        if (turn) target.addScaledVector(v(turn[0]).normalize(), -.055);
        else target.addScaledVector(tmp.copy(target).sub(arms[i].upper.position).normalize(), -.045);
        reach(i, target, pole, turn?.[0] ?? null, turn?.[1] ?? null); setHand(i, o.pose[i]);
      }
    },
    // position de la main droite et de la gauche dans le repère du buste
    hands(): [THREE.Vector3, THREE.Vector3] { return [arms[0].hand.position.clone(), arms[1].hand.position.clone()]; },
    // bouche du canon, dans le repère de visée
    muzzle() {
      const like = weapons[weapon].like, spec = GUN_SPECS[weapon], s = gun.scale.x, pistol = like === 1;
      return { x: pistol ? -.035 : -.085, y: (pistol ? -.02 : -.17) + spec.muzzle[1] * s, z: (pistol ? .49 : .32) - spec.muzzle[2] * s + .02 };
    },
  };
}
export type Arms = ReturnType<typeof createArms>;
