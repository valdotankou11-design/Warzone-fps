// HealthSystem : points de vie, sans rendu (joueur, ennemis, futur multijoueur)
export class Health {
  hp: number;
  constructor(public max = 100) { this.hp = max; }
  get dead() { return this.hp <= 0; }
  get ratio() { return this.hp / this.max; }
  // renvoie les points réellement retirés / rendus
  damage(n: number) { if (!(n > 0) || this.dead) return 0; const d = Math.min(this.hp, n); this.hp -= d; if (this.hp < 1e-6) this.hp = 0; return d; }
  heal(n: number) { if (!(n > 0) || this.dead) return 0; const h = Math.min(this.max - this.hp, n); this.hp += h; return h; }
  reset(max = this.max) { this.max = max; this.hp = max; }
}
