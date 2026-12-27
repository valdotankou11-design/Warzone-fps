// Animations des soldats (IA et joueurs distants) : aucune dépendance au moteur
type Node = { rotation: { x: number; y: number; z: number }; position: { x: number; y: number; z: number } };
export type Rig = { root: Node; up: Node; aim: Node; armL: Node; head: Node; legs: Node[]; knees: Node[] };
export type Anim = { phase: number; blend: number; crouch: number; t: number };
export type Pose = { fwd: number; side: number; crouch: boolean; ready: boolean; reload: number; kick: number; flinch: number; scan: boolean; air: boolean };
export const newAnim = (t = 0): Anim => ({ phase: 0, blend: 0, crouch: 0, t });
const to = (v: number, goal: number, k: number) => v + (goal - v) * Math.min(1, k);

export function animate(r: Rig, a: Anim, p: Pose, dt: number) {
  const speed = Math.min(9, Math.hypot(p.fwd, p.side)), run = speed > 3.4;
  a.t += dt; a.blend = to(a.blend, Math.min(1, speed / 1.5), dt * 8); a.crouch = to(a.crouch, p.crouch ? 1 : 0, dt * 9);
  a.phase += dt * speed * (run ? 2.1 : 2.6) * (p.fwd < -.3 ? -1 : 1); // recul : cycle inversé
  const stride = (run ? .8 : .48) * a.blend, forward = speed > .1 ? Math.max(.25, Math.abs(p.fwd) / speed) : 1, lateral = speed > .1 ? p.side / speed : 0, c = a.crouch, air = p.air ? 1 : 0;
  for (let i = 0; i < 2; i++) {
    const s = Math.sin(a.phase + i * Math.PI);
    r.legs[i].rotation.x = s * stride * forward - c * 1.1 - air * .5;
    r.legs[i].rotation.z = s * stride * .45 * lateral;
    r.knees[i].rotation.x = Math.max(0, Math.sin(a.phase + i * Math.PI + 1.6)) * stride * 1.25 + c * 1.9 + air;
  }
  r.root.position.y = -.36 * c + Math.abs(Math.cos(a.phase)) * (run ? .06 : .035) * a.blend;
  const scan = p.scan ? 1 - a.blend : 0, reload = p.reload >= 0 ? Math.sin(p.reload * Math.PI) : 0;
  r.up.position.y = Math.sin(a.t * 1.8) * .006 * (1 - a.blend);
  r.up.rotation.x = (run && !p.ready ? .24 : 0) + c * .15 - p.flinch * 1.6;
  r.up.rotation.y = Math.sin(a.phase) * .07 * a.blend + Math.sin(a.t * 1.4) * .45 * scan;
  r.up.rotation.z = -lateral * .08 * a.blend;
  r.head.rotation.y = p.scan ? Math.sin(a.t * 1.4 + .6) * .25 : p.ready ? 0 : Math.sin(a.t * .5) * .18;
  r.aim.rotation.x = to(r.aim.rotation.x, p.reload >= 0 ? .5 : p.ready ? 0 : run ? .7 : .42, dt * 9);
  r.aim.rotation.z = reload * .25; r.aim.position.z = -p.kick * .7;
  // rechargement : la main de soutien descend chercher le chargeur puis revient
  r.armL.rotation.x = reload * .95 + (reload ? Math.sin(p.reload * Math.PI * 6) * .08 : 0);
}

// chute : les genoux lâchent, le corps bascule (dos, face ou côté), rebondit puis s'efface
export function die(r: Rig, body: Node, t: number, style: number, ground: number) {
  const k = Math.min(1, t / .25), f = Math.min(1, Math.max(0, (t - .15) / .5)) ** 2, bounce = t > .65 && t < .9 ? Math.sin((t - .65) * Math.PI * 4) * .07 : 0;
  body.rotation.x = style === 0 ? -(1.55 - bounce) * f : style === 1 ? (1.5 - bounce) * f : 0;
  body.rotation.z = style === 2 ? (1.5 - bounce) * f : 0;
  body.position.y = ground + .16 * f - Math.max(0, t - 4.8) * .35;
  r.root.position.y = -.12 * k * (1 - f);
  for (let i = 0; i < 2; i++) { r.knees[i].rotation.x = (i ? .5 : 1) * k * (1 - f * .5); r.legs[i].rotation.x = -.4 * k * (1 - f) + (i ? .15 : -.1) * f; r.legs[i].rotation.z = (i ? .12 : -.12) * f; }
  r.up.rotation.x = .25 * k * (1 - f); r.aim.rotation.x = 1.1 * k; r.armL.rotation.x = .7 * k; r.head.rotation.y = (style === 1 ? -.6 : .6) * f;
}
