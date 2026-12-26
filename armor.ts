// ArmorSystem : absorbe une partie des dégâts et s'use
export class Armor {
  value = 0;
  constructor(public max = 100, public start = 0) { this.reset(); }
  reset(v = this.start) { this.value = Math.max(0, Math.min(this.max, v)); }
  // renvoie la part des dégâts qui doit toucher la santé
  absorb(amount: number, share: number, wear = 1) {
    if (share <= 0 || wear <= 0 || this.value <= 0) return amount;
    const blocked = Math.min(amount * Math.min(1, share), this.value / wear);
    this.value = Math.max(0, this.value - blocked * wear);
    return amount - blocked;
  }
}
