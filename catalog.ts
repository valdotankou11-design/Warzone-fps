// Catalogue des équipements : données pures (aucun rendu), partagées par le jeu, la boutique, les tests et le serveur.
// Pour ajouter un article : une ligne ici, sa forme dans outfit.ts (ou la forme d'un article existant).

import { CHARACTERS } from './characters.ts';

export const SLOTS = {
  body: 'Personnage', uniform: 'Uniforme', pants: 'Pantalon', vest: 'Gilet', helmet: 'Casque', face: 'Masque', eyes: 'Lunettes', comms: 'Radio',
  gloves: 'Gants', arms: 'Bras', knees: 'Genoux', boots: 'Bottes', back: 'Sac', belt: 'Ceinture',
} as const;
export type Slot = keyof typeof SLOTS;
export const SLOT_IDS = Object.keys(SLOTS) as Slot[];
// emplacements qu'on ne peut pas laisser vides
export const REQUIRED: Slot[] = ['body', 'uniform', 'pants', 'boots'];

// Couleurs et camouflages. camo > 0 : motif calculé par le matériau (voir outfit.ts)
export type Finish = { id: string; name: string; color: number; camo: number; price: number };
export const FINISHES: Finish[] = [
  { id: 'olive', name: 'Olive', color: 0x595b36, camo: 0, price: 0 },
  { id: 'bluegray', name: 'Bleu gris', color: 0x4a5a6c, camo: 0, price: 0 },
  { id: 'coyote', name: 'Coyote', color: 0x8a6b45, camo: 0, price: 0 },
  { id: 'black', name: 'Noir', color: 0x25262a, camo: 0, price: 60 },
  { id: 'ranger', name: 'Vert ranger', color: 0x3c4a34, camo: 0, price: 60 },
  { id: 'gray', name: 'Gris loup', color: 0x6d7275, camo: 0, price: 60 },
  { id: 'woodland', name: 'Camouflage forêt', color: 0x55603a, camo: 1, price: 180 },
  { id: 'desert', name: 'Camouflage désert', color: 0xb89a6a, camo: 2, price: 180 },
  { id: 'digital', name: 'Numérique vert', color: 0x5d6a48, camo: 3, price: 220 },
  { id: 'urban', name: 'Numérique urbain', color: 0x777d82, camo: 5, price: 220 },
  { id: 'tiger', name: 'Tigre', color: 0x5a5a30, camo: 4, price: 260 },
  { id: 'multi', name: 'Multi-terrain', color: 0x8b7d58, camo: 6, price: 300 },
];

// Effets réels, appliqués en solo et en campagne. En ligne, l'équipement est normalisé (cosmétique).
export type Effects = {
  armorStart?: number; // points d'armure ajoutés à l'armure de départ
  protect?: number;    // part des dégâts de balles et d'explosions retirée
  speed?: number;      // variation de la vitesse de déplacement
  reserve?: number;    // variation de la réserve de munitions
  nades?: number;      // grenades supplémentaires au départ
  heal?: number;       // variation des soins des trousses
  radar?: number;      // minicarte : ennemis visibles dans ce rayon (mètres)
  slots?: number;      // emplacements d’armes supplémentaires
};
export type Item = { id: string; slot: Slot; name: string; desc: string; price: number; level: number; fx?: Effects };

const item = (slot: Slot, id: string, name: string, price: number, desc: string, fx?: Effects, level = 1): Item => ({ id: `${slot}.${id}`, slot, name, desc, price, level, fx });
export const ITEMS: Item[] = [
  ...CHARACTERS.map(c => item('body', c.id, c.name, 0, c.desc)),
  item('uniform', 'shirt', 'Chemise de combat', 0, 'Chemise respirante, manches renforcées.'),
  item('uniform', 'field', 'Uniforme de combat', 150, 'Veste à quatre poches et col droit.'),
  item('uniform', 'jacket', 'Veste tactique', 260, 'Veste épaisse, capuche repliée et pattes d’épaule.'),
  item('uniform', 'smock', 'Parka d’éclaireur', 420, 'Coupe longue, grandes poches de poitrine.', undefined, 3),
  item('pants', 'straight', 'Pantalon militaire', 0, 'Coupe droite réglementaire.'),
  item('pants', 'cargo', 'Pantalon cargo', 140, 'Grandes poches latérales.'),
  item('pants', 'tactical', 'Pantalon tactique', 240, 'Renforts aux cuisses et poches à rabat.'),
  item('pants', 'reinforced', 'Pantalon renforcé', 360, 'Empiècements épais et sangles.', undefined, 3),

  item('vest', 'none', 'Sans gilet', 0, 'Plus léger, mais peu protégé.', { armorStart: -25, speed: .04 }),
  item('vest', 'rig', 'Harnais porte-chargeurs', 120, 'Transporte les chargeurs, protection minimale.', { armorStart: -10, speed: .02, reserve: .1 }),
  item('vest', 'light', 'Gilet tactique', 0, 'Équipement réglementaire équilibré.'),
  item('vest', 'plate', 'Porte-plaques', 520, 'Plaques avant et arrière, sangles larges.', { armorStart: 15, speed: -.04 }, 2),
  item('vest', 'heavy', 'Gilet pare-balles lourd', 900, 'Col, épaulières et plastron bas.', { armorStart: 25, protect: .08, speed: -.08 }, 4),

  item('helmet', 'none', 'Tête nue', 0, 'Aucune coiffe.'),
  item('helmet', 'standard', 'Casque M-90', 0, 'Casque d’infanterie réglementaire.'),
  item('helmet', 'cap', 'Casquette militaire', 80, 'Casquette à visière.'),
  item('helmet', 'boonie', 'Chapeau de brousse', 110, 'Bord large contre le soleil.'),
  item('helmet', 'beret', 'Béret', 140, 'Béret incliné avec insigne.'),
  item('helmet', 'fast', 'Casque FAST', 320, 'Découpe haute et rails latéraux.'),
  item('helmet', 'recon', 'FAST reconnaissance', 480, 'Rails, lampe, batterie et support frontal.', undefined, 2),
  item('helmet', 'ballistic', 'Casque lourd à visière', 620, 'Protège-nuque et visière relevable.', undefined, 3),

  item('face', 'none', 'Visage découvert', 0, ''),
  item('face', 'scarf', 'Chèche', 90, 'Foulard remonté sur le nez.'),
  item('face', 'balaclava', 'Cagoule', 130, 'Cagoule intégrale, yeux visibles.'),
  item('face', 'mask', 'Demi-masque balistique', 240, 'Coque rigide sur le bas du visage.'),
  item('face', 'gas', 'Masque respiratoire', 450, 'Masque complet avec deux cartouches.', undefined, 3),

  item('eyes', 'none', 'Sans lunettes', 0, ''),
  item('eyes', 'clear', 'Lunettes de protection', 60, 'Verres clairs.'),
  item('eyes', 'shades', 'Lunettes tactiques', 130, 'Verres fumés enveloppants.'),
  item('eyes', 'goggles', 'Masque de vision', 210, 'Grand écran avec sangle.'),
  item('eyes', 'nvg', 'Jumelles de nuit (relevées)', 560, 'Double optique fixée au front. Aspect seulement.', undefined, 4),

  item('comms', 'none', 'Sans radio', 0, ''),
  item('comms', 'earpiece', 'Oreillette', 120, 'Micro discret et fil torsadé.'),
  item('comms', 'headset', 'Casque radio tactique', 380, 'La minicarte montre les ennemis à moins de 18 m.', { radar: 18 }, 2),

  item('gloves', 'none', 'Mains nues', 0, ''),
  item('gloves', 'tactical', 'Gants tactiques', 0, 'Gants souples.'),
  item('gloves', 'fingerless', 'Mitaines', 80, 'Bouts des doigts libres.'),
  item('gloves', 'combat', 'Gants de combat', 220, 'Coques sur les phalanges et manchettes.'),

  item('arms', 'none', 'Sans protection', 0, ''),
  item('arms', 'patch', 'Écusson d’unité', 70, 'Écusson sur les deux épaules.'),
  item('arms', 'watch', 'Montre de mission', 110, 'Montre au poignet gauche.'),
  item('arms', 'elbow', 'Coudières', 160, 'Coques aux coudes.'),
  item('arms', 'guard', 'Protège-avant-bras', 280, 'Plaques rigides sanglées.'),

  item('knees', 'none', 'Sans genouillères', 0, ''),
  item('knees', 'soft', 'Genouillères souples', 0, 'Mousse et sangle.'),
  item('knees', 'hard', 'Genouillères à coque', 150, 'Coque rigide.'),
  item('knees', 'greaves', 'Jambières', 340, 'Genou et tibia protégés.', undefined, 2),

  item('boots', 'ranger', 'Rangers', 0, 'Bottes montantes polyvalentes.'),
  item('boots', 'desert', 'Bottes de désert', 160, 'Daim clair et semelle crantée.'),
  item('boots', 'low', 'Chaussures de combat', 300, 'Tige basse, plus vives mais moins stables.', { speed: .03, armorStart: -5 }, 2),
  item('boots', 'assault', 'Bottes d’assaut', 420, 'Tige haute et coque renforcée.', { speed: -.02, armorStart: 10 }, 3),

  item('back', 'none', 'Sans sac', 0, ''),
  item('back', 'hydration', 'Poche d’hydratation', 90, 'Sac plat avec tuyau.'),
  item('back', 'assault', 'Sac d’assaut', 340, 'Deux compartiments et sangles de compression.', { reserve: .25, speed: -.02, slots: 1 }),
  item('back', 'medic', 'Sac médical', 480, 'Croix d’identification, soins plus efficaces.', { heal: .5, speed: -.02 }, 2),
  item('back', 'radio', 'Sac radio', 520, 'Poste radio et longue antenne. Minicarte étendue (26 m).', { radar: 26, speed: -.03 }, 3),
  item('back', 'raid', 'Sac de raid', 700, 'Grand volume, tapis roulé et poches latérales.', { reserve: .5, nades: 1, speed: -.05, slots: 1 }, 3),

  item('belt', 'none', 'Ceinture simple', 0, ''),
  item('belt', 'pouches', 'Pochettes de ceinture', 100, 'Rangement pour chargeurs.', { reserve: .15 }),
  item('belt', 'holster', 'Étui de cuisse', 180, 'Holster sanglé sur la cuisse droite.'),
  item('belt', 'canteen', 'Kit de survie', 200, 'Gourde, lampe et couteau.'),
  item('belt', 'medkit', 'Trousse médicale', 320, 'Les trousses ramassées soignent davantage.', { heal: .25 }, 2),
  item('belt', 'grenades', 'Porte-grenades', 360, 'Une grenade de plus au départ.', { nades: 1 }, 2),
];

const BY_ID = new Map(ITEMS.map(i => [i.id, i]));
export const getItem = (id: string) => BY_ID.get(id);
export const getFinish = (id: string) => FINISHES.find(f => f.id === id);
export const itemsOf = (slot: Slot) => ITEMS.filter(i => i.slot === slot);

// Tenue : article et finition par emplacement
export type Worn = { id: string; finish: string };
export type Outfit = Record<Slot, Worn>;
const w = (id: string, finish: string): Worn => ({ id, finish });
export const DEFAULT_OUTFIT: Outfit = {
  body: w('body.marcus', 'olive'), uniform: w('uniform.shirt', 'bluegray'), pants: w('pants.straight', 'bluegray'), vest: w('vest.light', 'olive'), helmet: w('helmet.standard', 'bluegray'),
  face: w('face.none', 'olive'), eyes: w('eyes.none', 'black'), comms: w('comms.none', 'black'), gloves: w('gloves.tactical', 'olive'), arms: w('arms.none', 'olive'),
  knees: w('knees.soft', 'olive'), boots: w('boots.ranger', 'black'), back: w('back.none', 'olive'), belt: w('belt.none', 'olive'),
};
// toute valeur inconnue retombe sur la tenue réglementaire : utilisé aussi pour les tenues reçues du réseau
export function cleanOutfit(raw: unknown): Outfit {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Record<string, Partial<Worn>>;
  return Object.fromEntries(SLOT_IDS.map(s => {
    const def = DEFAULT_OUTFIT[s], v = src[s], id = typeof v?.id === 'string' && getItem(v.id)?.slot === s ? v.id : def.id;
    return [s, { id, finish: typeof v?.finish === 'string' && getFinish(v.finish) ? v.finish : def.finish }];
  })) as Outfit;
}
// format compact pour le réseau (un message est limité en taille et les chaînes à 64 caractères)
export const packOutfit = (o: Outfit): string[] => SLOT_IDS.map(s => `${o[s].id}:${o[s].finish}`);
export function unpackOutfit(list: unknown): Outfit {
  const raw: Record<string, Worn> = {};
  if (Array.isArray(list)) for (const e of list.slice(0, SLOT_IDS.length)) if (typeof e === 'string') { const [id, finish] = e.split(':'); raw[id.split('.')[0]] = { id, finish }; }
  return cleanOutfit(raw);
}

export type Stats = { armorStart: number; protect: number; speed: number; reserve: number; nades: number; heal: number; radar: number; slots: number };
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
// cumul des effets, borné : aucun assemblage ne rend invincible ni trop rapide
export function statsOf(o: Outfit): Stats {
  const s: Stats = { armorStart: 0, protect: 0, speed: 0, reserve: 0, nades: 0, heal: 0, radar: 0, slots: 0 };
  for (const slot of SLOT_IDS) {
    const fx = getItem(o[slot].id)?.fx; if (!fx) continue;
    s.armorStart += fx.armorStart ?? 0; s.protect += fx.protect ?? 0; s.speed += fx.speed ?? 0; s.reserve += fx.reserve ?? 0;
    s.nades += fx.nades ?? 0; s.heal += fx.heal ?? 0; s.radar = Math.max(s.radar, fx.radar ?? 0); s.slots += fx.slots ?? 0;
  }
  return { armorStart: clamp(s.armorStart, -35, 25), protect: clamp(s.protect, 0, .1), speed: clamp(s.speed, -.12, .08), reserve: clamp(s.reserve, 0, .6), nades: clamp(s.nades, 0, 2), heal: clamp(s.heal, 0, .6), radar: s.radar, slots: clamp(s.slots, 0, 1) };
}
export function describeEffects(fx?: Effects): string[] {
  if (!fx) return [];
  const pct = (v: number) => `${v > 0 ? '+' : '−'}${Math.round(Math.abs(v) * 100)} %`, out: string[] = [];
  if (fx.armorStart) out.push(`Armure de départ ${fx.armorStart > 0 ? '+' : '−'}${Math.abs(fx.armorStart)}`);
  if (fx.protect) out.push(`Dégâts subis −${Math.round(fx.protect * 100)} %`);
  if (fx.speed) out.push(`Vitesse ${pct(fx.speed)}`);
  if (fx.reserve) out.push(`Réserve de munitions ${pct(fx.reserve)}`);
  if (fx.nades) out.push(`Grenades +${fx.nades}`);
  if (fx.heal) out.push(`Soins des trousses ${pct(fx.heal)}`);
  if (fx.radar) out.push(`Détection minicarte ${fx.radar} m`);
  if (fx.slots) out.push(`Emplacement d’arme +${fx.slots}`);
  return out;
}
