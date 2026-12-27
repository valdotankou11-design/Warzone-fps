// Portefeuille unique du jeu, enregistré sur l'appareil
import { Economy } from './economy';
export const bank = new Economy((() => { try { return localStorage; } catch { return undefined; } })());
// une autre fenêtre a modifié la sauvegarde : on repart d'elle pour ne pas l'écraser
addEventListener('storage', e => { if (e.key === 'wz-wallet') bank.load(); });
