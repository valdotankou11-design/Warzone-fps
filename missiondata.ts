// Les trois missions de démonstration (données seules : modifiables sans toucher au code)
import type { Step, Unit, Order } from './objectives';
import type { Spot, Wave } from './waves';
export type Secondary = { id: 'commander' | 'nodeath' | 'integrity' | 'fast'; title: string; value?: number };
export type Reward = { points: number; perk?: 'grenade' | 'armor'; label: string };
export type Mission = { id: string; name: string; description: string; start: Spot; maxDeaths: number; requires?: string; steps: Step[]; secondary: Secondary[]; reward: Reward };

const hold = (x: number, z: number, r: number): Order => ({ type: 'hold', x, z, r });
const guard = (kind: number, x: number, z: number, o: Order, tag?: string, commander = false): Unit => ({ kind, x, z, order: o, tag, commander });
const attack = (kind: number, x: number, z: number, at: Spot, r = 6): Unit => ({ kind, x, z, order: { type: 'attack', x: at.x, z: at.z, r } });

const hangar = { x: -24, z: -21 }, post = { x: -12, z: 8 }, antenna = { x: 27, z: -8 };
const h = hold(hangar.x, hangar.z, 8), a = hold(antenna.x, antenna.z, 9);
const POINTS: Spot[] = [{ x: -34, z: 2 }, { x: -12, z: -34 }, { x: 4, z: -36 }, { x: 34, z: -16 }, { x: -33, z: 33 }, { x: 30, z: 6 }];
const wave = (kinds: number[], level: number): Wave => ({ kinds, level, points: POINTS, delay: 8 });

export const MISSIONS: Mission[] = [
  {
    id: 'ironshield', name: 'OPÉRATION IRON SHIELD', description: 'Prenez trois installations : poste de contrôle, communications, dépôt.', start: { x: -18, z: 20 }, maxDeaths: 4,
    steps: [
      { type: 'capture', title: 'Phase 1 sur 3 : poste de contrôle Alpha', duration: 10, at: { x: -18, z: -10 }, r: 6, spawn: [guard(0, -20, -14, hold(-18, -10, 8)), guard(0, -14, -8, hold(-18, -10, 8)), guard(1, -22, -6, hold(-18, -10, 8))] },
      { type: 'capture', title: 'Phase 2 sur 3 : centre de communication Bravo', duration: 12, at: { x: 0, z: 2 }, r: 6, spawn: [guard(3, -3, -2, hold(0, 2, 8)), guard(0, 3, 5, hold(0, 2, 8)), guard(2, 2, -14, hold(0, -6, 8)), guard(1, -8, 2, hold(0, 2, 8))] },
      { type: 'capture', title: 'Phase 3 sur 3 : dépôt logistique Charlie', duration: 14, at: { x: 23, z: -8 }, r: 6, spawn: [guard(3, 21, -11, hold(23, -8, 8), undefined, true), guard(0, 26, -6, hold(23, -8, 8)), guard(1, 24, -13, hold(23, -8, 8)), guard(2, 32, -2, hold(28, -5, 8)), attack(0, 34, -16, { x: 23, z: -8 })] },
    ],
    secondary: [{ id: 'commander', title: 'Neutraliser le commandant' }, { id: 'nodeath', title: 'Ne pas mourir' }],
    reward: { points: 1200, label: 'Insigne « Iron Shield »' },
  },
  {
    id: 'reconquete', name: 'RECONQUÊTE', description: 'Reprenez le hangar A1.', start: { x: 0, z: 34 }, maxDeaths: 3,
    steps: [
      { type: 'reach', title: 'Rejoindre le hangar A1', at: { x: -24, z: -12 }, r: 9, spawn: [
        guard(0, -28, -24, h, 'garnison'), guard(0, -20, -24, h, 'garnison'), guard(1, -18, -14, h, 'garnison'), guard(3, -29, -15, h, 'garnison'), guard(3, -24, -27, h, 'garnison', true)] },
      { type: 'eliminate', title: 'Éliminer la garnison', tag: 'garnison', at: hangar, r: 8 },
      { type: 'capture', title: 'Capturer le hangar', duration: 12, at: hangar, r: 6, spawn: [
        attack(0, -12, -34, hangar), attack(1, -36, -4, hangar), attack(0, -8, -20, hangar)] },
    ],
    secondary: [{ id: 'commander', title: 'Neutraliser le commandant' }, { id: 'nodeath', title: 'Ne pas mourir' }],
    reward: { points: 500, perk: 'grenade', label: '+1 grenade au départ' },
  },
  {
    id: 'defense', name: 'DÉFENSE DE LA BASE', description: 'Protégez le poste de transmission.', start: { x: -3, z: 22 }, maxDeaths: 3, requires: 'reconquete',
    steps: [
      { type: 'reach', title: 'Rejoindre le poste de transmission', at: post, r: 7 },
      { type: 'defend', title: 'Repousser 3 vagues', target: 'post', at: post, r: 7, waves: [
        wave([0, 0, 1, 0], 0), wave([0, 1, 1, 2, 0, 3], 0), wave([1, 0, 2, 3, 1, 0, 3], 1)] },
    ],
    secondary: [{ id: 'integrity', title: 'Garder le poste à 60 %', value: .6 }, { id: 'nodeath', title: 'Ne pas mourir' }],
    reward: { points: 800, perk: 'armor', label: 'Armure complète au départ' },
  },
  {
    id: 'sabotage', name: 'SABOTAGE', description: 'Détruisez l’antenne ennemie puis exfiltrez-vous.', start: { x: -7, z: 29 }, maxDeaths: 3, requires: 'defense',
    steps: [
      { type: 'reach', title: 'Approcher la station radio', at: antenna, r: 17, spawn: [
        guard(0, 22, -5, a), guard(0, 31, -3, a), guard(2, 32, -15, a), guard(3, 22, -12, a), guard(3, 30, -10, a, undefined, true)] },
      { type: 'destroy', title: 'Détruire l’antenne', target: 'antenna', at: antenna, r: 4, alarm: [
        attack(1, 4, -36, antenna), attack(0, 34, 6, antenna), attack(1, 6, 2, antenna)] },
      { type: 'extract', title: 'Rejoindre la zone d’extraction', duration: 3, limit: 90, at: { x: -33, z: 33 }, r: 4 },
    ],
    secondary: [{ id: 'commander', title: 'Neutraliser le commandant' }, { id: 'fast', title: 'Terminer en moins de 3 min', value: 180 }],
    reward: { points: 1000, label: 'Insigne « Saboteur »' },
  },
];
