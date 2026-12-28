// Registre des campagnes : données et règles de déverrouillage (aucune dépendance au moteur ni au DOM).
// Ajouter une campagne = ajouter une entrée à CAMPAIGNS : le menu la construit tout seul.
import { UNIVERSE, FACTIONS, CHARACTERS, CHAPTERS, Chapter } from './story.ts';

export type Mission = Chapter & { difficulty: 'Facile' | 'Normale' | 'Difficile' | 'Extrême' };
export type Campaign = {
  id: string; title: string; summary: string; story: string; rewards: string;
  factions: { name: string; role: string }[]; characters: { name: string; role: string }[];
  art: { sky: [string, string]; ground: string; accent: string }; missions: Mission[];
};
const DIFFICULTY: Mission['difficulty'][] = ['Normale', 'Normale', 'Normale', 'Difficile', 'Difficile', 'Difficile', 'Difficile', 'Extrême', 'Extrême'];

export const CAMPAIGNS: Campaign[] = [{
  id: 'ligne-de-silence', title: 'LIGNE DE SILENCE', summary: 'Reprendre la station Kessar avant que la vallée ne soit coupée du monde.', story: UNIVERSE,
  rewards: 'Crédits à chaque mission, cagoule, camouflage, tenue de section et insigne de campagne.',
  factions: FACTIONS, characters: Object.values(CHARACTERS),
  art: { sky: ['#1d2a3a', '#b9713f'], ground: '#10140f', accent: '#e8c766' },
  missions: CHAPTERS.map((c, i) => ({ ...c, difficulty: DIFFICULTY[i] ?? 'Difficile' })),
}];

// done = identifiants des missions terminées (sauvegarde). Une mission n'est ouverte que si la précédente est finie.
export type MissionState = 'locked' | 'soon' | 'playable' | 'done';
export function missionState(c: Campaign, index: number, done: readonly string[]): MissionState {
  const m = c.missions[index];
  if (done.includes(m.id)) return 'done';
  if (index > 0 && !done.includes(c.missions[index - 1].id)) return 'locked';
  return m.playable ? 'playable' : 'soon';
}
export const STATE_LABEL: Record<MissionState, string> = { locked: 'Verrouillée', soon: 'Débloquée · en préparation', playable: 'Jouable', done: 'Terminée' };
export function progress(c: Campaign, done: readonly string[]) {
  const finished = c.missions.filter(m => done.includes(m.id)).length, total = c.missions.length;
  return { finished, total, ratio: finished / total, label: !finished ? 'Non commencée' : finished === total ? 'Terminée' : 'En cours' };
}
export const findMission = (id: string) => { for (const c of CAMPAIGNS) { const i = c.missions.findIndex(m => m.id === id); if (i >= 0) return { campaign: c, index: i, mission: c.missions[i] }; } return undefined; };
