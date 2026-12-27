// ObjectiveManager : fait vivre UN objectif (rejoindre, éliminer, capturer, défendre, détruire, extraire)
import { CaptureZone } from './capture';
import { DefenseManager } from './defense';
import type { Damageable } from './damage';
import type { EventManager } from './events';
import type { Spot, Wave } from './waves';

export type Order = { type: 'hold' | 'attack'; x: number; z: number; r: number };
export type Unit = { kind: number; x: number; z: number; order?: Order; tag?: string; commander?: boolean; level?: number };
export type Step = { title: string; at: Spot; r: number; spawn?: Unit[] } & (
  | { type: 'reach' }
  | { type: 'eliminate'; tag: string }
  | { type: 'capture'; duration: number }
  | { type: 'defend'; target: string; waves: Wave[] }
  | { type: 'destroy'; target: string; alarm?: Unit[] }
  | { type: 'extract'; duration: number; limit: number });
export type Soldier = { x: number; z: number; dead: boolean; tag?: string };
// ce dont les objectifs ont besoin ; implémenté par le jeu 3D et par les tests
export type Field = {
  player(): Spot & { alive: boolean };
  soldiers(): Soldier[];
  spawn(u: Unit): boolean;
  installation(id: string): Damageable;
};
export type Status = 'active' | 'done' | 'failed';

export class ObjectiveManager {
  zone?: CaptureZone; defense?: DefenseManager; reason = ''; time = 0; private stay = 0; private total = 0;
  private pending: Unit[] = [];
  constructor(public step: Step, private field: Field, private events: EventManager) {
    this.pending = [...step.spawn ?? []]; this.total = this.pending.filter(u => u.tag).length;
    if (step.type === 'capture') this.zone = new CaptureZone(step.at.x, step.at.z, step.r, step.duration, events);
    if (step.type === 'defend') this.defense = new DefenseManager(step.target, field.installation(step.target), step.at, step.r, step.waves, events);
    this.flush();
  }
  private flush() { this.pending = this.pending.filter(u => !this.field.spawn(u)); }
  private inside(p: Spot) { return Math.hypot(p.x - this.step.at.x, p.z - this.step.at.z) <= this.step.r; }
  private get left() { const s = this.step; return s.type === 'eliminate' ? this.field.soldiers().filter(e => !e.dead && e.tag === s.tag).length + this.pending.filter(u => u.tag === s.tag).length : 0; }
  update(dt: number): Status {
    const s = this.step, p = this.field.player(), living = () => this.field.soldiers().filter(e => !e.dead);
    this.flush(); this.time += dt;
    if (s.type === 'reach') return p.alive && this.inside(p) ? 'done' : 'active';
    if (s.type === 'eliminate') return this.left === 0 ? 'done' : 'active';
    if (s.type === 'capture') {
      const z = this.zone!;
      z.update(dt, { alpha: p.alive && z.has(p) ? 1 : 0, enemy: living().filter(e => z.has(e)).length });
      return z.done ? 'done' : 'active';
    }
    if (s.type === 'defend') {
      const d = this.defense!;
      d.update(dt, living(), p, (kind, at, level) => this.field.spawn({ kind, x: at.x, z: at.z, level, order: { type: 'attack', x: s.at.x, z: s.at.z, r: s.r } }));
      if (d.lost) { this.reason = 'La position a été détruite'; return 'failed'; }
      return d.won ? 'done' : 'active';
    }
    if (s.type === 'destroy') return this.field.installation(s.target).health.dead ? 'done' : 'active';
    this.stay = p.alive && this.inside(p) ? this.stay + dt : 0;
    if (this.stay >= s.duration) return 'done';
    if (this.time >= s.limit) { this.reason = 'Extraction manquée'; return 'failed'; }
    return 'active';
  }
  // état lisible par n'importe quel affichage
  view(): { ratio: number; text: string } {
    const s = this.step, p = this.field.player(), dist = `${Math.round(Math.hypot(p.x - s.at.x, p.z - s.at.z))} m`;
    if (s.type === 'reach') return { ratio: 0, text: dist };
    if (s.type === 'eliminate') { const l = this.left; return { ratio: 1 - l / (this.total || 1), text: `${l} ennemi(s) restant(s) · ${dist}` }; }
    if (s.type === 'capture') { const z = this.zone!; return { ratio: z.progress, text: z.contested ? 'ZONE CONTESTÉE' : z.has(p) && p.alive ? `Capture ${Math.floor(z.progress * 100)} %` : `Entrez dans la zone · ${dist}` }; }
    if (s.type === 'defend') { const d = this.defense!, w = d.waves; const foes = w.remaining + this.field.soldiers().filter(e => !e.dead).length, step = w.index < 0 ? `attaque dans ${Math.ceil(w.wait)} s` : `V${w.index + 1}/${w.total} · ${foes} ennemis`; return { ratio: d.integrity, text: `Poste ${Math.ceil(d.integrity * 100)} %${d.threats ? ' · attaqué' : ''} · ${step}` }; }
    if (s.type === 'destroy') { const h = this.field.installation(s.target).health; return { ratio: 1 - h.ratio, text: `Intégrité ${Math.ceil(h.ratio * 100)} % · ${dist}` }; }
    return { ratio: this.stay / s.duration, text: `${dist} · ${Math.ceil(s.limit - this.time)} s` };
  }
}
