// Plans des installations (données seules). Repère local : [forme, couleur, x, y, z, largeur, hauteur, profondeur, rx, ry, rz]
export type Spec = { parts: any[][]; walls: number[][] }; // walls : [x, z, largeur, hauteur, profondeur]
const make = (f: (s: Spec, block: (c: number, x: number, z: number, w: number, h: number, d: number) => void, p: (...a: any[]) => void) => void) => {
  const s: Spec = { parts: [], walls: [] }, p = (...a: any[]) => { s.parts.push(a); };
  f(s, (c, x, z, w, h, d) => { p('box', c, x, h / 2, z, w, h, d); s.walls.push([x, z, w, h, d]); }, p);
  return s;
};
const bags = (s: Spec, x: number, z: number, along: boolean) => {
  s.walls.push([x, z, along ? 3.2 : .9, 1.1, along ? .9 : 3.2]);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { const k = i * .8 - 1.2; s.parts.push(['bag', r % 2 ? 0xa8915f : 0xbda474, x + (along ? k : 0), .18 + r * .3, z + (along ? 0 : k), .45, .19, .3, 0, along ? 0 : Math.PI / 2, 0]); }
};

export const SITES: Record<string, Spec> = {
  // A : poste de contrôle routier, ouvert, barrière, guérite et mirador
  checkpoint: make((s, block, p) => {
    block(0x8d9468, -4.5, -1.5, 2.6, 2.7, 2.6); p('box', 0x3f4a2e, -4.5, 2.85, -1.5, 3.3, .25, 3.3); p('box', 0x25333f, -3.17, 1.6, -1.5, .06, .8, 1.8);
    for (const a of [-1, 1]) for (const b of [-1, 1]) block(0x6d5138, 4.5 + a, -3 + b, .25, 4.6, .25);
    p('box', 0x8a6a48, 4.5, 4.7, -3, 2.8, .2, 2.8); p('cone', 0x56663c, 4.5, 6.9, -3, 2.4, 1.2, 2.4); for (const a of [-1.3, 1.3]) { p('box', 0x6d5138, 4.5, 5.2, -3 + a, 2.8, .8, .12); p('box', 0x6d5138, 4.5 + a, 5.2, -3, .12, .8, 2.8); }
    block(0x333333, -3.4, 3.2, .35, 1.2, .35); for (let i = 0; i < 7; i++) p('box', i % 2 ? 0xffffff : 0xc92f2f, -2.8 + i * .8, 1.5 + i * .09, 3.2, .8, .16, .16, 0, 0, .11);
    bags(s, 1.5, 4.6, true); bags(s, -5.2, 2, false);
  }),
  // B : centre de communication, bâtiment technique, paraboles, mât, générateur
  comms: make((s, block, p) => {
    block(0xd4d6cf, -5.5, -5, 4, 3.2, 3); p('box', 0x5d6468, -5.5, 3.35, -5, 4.4, .3, 3.4); p('box', 0x1d3a46, -4.4, 1.1, -3.46, 1, 2.1, .06); p('box', 0x2f62a8, -6.3, 2, -3.46, 1.4, .6, .06);
    block(0x4b4f52, 5.5, -5, .7, 11, .7); for (let y = 2; y <= 10; y += 2) p('box', y % 4 ? 0xc92f2f : 0xe8e8e0, 5.5, y, -5, 2.6 - y * .18, .12, 2.6 - y * .18);
    for (const [x, y, z] of [[5.5, 8, -4.3], [-6.5, 4.2, -5]]) { p('cyl', 0xe8e8e0, x, y, z, .9, .18, .9, 1.1); p('cyl', 0x333333, x, y + .1, z + .4, .06, .9, .06, 1.1); }
    block(0xc9a227, 5.5, 5, 2.4, 1.4, 1.6); p('cyl', 0x222222, 6.2, 1.8, 5, .14, .9, .14); for (const z of [-1.5, 1.5]) p('box', 0x15170f, 5.5, .05, z * 1.6, .14, .08, 5);
    for (const [x, z] of [[-5.5, 4], [-5.5, 6]]) block(0x8a9096, x, z, .8, 1.8, 1.2);
    bags(s, 0, -6.5, true); bags(s, 0, 6.5, true);
  }),
  // C : dépôt logistique, conteneurs en couloirs, quai, caisses et chariot
  depot: make((s, block, p) => {
    for (const [x, z, w, d, c] of [[-5.5, -3.5, 2.6, 6, 0x2f62a8], [5.5, 1, 2.6, 6, 0x9a4034], [0, -5, 6, 2.6, 0x3f7a55]]) { block(c, x, z, w, 2.6, d); for (let k = -2.5; k <= 2.5; k += .83) p('box', c, x + (w > d ? k : 0), 1.3, z + (w > d ? 0 : k), w > d ? .14 : w + .12, 2.4, w > d ? d + .12 : .14); }
    p('box', 0xb0872f, -5.5, 3.6, -3.5, 2.4, 2, 4);
    block(0x8f8d86, 0, 4.6, 7, .9, 2.2); p('box', 0xc9a227, 0, .93, 3.6, 7, .06, .16);
    for (const [x, y, z] of [[-2, 1.3, 4.6], [-.8, 1.3, 4.9], [-1.4, 2.05, 4.7], [2.4, 1.3, 4.6]]) p('box', 0x8d6a38, x, y, z, 1.1, .75, 1.1);
    block(0xd8a31c, -4.5, 3, 1.2, 1.1, 2); p('box', 0x333333, -4.5, 1.8, 2.2, 1, 1.8, .12); for (const x of [-4.8, -4.2]) p('box', 0x333333, x, .25, 4.5, .15, .08, 1.2);
    block(0x596a3c, 3.2, -3, 1.4, 1, 1.4); block(0x596a3c, -2.4, 1.8, 1.4, 1, 1.4);
  }),
  // base bleue : avant-poste en sacs de sable avec tente de commandement
  blueBase: make((s, block, p) => {
    for (const x of [-7.5, 7.5]) bags(s, x, -3, true); bags(s, -9, 0, false); bags(s, 9, 0, false);
    block(0x52667a, -8, 3, 3.6, 2, 2.6); for (const a of [-1, 1]) p('box', 0x33475c, -8, 2.45, 3 + a * .65, 3.9, .14, 1.7, a * .55);
    for (const [x, z] of [[7.5, 2], [8.9, 2], [8.2, 3.3]]) block(0x2f62a8, x, z, 1.2, 1.3, 1.2);
  }),
  // base rouge : retranchement de conteneurs et filets bruns
  redBase: make((s, block, p) => {
    block(0x7a3b2e, -8.5, 0, 2.6, 2.6, 5); block(0x6a5a38, 8.5, 1, 5, 2.4, 2.4);
    for (const x of [-7, 7]) { block(0x8a8578, x, 4.5, 2.6, 1.1, .8); p('box', 0xa4432f, x, 1.2, 4.5, 2.7, .18, .9); }
    for (const x of [6, 11]) for (const z of [-2, 2]) p('box', 0x4a3a2a, x, 1.6, z - 1, .14, 3.2, .14); p('box', 0x5a4a32, 8.5, 3.25, -1, 5.6, .12, 4.6);
  }),
  // survie : réduit fortifié avec trois accès
  bunker: make((s, block, p) => {
    block(0x7d8076, -6, 3.5, .8, 1.8, 6); block(0x7d8076, 6, 3.5, .8, 1.8, 6); block(0x7d8076, 0, 6.6, 8, 1.8, .8);
    bags(s, -3.6, -4.5, true); bags(s, 3.6, -4.5, true); block(0x596a3c, -4.6, 4.8, 1.4, 1, 1.2); block(0x596a3c, 4.6, 4.8, 1.4, 1, 1.2);
    for (const x of [-6, 6]) { p('cyl', 0x333333, x, 2.9, 6.4, .08, 2.2, .08); p('ball', 0xffd9a0, x, 4.1, 6.4, .25, .25, .25); }
  }),
};

export type Place = { id: string; x: number; z: number; letter?: string };
const ABC: Place[] = [{ id: 'checkpoint', x: -18, z: -10, letter: 'A' }, { id: 'comms', x: 0, z: 2, letter: 'B' }, { id: 'depot', x: 23, z: -8, letter: 'C' }];
export const LAYOUTS: Record<string, Place[]> = {
  dom: ABC, ironshield: ABC,
  ctf: [{ id: 'blueBase', x: 0, z: 34 }, { id: 'redBase', x: 4, z: -36 }],
  surv: [{ id: 'bunker', x: 0, z: 32 }],
};
