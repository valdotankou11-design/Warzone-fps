// DamageSystem : point de passage unique de tous les dégâts
import { DAMAGE_TYPES } from './config';
import type { Health } from './health';
import type { Armor } from './armor';
export type DamageType = keyof typeof DAMAGE_TYPES;
export type Point = { x: number; y: number; z: number };
export type Source = { name: string; weapon?: string };
export type Damageable = {
  name: string; health: Health; armor?: Armor;
  vulnerable?(): boolean;
  onDamage?(e: DamageEvent, r: DamageResult): void;
};
export type DamageEvent = { source: Source; target: Damageable; amount: number; type: DamageType; point: Point; multiplier?: number };
export type DamageResult = { health: number; armor: number; killed: boolean };

// null = ignoré (cible déjà morte ou invulnérable) : une cible ne peut donc mourir qu'une fois
export function applyDamage(e: DamageEvent): DamageResult | null {
  const t = e.target, total = e.amount * (e.multiplier ?? 1);
  if (!(total > 0) || t.health.dead || t.vulnerable?.() === false) return null;
  const rule = DAMAGE_TYPES[e.type], before = t.armor?.value ?? 0;
  const rest = t.armor ? t.armor.absorb(total, rule.armor, rule.wear) : total;
  const r = { health: t.health.damage(rest), armor: before - (t.armor?.value ?? 0), killed: t.health.dead };
  t.onDamage?.(e, r);
  return r;
}
