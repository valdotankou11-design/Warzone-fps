// Carrière unique du jeu, enregistrée sur l'appareil
import { Progression, KEY, xpFor, SHOP_GATE, shopTier } from './progression';
import { bank } from './bank';

const store = (() => { try { return localStorage; } catch { return undefined; } })();
// joueur d'avant la carrière : son niveau de boutique (crédits gagnés) est converti en expérience
export const career = new Progression(store, undefined, bank.level > 1 ? xpFor(SHOP_GATE[Math.min(bank.level, SHOP_GATE.length - 1)]) : 0);
if (store && !store.getItem(KEY)) career.save();
bank.useLevel(() => shopTier(career.level));
