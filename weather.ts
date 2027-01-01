// Heures et météos : valeurs pures (aucune dépendance au moteur), testables seules.
export const TIMES = ['Cycle', 'Matin', 'Midi', 'Coucher de soleil', 'Nuit'] as const;
export const WEATHERS = ['Variable', 'Clair', 'Couvert', 'Pluie', 'Brouillard', 'Poussière', 'Neige'] as const;
export type Kind = 'clair' | 'couvert' | 'pluie' | 'brouillard' | 'poussiere' | 'neige';
export const KINDS: Kind[] = ['clair', 'couvert', 'pluie', 'brouillard', 'poussiere', 'neige'];
export const KIND_NAME: Record<Kind, string> = { clair: 'Ciel clair', couvert: 'Ciel couvert', pluie: 'Pluie', brouillard: 'Brouillard', poussiere: 'Vent de poussière', neige: 'Neige' };

type Look = { cloud: number; fog: number; wind: number; dim: number; sight: number };
// cloud : couverture ; fog : part de la distance de vue conservée ; sight : portée de vue des soldats
export const LOOKS: Record<Kind, Look> = {
  clair: { cloud: .32, fog: 1, wind: .25, dim: 1, sight: 1 },
  couvert: { cloud: .8, fog: .9, wind: .5, dim: .72, sight: 1 },
  pluie: { cloud: .95, fog: .7, wind: .8, dim: .6, sight: .82 },
  brouillard: { cloud: .7, fog: .34, wind: .1, dim: .7, sight: .6 },
  poussiere: { cloud: .55, fog: .45, wind: 1.6, dim: .78, sight: .68 },
  neige: { cloud: .88, fog: .65, wind: .45, dim: .75, sight: .82 },
};
// tirage « Variable », par map : Base frontalière, Désert, Zone industrielle, Forêt
const POOLS: Kind[][] = [['clair', 'clair', 'couvert', 'pluie', 'brouillard'], ['clair', 'clair', 'poussiere', 'couvert'], ['couvert', 'couvert', 'pluie', 'brouillard', 'clair'], ['clair', 'pluie', 'brouillard', 'neige', 'couvert'], ['neige'], ['clair']];
export const pickWeather = (map: number, choice: number, rnd = Math.random): Kind => {
  if (choice > 0) return KINDS[Math.min(KINDS.length, Math.round(choice)) - 1];
  const pool = POOLS[map] ?? POOLS[0]; return pool[Math.min(pool.length - 1, Math.floor(rnd() * pool.length))];
};
// heure de départ (0-24) et vitesse (heures par seconde de jeu) : le cycle va du plein jour à la nuit en une partie
export const clockFor = (choice: number, rnd = Math.random): { hour: number; rate: number } =>
  choice === 1 ? { hour: 8, rate: 0 } : choice === 2 ? { hour: 12.5, rate: 0 } : choice === 3 ? { hour: 18.2, rate: 0 } : choice === 4 ? { hour: 23, rate: 0 } : { hour: 12 + rnd() * 4.5, rate: 1 / 75 };

const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// état du soleil à une heure donnée : hauteur (-1..1), part de jour, de crépuscule, direction
export function sunAt(hour: number) {
  const h = ((hour % 24) + 24) % 24, a = (h - 6) / 14 * Math.PI; // lever à 6 h, coucher à 20 h
  const up = h >= 6 && h <= 20 ? Math.sin(a) : -Math.sin(((h - 20 + 24) % 24) / 10 * Math.PI);
  const day = smooth(-.12, .22, up), dusk = smooth(-.2, .05, up) * (1 - smooth(.12, .5, up));
  const night = h < 6 || h > 20, m = ((h - 20 + 24) % 24) / 10 * Math.PI, t = night ? m : a;
  const dir: [number, number, number] = [Math.cos(t) * .8, Math.max(.18, Math.sin(t)), .42];
  const l = Math.hypot(...dir); return { hour: h, up, day, dusk, night, dir: dir.map(v => v / l) as [number, number, number] };
}
export const clockText = (hour: number) => { const h = ((hour % 24) + 24) % 24; return `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor(h % 1 * 60)).padStart(2, '0')}`; };
// la nuit réduit aussi la portée de vue des soldats
export const sightFor = (kind: Kind, hour: number) => Math.max(.5, LOOKS[kind].sight * (.72 + .28 * sunAt(hour).day));
