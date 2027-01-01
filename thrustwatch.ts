// Arbitrage serveur de la propulsion : le client annonce, le serveur compte les impulsions,
// borne la hauteur et la durée de vol, et replace ce qui sort de ces bornes.
import { THRUST, Jet, newJet, boost, land, recharge, Ground } from './thrust.ts';

export type Watch = { jet: Jet; y: number; ceil: number; apexAt: number; until: number; peak: number; boostAt: number; up: number; count: number };
const HOP = THRUST.jump ** 2 / (2 * THRUST.gravity), SLACK = 1.2, g = THRUST.gravity;
export const newWatch = (y = 0): Watch => ({ jet: newJet(), y, ceil: y + HOP + SLACK, apexAt: 0, until: Infinity, peak: y, boostAt: 0, up: 0, count: 0 });
const fall = (h: number) => Math.sqrt(2 * Math.max(0, h) / g);

export function watchTick(w: Watch, dt: number) { recharge(w.jet, dt, 1.15); }
// impulsion demandée : acceptée seulement si la réserve, le délai et le nombre le permettent (t en secondes)
export function watchBoost(w: Watch, t: number, wx = 0, wz = 0) {
  const j = w.jet; j.y = w.y; j.vy = Math.max(0, w.up - g * (t - w.boostAt));
  if (j.cool <= .08) j.cool = 0; // tolérance à la latence (accordée une seule fois)
  if (!boost(j, wx, wz)) return false;
  w.up = j.vy; w.boostAt = t; w.count++; w.peak = w.y;
  w.ceil = Math.min(THRUST.ceiling, w.y + j.vy * j.vy / (2 * g)) + SLACK;
  w.apexAt = t + j.vy / g; w.until = w.apexAt + fall(w.ceil) + SLACK;
  return true;
}
// position annoncée : renvoie la hauteur à imposer si elle est impossible, et la vitesse d'impact à l'atterrissage
export function watchMove(w: Watch, x: number, y: number, z: number, t: number, ground: Ground): { fix?: number; impact?: number } {
  const floor = ground.support(x, z, y, .3), grounded = y <= floor + .15, j = w.jet;
  if (!grounded && !j.air) { // bord franchi ou saut ordinaire
    j.air = true; j.jet = false; w.peak = Math.max(w.y, y); w.ceil = w.y + HOP + SLACK; w.up = 0;
    w.apexAt = t + THRUST.jump / g; w.until = w.apexAt + fall(w.ceil) + SLACK;
  }
  const hovering = j.air && (t > w.until || (t > w.apexAt + .45 && y > w.y + .45));
  if (y > w.ceil || (!grounded && hovering)) {
    const fix = t > w.until ? ground.support(x, z, w.y, .3) : Math.max(ground.support(x, z, w.y, .3), Math.min(w.y - .3, w.ceil));
    w.y = fix;
    if (fix <= ground.support(x, z, fix, .3) + .15) settle(w, fix);
    return { fix };
  }
  w.y = y;
  if (!grounded) { w.peak = Math.max(w.peak, y); return {}; }
  if (!j.air) { w.ceil = y + HOP + SLACK; return {}; }
  const impact = Math.sqrt(2 * g * Math.max(0, w.peak - y));
  settle(w, y); return { impact };
}
function settle(w: Watch, y: number) { land(w.jet, y); w.y = w.peak = y; w.ceil = y + HOP + SLACK; w.until = Infinity; w.up = 0; }
