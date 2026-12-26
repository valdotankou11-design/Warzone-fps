export const weapons = [
  { name: 'AK-47', dmg: 28, rate: .1, mag: 30, res: 120, spread: .018, recoil: .009, rel: 2, pellets: 1, range: 80, fov: 48, len: .8 },
  { name: 'Pistolet', dmg: 24, rate: .22, mag: 12, res: 60, spread: .012, recoil: .016, rel: 1.2, pellets: 1, range: 50, fov: 55, len: .3 },
  { name: 'Précision', dmg: 90, rate: 1.1, mag: 5, res: 25, spread: .001, recoil: .05, rel: 2.8, pellets: 1, range: 150, fov: 20, len: 1.2 },
  { name: 'Pompe', dmg: 14, rate: .85, mag: 6, res: 30, spread: .07, recoil: .045, rel: 2.5, pellets: 8, range: 30, fov: 60, len: .7 },
];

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
export const UNLOCK_ALL = false; // true : toutes les missions jouables immédiatement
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
