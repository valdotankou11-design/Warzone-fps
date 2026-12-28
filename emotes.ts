// Emotes : architecture prête, aucune emote livrée (et donc aucun bouton affiché).
// Pour en ajouter une : une entrée ici, puis renseigner `emote` dans l'état passé à la vue extérieure.
import type { buildSoldier } from './soldier';
export type Emote = { id: string; name: string; duration: number; pose(rig: ReturnType<typeof buildSoldier>, t: number): void };
export const EMOTES: Emote[] = [];
export function playEmote(id: string | undefined, rig: ReturnType<typeof buildSoldier>, t: number) {
  const e = EMOTES.find(x => x.id === id);
  if (!e || t > e.duration) return false;
  e.pose(rig, t); return true;
}
