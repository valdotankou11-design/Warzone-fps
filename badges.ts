// Emblèmes dessinés (SVG d'origine) : grades et classes de titres
import { TITLES, TIERS } from './titles';
const star = (x: number, y: number, r: number) => `M${x} ${y - r}` + Array.from({ length: 9 }, (_, i) => { const a = (i + 1) * Math.PI / 5, q = i % 2 ? r : r * .42; return `L${(x + Math.sin(a) * q).toFixed(1)} ${(y - Math.cos(a) * q).toFixed(1)}`; }).join('') + 'z';
const chevrons = (n: number, y: number) => Array.from({ length: n }, (_, i) => `M11 ${y + i * 6}l13 -7 13 7v4l-13 -7 -13 7z`).join('');
const bars = (n: number, y: number) => Array.from({ length: n }, (_, i) => `M13 ${y + i * 6}h22v3.5H13z`).join('');
const rocker = 'M11 34q13 9 26 0v4q-13 9 -26 0z';
const MARKS = [
  'M24 19a5 5 0 1 0 .1 0z', chevrons(1, 27), chevrons(2, 24), chevrons(3, 21), chevrons(3, 19) + 'M22 36h4v5h-4z', chevrons(3, 18) + rocker, chevrons(3, 16) + rocker + 'M11 40q13 9 26 0v3q-13 9 -26 0z',
  'M24 12l8 12-8 12-8-12z' + bars(1, 38), bars(1, 23), bars(2, 20), bars(3, 17),
  star(24, 20, 9) + bars(1, 33), star(17, 20, 7) + star(31, 20, 7) + bars(1, 33), star(17, 19, 6) + star(31, 19, 6) + star(24, 31, 6),
  star(24, 22, 11) + 'M9 24q1 14 15 18 14-4 15-18h-3q-2 11-12 15-10-4-12-15z',
];
export function rankBadge(i: number, size = 24) {
  const officer = i >= 8, edge = officer ? '#f0c93f' : '#c9d0bb';
  return `<svg class="rank-badge" viewBox="0 0 48 52" width="${size}" height="${size * 52 / 48}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M4 4h40v28q-4 12-20 18Q8 44 4 32z" style="fill:${officer ? '#23303f' : '#2b3522'};stroke:${edge};stroke-width:2.5"/><path d="${MARKS[Math.max(0, Math.min(MARKS.length - 1, i))]}" style="fill:${edge}"/></svg>`;
}
const FAMILY: Record<string, string> = {
  'Précision': 'M24 12v8M24 32v8M10 26h8M30 26h8M24 17a9 9 0 1 0 .1 0', 'Tireur d’élite': 'M8 26q16-18 32 0-16 18-32 0zM24 21a5 5 0 1 0 .1 0', 'Armes': 'M9 22h30v6H27l-3 9h-6l2-9H9z',
  'Grenades': 'M24 18a11 11 0 1 0 .1 0M20 12h9v6h-9zM29 13l8 6', 'Combat rapproché': 'M12 38l20-24 4 1-1 5-19 22M30 30l8 8M10 22l8 8', 'Stratégie': 'M10 38V14l9 8 5-12 5 12 9-8v24z',
  'Performances': 'M28 8L13 29h9l-3 15 16-23h-9z', 'Survie': 'M24 40S9 31 9 20a8 8 0 0 1 15-4 8 8 0 0 1 15 4c0 11-15 20-15 20z', 'Défense': 'M10 12h28v14q-3 11-14 15-11-4-14-15z',
  'Conquête': 'M14 42V10M14 11h22l-6 8 6 8H14', 'Objectifs': 'M24 11a15 15 0 1 0 .1 0M16 26l6 6 11-12', 'Opérations': 'M24 9l15 9v16l-15 9-15-9V18zM24 19v14M17 26h14',
  'Campagnes': 'M10 40l12-28 6 14 4-7 8 21z', 'Médical': 'M19 11h10v9h9v10h-9v9H19v-9h-9V20h9z', 'Sauvetage': 'M24 40S9 31 9 20a8 8 0 0 1 15-4 8 8 0 0 1 15 4c0 11-15 20-15 20zM24 19v11M18.500 24.500h11', 'Soutien': 'M14 20h20v18H14zM19 20v-7h10v7M24 24v10M19 29h10', 'Coopération': 'M16 16a5 5 0 1 0 .1 0M32 16a5 5 0 1 0 .1 0M8 38q0-12 8-12t8 12q0-12 8-12t8 12', 'Secret': 'M17 20q0-9 7-9t7 8q0 5-7 8v5M24 38v2',
};
export function titleBadge(family: string, color: string | null, size = 30) {
  const c = color ?? '#59604f';
  return `<svg class="rank-badge" viewBox="0 0 48 52" width="${size}" height="${size * 52 / 48}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M24 2l20 12v24L24 50 4 38V14z" style="fill:#10150f;stroke:${c};stroke-width:3"/><path d="${FAMILY[family] ?? FAMILY.Secret}" style="fill:none;stroke:${c};stroke-width:2.6;stroke-linejoin:round;stroke-linecap:round"/></svg>`;
}
// emblème affiché avec l'étiquette : celui du titre d'exploit choisi, sinon celui du grade
export function emblem(tag: { rank: number; title: string; tier: number }, size = 24) {
  const t = TITLES.find(x => x.id === tag.title);
  return t ? titleBadge(t.family, TIERS[tag.tier - 1]?.color ?? null, size) : rankBadge(tag.rank, size);
}
