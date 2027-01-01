// Maps de saison : ouvertes et fermées automatiquement selon la date de l'appareil.
//  · Veillée de Noël : ouverte le 1er décembre, verrouillée à partir du 31 janvier
//  · Réveillon 2027  : ouverte le 30 décembre, verrouillée à partir du 1er mars
export const XMAS = 4, NEWYEAR = 5;
type Window = { from: [number, number]; lock: [number, number]; opens: string };
// [mois, jour] : ouverture incluse, verrouillage inclus
export const SEASONS: Record<number, Window> = {
  [XMAS]: { from: [12, 1], lock: [1, 31], opens: '1er décembre' },
  [NEWYEAR]: { from: [12, 30], lock: [3, 1], opens: '30 décembre' },
};
export function mapOpen(map: number, date = new Date()) {
  const s = SEASONS[map]; if (!s) return true;
  const day = (m: number, d: number) => m * 100 + d, now = day(date.getMonth() + 1, date.getDate()), from = day(...s.from), lock = day(...s.lock);
  return from <= lock ? now >= from && now < lock : now >= from || now < lock; // la saison chevauche le Nouvel An
}
export const lockText = (map: number) => SEASONS[map] ? `Verrouillée · ouvre le ${SEASONS[map].opens}` : '';
