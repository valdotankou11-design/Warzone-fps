// like : arme de base dont l'arme reprend prise en main, animations et famille de son
// control : part du recul qui ne dévie pas sur le côté ; mobility : vitesse de déplacement ; head : multiplicateur à la tête
export type Weapon = { name: string; cat: 'assault' | 'smg' | 'pistol' | 'sniper' | 'shotgun' | 'lmg'; like: 0 | 1 | 2 | 3; auto: boolean; dmg: number; rate: number; mag: number; res: number; spread: number; recoil: number; control: number; mobility: number; head: number; rel: number; pellets: number; range: number; fov: number; len: number; ammo: string; pitch: number };
export const weapons: Weapon[] = [
  { name: 'AK-47', cat: 'assault', like: 0, auto: true, dmg: 28, rate: .1, mag: 30, res: 120, spread: .018, recoil: .009, control: 1, mobility: 1, head: 2, rel: 2, pellets: 1, range: 80, fov: 48, len: .8, ammo: '7,62 × 39 mm', pitch: 1 },
  { name: 'Pistolet', cat: 'pistol', like: 1, auto: false, dmg: 24, rate: .22, mag: 12, res: 60, spread: .012, recoil: .016, control: 1, mobility: 1, head: 2, rel: 1.2, pellets: 1, range: 50, fov: 55, len: .3, ammo: '9 × 19 mm', pitch: 1 },
  { name: 'Précision', cat: 'sniper', like: 2, auto: false, dmg: 90, rate: 1.1, mag: 5, res: 25, spread: .001, recoil: .05, control: 1, mobility: 1, head: 2, rel: 2.8, pellets: 1, range: 150, fov: 20, len: 1.2, ammo: '.308', pitch: 1 },
  { name: 'Pompe', cat: 'shotgun', like: 3, auto: false, dmg: 14, rate: .85, mag: 6, res: 30, spread: .07, recoil: .045, control: 1, mobility: 1, head: 2, rel: 2.5, pellets: 8, range: 30, fov: 60, len: .7, ammo: 'Calibre 12', pitch: 1 },
  // armes à trouver sur le terrain
  { name: 'M4A1', cat: 'assault', like: 0, auto: true, dmg: 25, rate: .08, mag: 30, res: 120, spread: .015, recoil: .008, control: .85, mobility: 1, head: 2, rel: 2.1, pellets: 1, range: 80, fov: 46, len: .8, ammo: '5,56 × 45 mm', pitch: 1.18 },
  { name: 'MP5', cat: 'smg', like: 0, auto: true, dmg: 19, rate: .075, mag: 30, res: 150, spread: .024, recoil: .006, control: .85, mobility: 1.06, head: 2, rel: 1.7, pellets: 1, range: 45, fov: 55, len: .55, ammo: '9 × 19 mm', pitch: 1.4 },
  { name: 'SVD', cat: 'sniper', like: 2, auto: false, dmg: 55, rate: .4, mag: 10, res: 30, spread: .003, recoil: .03, control: .6, mobility: .93, head: 2, rel: 3, pellets: 1, range: 130, fov: 28, len: 1.2, ammo: '7,62 × 54 mm R', pitch: 1.12 },
  { name: 'SPAS-12', cat: 'shotgun', like: 3, auto: false, dmg: 11, rate: .45, mag: 8, res: 32, spread: .085, recoil: .04, control: .6, mobility: .95, head: 2, rel: 3, pellets: 8, range: 28, fov: 60, len: .75, ammo: 'Calibre 12', pitch: .88 },
  { name: 'M249', cat: 'lmg', like: 0, auto: true, dmg: 24, rate: .085, mag: 100, res: 200, spread: .03, recoil: .008, control: .65, mobility: .85, head: 1.75, rel: 4.5, pellets: 1, range: 90, fov: 52, len: 1, ammo: '5,56 × 45 mm', pitch: .8 },
  { name: 'Desert Eagle', cat: 'pistol', like: 1, auto: false, dmg: 55, rate: .4, mag: 7, res: 35, spread: .014, recoil: .04, control: .6, mobility: 1.02, head: 2, rel: 1.5, pellets: 1, range: 55, fov: 55, len: .35, ammo: '.50 AE', pitch: .72 },
];
export const BASE_WEAPONS = 4;       // les armes de départ (les seules en ligne)
export const CARRY_SLOTS = 4;        // emplacements d'armes sans sac qui en ajoute

// ───── Survie (Mission 4) : toutes les valeurs d'équilibrage sont ici ─────
export const PLAYER = {
  maxHealth: 100,
  maxArmor: 100, startArmor: 75, // armure au début, à la réapparition et au ravitaillement
  respawnDelay: 5,               // secondes avant que la réapparition soit autorisée
  transition: .6,                // fondu entre la mort et le retour au combat
  protection: 2,                 // invulnérabilité après réapparition (annulée si on tire)
  maxDeaths: 5,
};
export const WIN_KILLS = 15;
export const SCORE = { kill: 100, headshot: 50, dangerous: 50, commander: 300, objective: 150, capture: 400, defense: 600, secondary: 250 };
export const UNLOCK_ALL = true; // true : toutes les missions jouables immédiatement
export const PICKUPS = [
  { kind: 'ammo', x: -15, z: -18 }, { kind: 'ammo', x: -8, z: 10 }, { kind: 'ammo', x: 20, z: -2 },
  { kind: 'armor', x: -20, z: -8 }, { kind: 'armor', x: -14, z: 13 }, { kind: 'nade', x: -10, z: 5 }, { kind: 'nade', x: 17, z: -12 },
] as const;
// armor = part des dégâts que l'armure intercepte ; wear = points d'armure usés par point absorbé
export const DAMAGE_TYPES = {
  bullet: { armor: .5, wear: 1 },
  grenade: { armor: .35, wear: 1.5 },
  explosion: { armor: .35, wear: 1.5 },
  environment: { armor: 0, wear: 0 }, // le feu ignore le gilet
};
export const SPAWNS = [{ x: 0, z: 34 }, { x: -33, z: 33 }, { x: 33, z: 35 }, { x: -34, z: 2 }, { x: 34, z: -16 }, { x: -12, z: -34 }, { x: 4, z: -36 }, { x: 16, z: 2 }];
export const MEDKITS = [{ x: -5, z: 22 }, { x: -24, z: -20 }, { x: 18, z: -4 }, { x: -26, z: 15 }];
export const MEDKIT = { amount: 40, charges: 1, restock: 30 }; // restock en secondes
export const HAZARDS = [{ name: 'Incendie', x: -9, z: -25, radius: 1.3, damage: 6, every: .5 }];

// taille des combattants : hauteur des yeux et zones de touche (mètres), partagées par le jeu et le serveur
export const EYE = 1.78, EYE_LOW = 1.2;
export const BODY = { top: 2.1, head: 1.66, legs: .95, crouched: 1.62, headLow: 1.24 };
