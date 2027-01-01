// Propulsion des bottes : physique et ressources, partagées par le jeu et le serveur (aucun moteur 3D ici).
export const THRUST = {
  tank: 100, cost: 24,          // réserve et coût d'une impulsion
  maxBoosts: 4,                 // impulsions par phase aérienne (remises à zéro au contact du sol)
  cooldown: .32,                // délai minimal entre deux impulsions (s)
  maxAir: 5,                    // au-delà, plus d'impulsion tant qu'on n'a pas touché le sol (s)
  ceiling: 11,                  // altitude maximale des pieds (m)
  gravity: 20,
  launch: { up: 9, upMoving: 8, forward: 10 },        // départ du sol (m/s)
  air: { up: 8.3, keep: .35, forward: 4.5, upMax: 10 }, // impulsion en vol
  maxSpeed: 13, cruise: 7, accel: 16, drag: .35,       // contrôle aérien
  recharge: 45, rest: .6,       // recharge au sol (unités/s) après un court délai
  safeImpact: 16, hurtPerSpeed: 5, // atterrissage brutal au-delà de 16 m/s (environ 6,4 m de chute)
  jump: 7.4,                    // saut ordinaire quand la propulsion est indisponible
  head: 1.95, radius: .4, step: .4, limit: 39, // gabarit et bord du terrain
};
export type Jet = { y: number; vx: number; vy: number; vz: number; air: boolean; jet: boolean; fuel: number; boosts: number; cool: number; airT: number; rest: number; top: number };
export const newJet = (): Jet => ({ y: 0, vx: 0, vy: 0, vz: 0, air: false, jet: false, fuel: THRUST.tank, boosts: 0, cool: 0, airT: 0, rest: 0, top: 0 });

export type Box = { min: { x: number; y: number; z: number }; max: { x: number; y: number; z: number } };
export type Ground = { free(x: number, z: number, y: number): boolean; support(x: number, z: number, y: number, r?: number): number; roof(x: number, z: number, from: number, to: number): number | undefined; unstick(p: { x: number; z: number }, y: number): void };
// collisions à partir des boîtes du décor ; la liste est relue à chaque appel (changement de map)
export function groundOf(boxes: readonly Box[]): Ground {
  const R = THRUST.radius;
  const over = (b: Box, x: number, z: number, r: number) => x > b.min.x - r && x < b.max.x + r && z > b.min.z - r && z < b.max.z + r;
  const blocks = (b: Box, x: number, z: number, y: number) => over(b, x, z, R) && b.max.y > y + THRUST.step && b.min.y < y + 1.6;
  return {
    free: (x, z, y) => !boxes.some(b => blocks(b, x, z, y)),
    // sol le plus haut sous les pieds (ou juste au-dessus : on s'y hisse)
    support(x, z, y, r = R) { let g = 0; for (const b of boxes) if (b.max.y <= y + THRUST.step && b.max.y > g && over(b, x, z, r)) g = b.max.y; return g; },
    // plafond rencontré en montant : dessous de boîte franchi par la tête entre deux images
    roof(x, z, from, to) { let low: number | undefined; for (const b of boxes) if (over(b, x, z, R - .1) && b.min.y >= from + 1.55 && b.min.y < to + THRUST.head && (low === undefined || b.min.y < low)) low = b.min.y; return low; },
    // après un atterrissage contre un rebord : on est repoussé hors du mur au lieu d'y rester coincé
    unstick(p, y) {
      for (const b of boxes) {
        if (!blocks(b, p.x, p.z, y)) continue;
        const out = [[b.min.x - R - p.x, 0], [b.max.x + R - p.x, 0], [0, b.min.z - R - p.z], [0, b.max.z + R - p.z]].sort((a, c) => Math.abs(a[0] + a[1]) - Math.abs(c[0] + c[1]))[0];
        p.x += out[0] * 1.001; p.z += out[1] * 1.001;
      }
    },
  };
}

export type Block = 'fuel' | 'count' | 'cool' | 'time' | 'height';
export function blocked(j: Jet): Block | null {
  if (j.cool > 0) return 'cool';
  if (j.boosts >= THRUST.maxBoosts) return 'count';
  if (j.fuel < THRUST.cost) return 'fuel';
  if (j.air && j.airT > THRUST.maxAir) return 'time';
  if (j.y > THRUST.ceiling - .3) return 'height';
  return null;
}
// (wx, wz) : direction voulue dans le monde (longueur ≤ 1), issue du joystick et de la caméra
export function boost(j: Jet, wx: number, wz: number) {
  if (blocked(j)) return false;
  const w = Math.min(1, Math.hypot(wx, wz)), ux = w ? wx / Math.hypot(wx, wz) : 0, uz = w ? wz / Math.hypot(wx, wz) : 0, moving = w > .2;
  if (!j.air) {
    j.vy = moving ? THRUST.launch.upMoving : THRUST.launch.up;
    j.vx = moving ? ux * THRUST.launch.forward * w : 0; j.vz = moving ? uz * THRUST.launch.forward * w : 0;
  } else {
    j.vy = Math.min(THRUST.air.upMax, Math.max(0, j.vy) * THRUST.air.keep + THRUST.air.up);
    if (moving) { j.vx += ux * THRUST.air.forward * w; j.vz += uz * THRUST.air.forward * w; }
  }
  const v = Math.hypot(j.vx, j.vz); if (v > THRUST.maxSpeed) { j.vx *= THRUST.maxSpeed / v; j.vz *= THRUST.maxSpeed / v; }
  // plafond : la vitesse montante est bridée pour ne pas le dépasser
  j.vy = Math.min(j.vy, Math.sqrt(2 * THRUST.gravity * Math.max(0, THRUST.ceiling - j.y)));
  j.fuel -= THRUST.cost; j.boosts++; j.cool = THRUST.cooldown; j.air = j.jet = true; j.top = j.y;
  return true;
}
export function hop(j: Jet) { if (j.air) return false; j.vy = THRUST.jump; j.air = true; j.jet = false; j.top = j.y; return true; }
// temps qui passe : délai entre impulsions et recharge au sol
export function recharge(j: Jet, dt: number, rate = 1) {
  j.cool = Math.max(0, j.cool - dt);
  if (j.air) { j.airT += dt; return; }
  if (j.rest > 0) j.rest -= dt; else j.fuel = Math.min(THRUST.tank, j.fuel + THRUST.recharge * rate * dt);
}
export function land(j: Jet, y: number) { j.y = y; j.vx = j.vy = j.vz = 0; j.air = j.jet = false; j.boosts = 0; j.airT = 0; j.rest = THRUST.rest; j.top = y; }
export const impactDamage = (speed: number) => Math.max(0, Math.round((speed - THRUST.safeImpact) * THRUST.hurtPerSpeed));

export type Step = { landed?: number; bonk?: boolean };
// une image de vol. Découpée en petits pas : à grande vitesse, rien n'est traversé.
export function fly(j: Jet, p: { x: number; z: number }, wx: number, wz: number, dt: number, g: Ground): Step {
  const out: Step = {};
  const n = Math.max(1, Math.ceil(Math.max(Math.hypot(j.vx, j.vz), Math.abs(j.vy)) * dt / .15)), h = dt / n;
  for (let i = 0; i < n && j.air; i++) {
    const w = Math.min(1, Math.hypot(wx, wz));
    if (w > .1) { // correction progressive : jamais de demi-tour instantané
      const speed = Math.max(Math.hypot(j.vx, j.vz), j.jet ? THRUST.cruise : 5), k = w / Math.hypot(wx, wz);
      const dx = wx * k * speed - j.vx, dz = wz * k * speed - j.vz, d = Math.hypot(dx, dz), a = Math.min(1, THRUST.accel * h / (d || 1));
      j.vx += dx * a; j.vz += dz * a;
    } else { const k = Math.max(0, 1 - THRUST.drag * h); j.vx *= k; j.vz *= k; }
    const nx = Math.max(-THRUST.limit, Math.min(THRUST.limit, p.x + j.vx * h)), nz = Math.max(-THRUST.limit, Math.min(THRUST.limit, p.z + j.vz * h));
    if (g.free(nx, p.z, j.y)) p.x = nx; else j.vx = 0;
    if (g.free(p.x, nz, j.y)) p.z = nz; else j.vz = 0;
    const from = j.y; j.vy -= THRUST.gravity * h; let to = from + j.vy * h;
    if (j.vy > 0) {
      const roof = g.roof(p.x, p.z, from, to);
      if (roof !== undefined) { to = Math.max(from, roof - THRUST.head); j.vy = 0; out.bonk = true; }
      if (to > THRUST.ceiling) { to = THRUST.ceiling; j.vy = 0; }
    }
    j.top = Math.max(j.top, to);
    // contact réel : les pieds franchissent le dessus d'un obstacle en descendant
    const floor = g.support(p.x, p.z, from);
    if (j.vy <= 0 && to <= floor) { out.landed = -j.vy; land(j, floor); g.unstick(p, floor); }
    else j.y = to;
  }
  return out;
}
