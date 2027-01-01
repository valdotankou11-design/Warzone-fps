// Événement du Nouvel An : source unique de vérité pour l'année, le fuseau et l'habillage.
// L'année n'est écrite nulle part : elle vient du calendrier, dans le fuseau officiel de l'événement,
// à partir de l'horloge du serveur quand le jeu y est connecté (sinon celle de l'appareil).
export const EVENT = {
  timeZone: 'Africa/Douala',   // fuseau officiel du passage à la nouvelle année (UTC+1)
  yearOverride: null as number | null, // forcer une année (essais) ; null : automatique
  theme: 'Réveillon',
  colors: {
    digit: 0xe0b23c, plinth: 0x3a1f66,
    bulbs: [0, 4],             // teintes des ampoules des chiffres
    fireworks: [0xffd36a, 0xff5db1, 0x5db8ff, 0x7dff9a, 0xc08bff, 0xffffff],
  },
  decorations: { balloons: true, confetti: true, skyline: true, clockTower: true },
  effects: { rocketEvery: [.45, 1.55] as [number, number], transitionSeconds: 4.5, transitionRockets: 14 },
};

let offset = 0; // horloge serveur − horloge appareil (ms)
export const syncClock = (serverMs: number, localMs = Date.now()) => { if (Number.isFinite(serverMs)) offset = serverMs - localMs; };
export const now = () => Date.now() + offset;

const fmt = new Map<string, Intl.DateTimeFormat>();
// date civile (année, mois 1-12, jour) dans un fuseau donné
export function civil(ms = now(), timeZone = EVENT.timeZone) {
  let f = fmt.get(timeZone);
  if (!f) fmt.set(timeZone, f = new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: 'numeric', day: 'numeric' }));
  const p = Object.fromEntries(f.formatToParts(ms).map(x => [x.type, Number(x.value)]));
  return { year: p.year as number, month: p.month as number, day: p.day as number };
}
// année affichée par les chiffres géants
export const eventYear = (ms = now()) => EVENT.yearOverride ?? civil(ms).year;
// nom de la soirée : le réveillon du 30 ou du 31 décembre porte l'année qui arrive
export const partyName = (ms = now()) => { const d = civil(ms); return `${EVENT.theme} ${EVENT.yearOverride ?? (d.month === 12 ? d.year + 1 : d.year)}`; };
