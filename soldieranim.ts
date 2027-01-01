// Animations des soldats (IA et joueurs distants) : aucune dépendance au moteur
type Node = { rotation: { x: number; y: number; z: number }; position: { x: number; y: number; z: number } };
export type Rig = { root: Node; up: Node; aim: Node; armL: Node; head: Node; legs: Node[]; knees: Node[] };
export type Anim = { phase: number; blend: number; crouch: number; t: number; turn: number; air: number };
export type Pose = { fwd: number; side: number; crouch: boolean; ready: boolean; reload: number; kick: number; flinch: number; scan: boolean; air: boolean; vy?: number; kick2?: number; landed?: number };
export const newAnim = (t = 0): Anim => ({ phase: 0, blend: 0, crouch: 0, t, turn: 0, air: 0 });
const limit = (v: number, m: number) => Math.max(-m, Math.min(m, v));
const to = (v: number, goal: number, k: number) => v + (goal - v) * Math.min(1, k);

export function animate(r: Rig, a: Anim, p: Pose, dt: number) {
  const speed = Math.min(9, Math.hypot(p.fwd, p.side)), run = speed > 3.4;
  const back = p.fwd < -.35 * speed && speed > .1;
  a.t += dt; a.blend = to(a.blend, Math.min(1, speed / 1.5), dt * 8); a.crouch = to(a.crouch, p.crouch ? 1 : 0, dt * 9);
  a.phase += dt * speed * (run ? 1.85 : 2.35) * (back ? -1 : 1); // recul : cycle inversé
  // les hanches s'orientent vers la marche (le buste, lui, continue de viser)
  const heading = speed > .2 ? limit(Math.atan2(back ? -p.side : p.side, back ? -p.fwd : p.fwd), 1.15) : 0;
  a.turn = to(a.turn, heading, dt * 7);
  const stride = (run ? .78 : .46) * a.blend, lateral = speed > .1 ? p.side / speed : 0, c = a.crouch, air = p.air ? 1 : 0;
  for (let i = 0; i < 2; i++) {
    const ph = a.phase + i * Math.PI, s = Math.sin(ph);
    r.legs[i].rotation.y = a.turn * (1 - c * .5);
    r.legs[i].rotation.x = s * stride - c * 1.1 - air * .5 - (run ? .12 * a.blend : 0);
    r.legs[i].rotation.z = (i ? 1 : -1) * (.035 + Math.abs(a.turn) * .05); // les jambes ne se croisent pas
    // la jambe qui revient se plie, celle qui porte reste presque tendue
    r.knees[i].rotation.x = Math.max(0, Math.cos(ph)) * (back ? .7 : 1) * stride * (run ? 1.9 : 1.45) + Math.max(0, -s) * .1 * a.blend + c * 1.9 + air;
  }
  r.root.position.y = -.39 * c - (run ? .05 : .022) * a.blend + Math.abs(Math.cos(a.phase)) * (run ? .065 : .035) * a.blend;
  const scan = p.scan ? 1 - a.blend : 0, reload = p.reload >= 0 ? Math.sin(p.reload * Math.PI) : 0;
  r.up.position.y = Math.sin(a.t * 1.8) * .006 * (1 - a.blend);
  r.up.rotation.x = (run && !p.ready ? .24 : 0) + c * .15 - p.flinch * 1.6;
  r.up.rotation.y = Math.sin(a.phase) * .09 * a.blend + a.turn * .16 + Math.sin(a.t * 1.4) * .45 * scan;
  r.up.rotation.z = -lateral * .07 * a.blend + Math.cos(a.phase) * .022 * a.blend;
  r.head.rotation.y = p.scan ? Math.sin(a.t * 1.4 + .6) * .25 : p.ready ? 0 : Math.sin(a.t * .5) * .18;
  r.aim.rotation.y = -r.up.rotation.y * .85; // l'arme reste dans l'axe de visée
  r.aim.rotation.x = to(r.aim.rotation.x, p.reload >= 0 ? .5 : p.ready ? 0 : run ? .7 : .42, dt * 9);
  r.aim.rotation.z = reload * .25; r.aim.position.z = -p.kick * .7;
  // rechargement : la main de soutien descend chercher le chargeur puis revient
  r.armL.rotation.x = reload * .95 + (reload ? Math.sin(p.reload * Math.PI * 6) * .08 : 0);
  flight(r, a, p, dt);
}
// propulsion : posture tirée de la vitesse réelle (montée, chute, direction), impulsion et amorti
const mix = (v: number, goal: number, k: number) => v + (goal - v) * k;
function flight(r: Rig, a: Anim, p: Pose, dt: number) {
  a.air = to(a.air, p.air ? 1 : 0, dt * 10);
  const k = a.air, vy = p.vy ?? 0, up = Math.max(0, Math.min(1, vy / 8)), drop = Math.max(0, Math.min(1, -vy / 9));
  const lean = limit(p.fwd / 11, 1), bank = limit(p.side / 11, 1), push = p.kick2 ?? 0, land = p.landed ?? 0;
  if (k > .01) {
    for (let i = 0; i < 2; i++) {
      // montée : jambes tendues et traînantes · chute : genoux relevés, prêts à recevoir le sol
      const lead = i ? .14 : -.14, thigh = lead - drop * .65 + up * .08 + lean * .22 - push * .35, knee = .28 + drop * .75 - up * .16 + (i ? .18 : 0) + push * .8;
      r.legs[i].rotation.x = mix(r.legs[i].rotation.x, thigh, k); r.legs[i].rotation.y = mix(r.legs[i].rotation.y, 0, k);
      r.legs[i].rotation.z = mix(r.legs[i].rotation.z, (i ? 1 : -1) * (.05 + drop * .12) - bank * .16, k);
      r.knees[i].rotation.x = mix(r.knees[i].rotation.x, Math.max(0, knee), k);
    }
    r.up.rotation.x = mix(r.up.rotation.x, lean * .34 + push * .14 - drop * .06, k);
    r.up.rotation.z = mix(r.up.rotation.z, -bank * .24, k);
    r.root.position.y = mix(r.root.position.y, -push * .05, k);
  }
  if (land > .01) { // atterrissage : les genoux amortissent, le buste se rééquilibre ; le tir reste possible
    for (let i = 0; i < 2; i++) { r.legs[i].rotation.x -= .62 * land; r.knees[i].rotation.x += 1.15 * land; }
    r.root.position.y -= .22 * land; r.up.rotation.x += .22 * land;
  }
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
