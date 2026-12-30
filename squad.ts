// Équipe : trousses en inventaire, partage de ressources, anti-abus. Sans rendu : utilisé par le jeu, les bots, le serveur et les tests.
export const MED = { max: 3, start: 1, time: 3.5, heal: 40 };
export const SHARE = { range: 3, ammoLow: .35, cooldown: 45, giveBack: 120, protect: 6, danger: .3 };

// Allié IA blessé : il se soigne dès qu'il souffle, et sans attendre davantage s'il est au plus mal ou coincé au contact.
export const BOT_HEAL = { below: .75, calm: 1, patience: 2, critical: .35 };
export const botShouldHeal = (ratio: number, sees: boolean, sinceHit: number, waited: number) =>
  ratio < BOT_HEAL.below && ((!sees && sinceHit >= BOT_HEAL.calm) || waited >= BOT_HEAL.patience || ratio < BOT_HEAL.critical);

export type Condition = 'ok' | 'low' | 'danger' | 'down';
export const condition = (hp: number, max: number, alive: boolean): Condition => !alive || hp <= 0 ? 'down' : hp / max < SHARE.danger ? 'danger' : hp / max < .6 ? 'low' : 'ok';
export const CONDITION: Record<Condition, string> = { ok: 'Opérationnel', low: 'Santé faible', danger: 'En danger', down: 'Éliminé' };

// Chaque trousse garde la mémoire de celui qui l'a donnée (null : ramassée ou rendue) : le mérite n'arrive qu'à l'usage.
export type Lot = string | null;
export type Used = { from: Lot; rescue: boolean };
export class Medkits {
  lots: Lot[] = []; left = 0; private critical = false;
  get n() { return this.lots.length; }
  get healing() { return this.left > 0; }
  get progress() { return this.healing ? 1 - this.left / MED.time : 0; }
  reset(start = MED.start) { this.lots = Array<Lot>(Math.min(MED.max, start)).fill(null); this.left = 0; }
  add(from: Lot = null) { if (this.n >= MED.max) return false; this.lots.push(from); return true; }
  // le ramassage ne soigne jamais : le joueur choisit son moment
  start(hp: number, max: number): 'ok' | 'none' | 'full' | 'busy' {
    if (this.healing) return 'busy';
    if (!this.n) return 'none';
    if (hp >= max) return 'full';
    this.left = MED.time; this.critical = hp / max < SHARE.danger; return 'ok';
  }
  // interrompu : la trousse reste dans le sac
  cancel() { if (!this.healing) return false; this.left = 0; return true; }
  // renvoie la trousse consommée à la fin du soin, sinon null ; les trousses reçues partent les premières
  tick(dt: number): Used | null {
    if (!this.healing || (this.left -= dt) > 0) return null;
    this.left = 0;
    let at = this.lots.findIndex(l => l !== null); if (at < 0) at = 0;
    const from = this.lots.splice(at, 1)[0];
    return from === undefined ? null : { from, rescue: this.critical };
  }
}
// transfert : on donne d'abord ses propres trousses ; rendre une trousse à son donneur efface le mérite
export function giveKits(giver: Medkits, taker: Medkits, giverId: string, takerId: string, n: number) {
  let moved = 0;
  while (moved < Math.floor(n) && giver.n > (giver.healing ? 1 : 0) && taker.n < MED.max) {
    let at = giver.lots.indexOf(null); if (at < 0) at = 0;
    const [origin] = giver.lots.splice(at, 1);
    taker.lots.push(origin === takerId ? null : giverId); moved++;
  }
  return moved;
}

// Un don de munitions ne compte que s'il est utile : receveur à court, pas un retour, pas à répétition.
export class AmmoLedger {
  private last = new Map<string, number>();
  reset() { this.last.clear(); }
  give(giver: string, taker: string, ratioBefore: number, now: number) {
    const back = this.last.get(`${taker}>${giver}`), prev = this.last.get(`${giver}>${taker}`);
    this.last.set(`${giver}>${taker}`, now);
    return ratioBefore < SHARE.ammoLow && (back === undefined || now - back >= SHARE.giveBack) && (prev === undefined || now - prev >= SHARE.cooldown);
  }
}

// Qui menace quel coéquipier : abattre cet adversaire à temps, c'est le protéger.
export class Threats {
  private hits = new Map<string, Map<string, number>>();
  reset() { this.hits.clear(); }
  hit(enemy: string, ally: string, now: number) { let m = this.hits.get(enemy); if (!m) this.hits.set(enemy, m = new Map()); m.set(ally, now); }
  // « cover » : le coéquipier menacé était en train de se soigner
  kill(enemy: string, killer: string, now: number, healing: (ally: string) => boolean) {
    let protect = false, cover = false;
    for (const [ally, t] of this.hits.get(enemy) ?? []) if (ally !== killer && now - t <= SHARE.protect) { protect = true; if (healing(ally)) cover = true; }
    this.hits.delete(enemy);
    return { protect, cover };
  }
}
