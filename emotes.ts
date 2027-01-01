// Émotes : catalogue, conditions de déblocage et poses du corps entier. Sans rendu : testable seul et lu par le serveur.
// Repère : le soldat regarde vers +z ; sa main droite est du côté -x.

export type V3 = [number, number, number];
export type Pose = {
  r: V3; l: V3;            // position des mains droite et gauche (repère du buste)
  er: V3; el: V3;          // direction vers laquelle pointent les coudes
  legR: V3; legL: V3;      // cuisse avant/arrière, écartement, genou
  up: V3; head: V3;        // rotations du buste et de la tête
  y: number; yaw: number;  // hauteur du corps et rotation sur lui-même
  prop: '' | 'tags' | 'flare'; glint: number; sparks: number;
};
export type Emote = {
  id: string; name: string; family: string; level: number; need?: { stat: 'medGiven'; n: number; text: string };
  duration: number; key: number; desc: string; tones: number[]; pose(t: number): Partial<Pose>;
  fx?: Fx; frame?: [number, number]; // effet spécial ; cadrage de l'illustration (hauteur visée, hauteur cadrée)
};
export type Fx = 'dj' | 'guitar' | 'drums' | 'angel' | 'phoenix' | 'fireball' | 'shockwave' | 'storm' | 'aura' | 'fireworks' | 'trophy' | 'crown' | 'bills' | 'hearts' | 'laugh' | 'sleep' | 'coffee' | 'flag' | 'cloud' | 'hologram' | 'robot';

export const REST: Pose = { r: [-.36, .82, .03], l: [.36, .82, .03], er: [-.5, -.2, -.8], el: [.5, -.2, -.8], legR: [0, -.03, 0], legL: [0, .03, 0], up: [0, 0, 0], head: [0, 0, 0], y: 0, yaw: 0, prop: '', glint: 0, sparks: 0 };

const clamp = (v: number) => Math.max(0, Math.min(1, v));
export const smooth = (v: number) => { const k = clamp(v); return k * k * (3 - 2 * k); };
// progression lissée entre deux instants
const at = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
const mix = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
// trajectoire par images clés : [instant, valeur]
function path(t: number, keys: [number, V3][]): V3 {
  let prev = keys[0];
  for (const k of keys) { if (t < k[0]) return mix(prev[1], k[1], at(t, prev[0], k[0])); prev = k; }
  return prev[1];
}
const sin = Math.sin, PI = Math.PI;
const window_ = (t: number, a: number, b: number) => at(t, a, a + .25) * (1 - at(t, b - .25, b));

const E = (id: string, name: string, family: string, level: number, duration: number, key: number, tones: number[], desc: string, pose: Emote['pose'], need?: Emote['need']): Emote => ({ id, name, family, level, duration, key, tones, desc, pose, need });
// émote à effet spécial
const S = (fx: Fx, name: string, family: string, level: number, duration: number, key: number, frame: [number, number], tones: number[], desc: string, pose: Emote['pose']): Emote => ({ ...E(fx, name, family, level, duration, key, tones, desc, pose), fx, frame });
const beat = (notes: number[], times: number) => Array.from({ length: times }, () => notes).flat();
// genoux fléchis en cadence, pour les morceaux de musique
const groove = (t: number, rate: number, k: number) => { const b = Math.abs(sin(t * rate)) * k; return { y: -.05 * b, legR: [-.22 * b, -.1 * k, .42 * b] as V3, legL: [-.22 * b, .1 * k, .42 * b] as V3 }; };

export const EMOTES: Emote[] = [
  E('salute', 'Salut réglementaire', 'Salutations militaires', 1, 3.2, 1.6, [520], 'Talons joints, buste droit, la main à la tempe.', t => {
    const k = at(t, .15, .55) - at(t, 2.4, 2.75);
    return { r: mix(REST.r, [-.15, 1.73, .17], k), er: [-1, -.15, .2], head: [-.08 * k, 0, 0], up: [-.05 * k, 0, 0], legR: [0, 0, 0], legL: [0, 0, 0] };
  }),
  E('hello', 'Salut amical', 'Salutations militaires', 1, 3, 1.3, [620, 780], 'Un grand signe de la main, la tête inclinée.', t => {
    const k = window_(t, .1, 2.8), w = sin(t * 9) * .14;
    return { r: mix(REST.r, [-.5 + w, 1.84, .14], k), er: [-1, -.7, 0], head: [0, 0, .14 * k], up: [0, 0, .05 * k + w * .12 * k], legR: [0, -.07, 0] };
  }),
  E('clap', 'Applaudissements', 'Gestes de respect', 1, 3.4, 1.5, [900, 900, 900], 'Les deux paumes se rejoignent devant la poitrine.', t => {
    const k = window_(t, .1, 3.2), gap = .045 + .15 * Math.abs(sin(t * 8.5));
    return { r: mix(REST.r, [-gap, 1.34, .44], k), l: mix(REST.l, [gap, 1.34, .44], k), er: [-1, -.8, -.1], el: [1, -.8, -.1], head: [.07 * k, 0, 0], up: [.04 * k, 0, 0], legR: [0, 0, 0], legL: [0, 0, 0] };
  }),
  E('copy', 'Bien reçu', 'Communication non verbale', 2, 2.6, 1.7, [700, 900], 'Deux tapes sur le casque puis le pouce levé.', t => {
    const tap = Math.max(0, sin(t * 11)) * (t < 1.1 ? 1 : 0);
    return { r: path(t, [[0, REST.r], [.35, [-.2, 1.82, .1]], [1.1, [-.2, 1.82, .1]], [1.4, [-.2, 1.36, .52]], [2.2, [-.2, 1.36, .52]], [2.6, REST.r]]).map((v, i) => i === 0 ? v + tap * .06 : v) as V3, er: [-1, -.4, 0], head: [t > 1.3 && t < 2.2 ? sin((t - 1.3) * 12) * .12 : 0, 0, 0] };
  }),
  E('victory', 'Poings levés', 'Gestes de victoire', 3, 3.6, 1.2, [520, 660, 880], 'Les deux poings brandis, encore et encore.', t => {
    const k = window_(t, .1, 3.4), pump = Math.abs(sin(t * 5.2));
    return { r: mix(REST.r, [-.46, 1.78 + pump * .2, .1], k), l: mix(REST.l, [.46, 1.78 + pump * .2, .1], k), er: [-1, -.5, 0], el: [1, -.5, 0], head: [-.3 * k, 0, 0], up: [-.1 * k, 0, 0], legR: [0, -.2 * k, .15 * pump * k], legL: [0, .2 * k, .15 * pump * k], y: -.03 * pump * k, sparks: k * .7 };
  }),
  E('regroup', 'Sur moi', 'Communication non verbale', 4, 3.2, 1.1, [440, 440], 'Bras en moulinet au-dessus du casque, puis le doigt désigne le sol.', t => {
    const c = t * 9;
    const r: V3 = t < 2 ? mix(REST.r, [-.18 + Math.cos(c) * .16, 1.98, .06 + sin(c) * .16], at(t, .1, .5)) : path(t, [[2, [-.18, 1.95, .1]], [2.4, [-.18, 1.02, .5]], [2.8, [-.18, 1.02, .5]], [3.2, REST.r]]);
    return { r, er: [-1, 0, -.2], head: [t > 2.3 ? .2 : -.15, t < 2 ? sin(t * 3) * .5 : 0, 0], legR: [.1, -.1, 0], legL: [-.15, .1, .1] };
  }),
  E('respect', 'Genou à terre', 'Gestes de respect', 5, 5, 2.4, [300], 'Un genou au sol, le poing sur le cœur, la tête baissée.', t => {
    const k = at(t, .2, 1.1) - at(t, 4, 4.8);
    return { legR: [.05 * k, -.03, 1.6 * k], legL: [-1.55 * k, .06, 1.5 * k], y: -.36 * k, up: [.1 * k, 0, 0], head: [.5 * k, 0, 0], r: mix(REST.r, [.02, 1.27, .25], k), er: [-1, -.6, 0], l: mix(REST.l, [.17, .95, .36], k), el: [1, 0, -.3] };
  }),
  E('comeon', 'Amène-toi', 'Gestes de provocation', 7, 3.2, 1.4, [560, 420], 'Une main sur la hanche, l’autre invite à approcher.', t => {
    const k = window_(t, .1, 3), flick = Math.max(0, sin(t * 7.5));
    return { r: mix(REST.r, [-.14, 1.24 + flick * .2, .56 - flick * .2], k), er: [-.6, -1, 0], l: mix(REST.l, [.25, .99, .04], k), el: [1, 0, -.1], head: [-.05, -.18 * k, -.16 * k], up: [-.09 * k, .2 * k, 0], legR: [-.2 * k, -.1 * k, .1 * k], legL: [.08 * k, .12 * k, 0] };
  }),
  E('facepalm', 'Désespoir', 'Gestes humoristiques', 9, 3.6, 1.8, [330, 250], 'La main sur le visage, les épaules qui tombent.', t => {
    const k = at(t, .2, .7) - at(t, 2.9, 3.4), shake = t > 1 && t < 2.8 ? sin((t - 1) * 8) * .16 : 0;
    return { r: mix(REST.r, [-.03 + shake * .12, 1.67, .23], k), er: [-1, -.8, .2], l: mix(REST.l, [.24, .99, .04], k), el: [1, 0, -.2], head: [.32 * k, shake, 0], up: [.16 * k, 0, 0], legL: [0, .1 * k, 0] };
  }),
  E('sentry', 'Pas de la sentinelle', 'Danses originales', 12, 6.4, 1.15, [392, 523, 392, 659], 'Une marche dansée : genoux hauts, tambour imaginaire et salut final.', t => {
    const k = window_(t, .1, 5.1), b = sin(t * 6.5), a = Math.max(0, b), c = Math.max(0, -b);
    const end = at(t, 5, 5.3) - at(t, 5.9, 6.3);
    let r: V3 = mix(REST.r, [-.3, 1.12 + a * .3, .36], k), l: V3 = mix(REST.l, [.3, 1.12 + c * .3, .36], k);
    r = mix(r, [-.15, 1.73, .17], end); l = mix(l, REST.l, end);
    return { r, l, er: [-1, -.3, -.3], el: [1, -.3, -.3], legR: [-1.15 * a * k, -.05, 1.5 * a * k], legL: [-1.15 * c * k, .05, 1.5 * c * k], y: Math.abs(b) * .07 * k, up: [0, b * .3 * k, -b * .08 * k], head: [0, -b * .25 * k, b * .1 * k], yaw: sin(t * 1.625) * .7 * k };
  }),
  E('flex', 'Gros bras', 'Poses spectaculaires', 15, 4.4, 1.5, [260, 390], 'Double pose de force, de face puis de trois quarts.', t => {
    const k = window_(t, .1, 4.2), turn = at(t, 1.8, 2.3) - 2 * at(t, 2.9, 3.4) + at(t, 3.8, 4.2), tense = sin(t * 22) * .008;
    return { r: mix(REST.r, [-.42 + tense, 1.72, .08], k), l: mix(REST.l, [.42 - tense, 1.72, .08], k), er: [-1, -.45, 0], el: [1, -.45, 0], legR: [0, -.22 * k, .12 * k], legL: [0, .22 * k, .12 * k], y: -.04 * k, up: [-.08 * k, turn * .25, 0], head: [-.1 * k, turn * .4, 0], yaw: turn * .75 };
  }),
  E('jump', 'Saut du vainqueur', 'Gestes de célébration', 18, 3.4, .72, [523, 659, 784, 1047], 'Deux bonds, les bras vers le ciel.', t => {
    const hop = (a: number, b: number) => t > a && t < b ? sin((t - a) / (b - a) * PI) : 0;
    const air = hop(.45, 1.05) + hop(1.55, 2.15), dip = hop(.1, .45) + hop(1.05, 1.55) + hop(2.15, 2.5), arms = window_(t, .35, 3.1);
    return { y: air * .55 - dip * .16, legR: [-.5 * air - .55 * dip, -.1 * air, 1.3 * air + 1.1 * dip], legL: [-.2 * air - .55 * dip, .1 * air, 1.6 * air + 1.1 * dip], r: mix(REST.r, [-.38, 2.04, .06], arms), l: mix(REST.l, [.38, 2.04, .06], arms), er: [-1, -.3, 0], el: [1, -.3, 0], head: [-.3 * arms, 0, 0], sparks: t > .45 && t < 2.6 ? 1 : 0 };
  }),
  E('spin', 'Toupie de caserne', 'Danses originales', 22, 6, 1.5, [440, 554, 659, 554], 'Pirouettes sur une jambe, puis bras croisés face au public.', t => {
    const spin = at(t, .5, 3.6), k = window_(t, .2, 3.9), x = at(t, 3.7, 4.1) - at(t, 5.4, 5.8);
    let r: V3 = mix(REST.r, [-.82, 1.45 + sin(t * 6) * .12, .02], k), l: V3 = mix(REST.l, [.82, 1.45 - sin(t * 6) * .12, .02], k);
    r = mix(r, [.14, 1.26, .25], x); l = mix(l, [-.14, 1.19, .28], x);
    return { r, l, er: [-.3, -1, -.3], el: [.3, -1, -.3], yaw: spin * PI * 4, legL: [-.9 * k, .1 * k + .12 * x, 1.7 * k], legR: [0, -.02 - .12 * x, 0], y: Math.abs(sin(t * 6)) * .05 * k, head: [-.12 * x, 0, .12 * x], up: [-.1 * x, 0, 0], sparks: k * .5 };
  }),
  E('brothers', 'Plaques des frères d’armes', 'Animations de camaraderie', 10, 6.4, 2.6, [587, 880, 1175], 'Le soldat sort les plaques d’un camarade, les présente à la lumière et les garde près du cœur.', t => {
    const chest: V3 = [-.04, 1.28, .23];
    const r = path(t, [[0, REST.r], [.7, chest], [1.1, chest], [1.9, [-.16, 1.62, .48]], [3.6, [-.16, 1.62, .48]], [4.4, chest], [5.6, chest], [6.3, REST.r]]);
    const bow = at(t, 4.3, 4.9) - at(t, 5.6, 6.1);
    return { r, er: [-1, -.7, 0], l: path(t, [[0, REST.l], [4, REST.l], [4.7, [.06, 1.18, .25]], [5.6, [.06, 1.18, .25]], [6.3, REST.l]]), el: [1, -.6, 0], head: [t < 4.2 ? -.14 * window_(t, 1.4, 3.8) : .42 * bow, -.12 * window_(t, 1.4, 3.8), 0], up: [.08 * bow, 0, 0], legR: [0, -.04, 0], prop: t > 1.05 && t < 5 ? 'tags' : '', glint: window_(t, 1.9, 3.7) };
  }, { stat: 'medGiven', n: 3, text: 'Donner 3 trousses utilisées par un coéquipier' }),
  E('flare', 'Dernier éclat', 'Poses spectaculaires', 35, 6.6, 2.4, [330, 495, 660, 990], 'Une torche de signalisation brandie dans une gerbe d’étincelles.', t => {
    const k = at(t, .4, 1.3) - at(t, 5.4, 6.2);
    const r = path(t, [[0, REST.r], [.45, [-.24, .98, .2]], [1.3, [-.3, 2.02, .2]], [5.4, [-.3, 2.02, .2]], [6.4, REST.r]]);
    return { r, er: [-1, -.2, 0], l: mix(REST.l, [.25, .99, .06], k), el: [1, 0, -.2], legR: [.22 * k, -.2 * k, .1 * k], legL: [-.42 * k, .2 * k, .35 * k], y: -.09 * k, up: [-.1 * k, -.18 * k, 0], head: [-.28 * k, -.2 * k, 0], prop: t > .45 && t < 6 ? 'flare' : '', glint: k, sparks: k };
  }),
];

const SPECIAL: Emote[] = [
  S('dj', 'Platines de campagne', 'Danses originales', 4, 7, 2.2, [1.2, 2], beat([110, 220, 165, 220, 110, 330, 165, 262], 6), 'Une table de mixage apparaît : il fait tourner les disques et les notes s’envolent.', t => {
    const k = window_(t, .1, 6.7), up = window_(t, 3.4, 4.6), scratch = sin(t * 14) * .09;
    return { ...groove(t, 5.2, k), r: mix(REST.r, up ? [-.4, 1.95 + sin(t * 10) * .08, .15] : [-.27, 1.04, .42 + scratch], k), l: mix(REST.l, [.27, 1.04 + Math.abs(sin(t * 5.2)) * .03, .44], k), er: [-1, -.3, -.4], el: [1, -.3, -.4], head: [.18 * k * Math.abs(sin(t * 5.2)), sin(t * 2.6) * .25 * k, 0], up: [.1 * k, sin(t * 2.6) * .12 * k, 0] };
  }),
  S('guitar', 'Solo endiablé', 'Danses originales', 8, 6, 2, [1.2, 2], beat([196, 247, 294, 392, 330, 294], 6), 'Une guitare de lumière apparaît pour un solo à genoux fléchis.', t => {
    const k = window_(t, .1, 5.8), lean = window_(t, 2.6, 4.6), strum = sin(t * 15) * .1;
    return { ...groove(t, 6, k), r: mix(REST.r, [-.12, 1.03 + strum, .28], k), l: mix(REST.l, [.46, 1.3 + sin(t * 3) * .06, .24], k), er: [-1, -.2, -.3], el: [.6, -1, 0], up: [-.22 * lean, .3 * k, 0], head: [-.3 * lean + .12 * Math.abs(sin(t * 6)) * k, -.2 * k, 0] };
  }),
  S('drums', 'Batterie de fortune', 'Danses originales', 14, 6, 1.6, [1.1, 2], beat([98, 98, 392, 98, 147, 392], 7), 'Fûts et cymbales apparaissent : un roulement qui finit les baguettes en l’air.', t => {
    const k = window_(t, .1, 5.8), end = window_(t, 4.4, 5.6), a = sin(t * 13);
    return { r: mix(REST.r, end ? [-.3, 1.95, .2] : [-.3 - Math.max(0, sin(t * 2.2)) * .18, 1.05 + Math.max(0, a) * .28, .42], k), l: mix(REST.l, end ? [.3, 1.95, .2] : [.26, 1.05 + Math.max(0, -a) * .28, .42], k), er: [-1, -.4, -.2], el: [1, -.4, -.2], legR: [-.3 * k, -.16 * k, .5 * k], legL: [-.3 * k, .16 * k, .5 * k], y: -.08 * k, head: [.14 * Math.abs(a) * k, sin(t * 2.2) * .3 * k, 0], up: [.08 * k, 0, 0] };
  }),
  S('angel', 'Ailes de lumière', 'Poses spectaculaires', 16, 7, 3.2, [1.45, 2.9], [523, 659, 784, 1047, 1319], 'Les yeux levés, deux ailes de lumière se déploient et le soulèvent doucement.', t => {
    const k = at(t, .3, 1.8) - at(t, 5.6, 6.8), float = sin(t * 2.4) * .04;
    return { r: mix(REST.r, [-.62, 1.28, .14], k), l: mix(REST.l, [.62, 1.28, .14], k), er: [-.4, -1, -.3], el: [.4, -1, -.3], head: [-.5 * k, 0, 0], up: [-.08 * k, 0, 0], legR: [.12 * k, -.02, .1 * k], legL: [-.1 * k, .02, .5 * k], y: (.32 + float) * k };
  }),
  S('phoenix', 'Envol du phénix', 'Poses spectaculaires', 40, 7, 3.4, [1.5, 3], [220, 277, 330, 440, 554, 659], 'Recroquevillé puis relevé d’un coup, des ailes de feu dans le dos.', t => {
    const down = at(t, .2, 1) - at(t, 1.6, 2), rise = at(t, 1.6, 2.3) - at(t, 5.6, 6.8), flap = sin(t * 5) * .08;
    const r = mix(mix(REST.r, [.05, 1.2, .3], down), [-.66, 1.75 + flap, .02], rise), l = mix(mix(REST.l, [-.05, 1.13, .32], down), [.66, 1.75 + flap, .02], rise);
    return { r, l, er: [-1, -.5, 0], el: [1, -.5, 0], head: [.5 * down - .35 * rise, 0, 0], up: [.3 * down - .1 * rise, 0, 0], legR: [-.7 * down, -.1 * rise, 1.3 * down], legL: [-.7 * down - .2 * rise, .1 * rise, 1.3 * down + .4 * rise], y: -.28 * down + .26 * rise };
  }),
  S('fireball', 'Poings de feu', 'Poses spectaculaires', 6, 4.6, 1.05, [1.25, 2], [180, 90, 180, 90, 180, 90, 120, 60], 'Un enchaînement de directs qui crachent des boules de feu aussitôt dissipées.', t => {
    const k = window_(t, .1, 4.4), big = at(t, 2.9, 3.2) - at(t, 3.9, 4.3), punch = (n: number) => { const c = (t - .35 - n * .35) / .7; return t > .35 && t < 2.8 && c >= 0 && c % 1 < .5 ? sin((c % 1) * 2 * PI) : 0; };
    const r = mix(mix(REST.r, [-.2, 1.34, .2 + punch(0) * .36], k), [-.07, 1.3, .55], big), l = mix(mix(REST.l, [.2, 1.3, .2 + punch(1) * .36], k), [.07, 1.3, .55], big);
    return { r, l, er: [-1, -.6, -.5], el: [1, -.6, -.5], up: [.08 * k, (punch(0) - punch(1)) * .3, 0], head: [.04, 0, 0], legR: [.25 * k, -.14 * k, .15 * k], legL: [-.35 * k, .14 * k, .4 * k], y: -.07 * k };
  }),
  S('shockwave', 'Onde de choc', 'Gestes de victoire', 24, 4.6, 1.7, [1.05, 2.3], [70, 55, 40], 'Un bond, le poing frappe le sol et une onde lumineuse s’étend.', t => {
    const air = t > .35 && t < 1.05 ? sin((t - .35) / .7 * PI) : 0, hit = at(t, .95, 1.1) - at(t, 3, 3.6);
    const r = path(t, [[0, REST.r], [.7, [-.25, 2.02, .05]], [1.1, [-.14, .78, .46]], [3, [-.14, .78, .46]], [3.8, REST.r]]);
    return { r, l: mix(REST.l, [.5, 1.25, -.2], hit), er: [-1, 0, -.3], el: [.5, 0, -1], y: air * .45 - .36 * hit, legR: [.05 * hit, -.05, 1.6 * hit + air], legL: [-1.5 * hit - .4 * air, .08, 1.5 * hit + air], up: [.34 * hit, 0, 0], head: [-.15 * hit, 0, 0] };
  }),
  S('storm', 'Maître de l’orage', 'Poses spectaculaires', 30, 5.6, 2.2, [1.4, 2.6], [60, 1200, 50, 900, 45], 'Les bras vers le ciel, la foudre crépite autour de lui.', t => {
    const k = window_(t, .2, 5.4), j = sin(t * 37) * .012;
    return { r: mix(REST.r, [-.45 + j, 1.98, .12], k), l: mix(REST.l, [.45 - j, 1.98, .12], k), er: [-1, -.4, 0], el: [1, -.4, 0], head: [-.35 * k, 0, 0], up: [-.1 * k, 0, 0], legR: [0, -.24 * k, .1 * k], legL: [0, .24 * k, .1 * k] };
  }),
  S('aura', 'Méditation en apesanteur', 'Gestes de respect', 20, 7, 3, [1.1, 2.1], [262, 330, 392, 330], 'Assis en tailleur au-dessus du sol, des orbes tournent autour de lui.', t => {
    const k = at(t, .2, 1.4) - at(t, 5.8, 6.8), float = sin(t * 2) * .05;
    return { r: mix(REST.r, [-.34, .98, .34], k), l: mix(REST.l, [.34, .98, .34], k), er: [-1, 0, -.4], el: [1, 0, -.4], legR: [-1.5 * k, -.75 * k, 2.2 * k], legL: [-1.35 * k, .75 * k, 2.2 * k], y: (.02 + float) * k, head: [.08 * k, 0, 0] };
  }),
  S('fireworks', 'Feu d’artifice', 'Gestes de célébration', 28, 6.4, 2.4, [1.8, 3.4], [523, 784, 1047, 784, 1319], 'Il pointe le ciel et les fusées éclatent en bouquets au-dessus de lui.', t => {
    const k = window_(t, .1, 6.2), a = window_(t, .4, 2.2), b = window_(t, 2.2, 4), both = window_(t, 4, 6);
    return { r: mix(mix(REST.r, [-.28, 2.03, .15], Math.max(a, both)), [-.25, 1, .06], b), l: mix(mix(REST.l, [.28, 2.03, .15], Math.max(b, both)), [.25, 1, .06], a), er: [-1, -.2, 0], el: [1, -.2, 0], head: [-.4 * k, 0, 0], up: [-.07 * k, (a - b) * .2, 0], legR: [0, -.12 * k, 0], legL: [0, .12 * k, 0], y: Math.abs(sin(t * 4)) * .04 * both };
  }),
  S('trophy', 'Le champion', 'Gestes de victoire', 11, 5.4, 2.2, [1.4, 2.2], [523, 659, 784, 1047, 784, 1047], 'Il soulève une coupe dorée sous une pluie de confettis.', t => {
    const k = window_(t, .1, 5.2), lift = at(t, .9, 1.7) - at(t, 4.4, 5), pump = sin(t * 6) * .05 * lift;
    return { r: mix(mix(REST.r, [-.1, 1.15, .38], k), [-.13, 2 + pump, .16], lift), l: mix(mix(REST.l, [.1, 1.15, .38], k), [.13, 2 + pump, .16], lift), er: [-1, -.3, 0], el: [1, -.3, 0], head: [-.25 * lift, 0, 0], up: [-.08 * lift, sin(t * 2) * .25 * lift, 0], legR: [0, -.12 * k, 0], legL: [0, .12 * k, 0] };
  }),
  S('crown', 'Le sacre', 'Poses spectaculaires', 45, 6.4, 3.4, [1.45, 2.3], [392, 523, 659, 784, 1047], 'Une couronne descend du ciel et se pose sur son casque.', t => {
    const k = window_(t, .2, 6.2), pose = at(t, 2.6, 3.2) - at(t, 5.4, 6);
    return { r: mix(REST.r, [-.02, 1.27, .26], pose), l: mix(mix(REST.l, [.4, 1.05, .1], k), [.55, 1.35, .25], pose), er: [-1, -.6, 0], el: [1, -.3, 0], head: [-.25 * (k - pose) - .08 * pose, 0, 0], up: [-.08 * pose, 0, 0], legR: [0, -.05 * k, 0], legL: [-.15 * pose, .08 * k, .15 * pose] };
  }),
  S('bills', 'Pluie de billets', 'Gestes de provocation', 13, 5, 1.8, [1.25, 2], [1568, 2093, 1568, 2093], 'Il distribue des liasses d’un geste dédaigneux.', t => {
    const k = window_(t, .1, 4.8), flick = Math.max(0, sin(t * 9));
    return { r: mix(REST.r, [-.05 - flick * .55, 1.28 + flick * .12, .48], k), l: mix(REST.l, [.08, 1.2, .34], k), er: [-1, -1, 0], el: [1, -.6, 0], head: [-.16 * k, -.2 * k, .1 * k], up: [-.12 * k, 0, 0], legR: [-.25 * k, -.1 * k, .12 * k], legL: [.06 * k, .1 * k, 0] };
  }),
  S('hearts', 'Du fond du cœur', 'Animations de camaraderie', 2, 4, 1.8, [1.4, 1.8], [659, 784, 988], 'Les mains en cœur sur la poitrine, et des cœurs qui montent.', t => {
    const k = window_(t, .1, 3.8), sway = sin(t * 3.4);
    return { r: mix(REST.r, [-.06, 1.36 + sway * .03, .4], k), l: mix(REST.l, [.06, 1.36 + sway * .03, .4], k), er: [-1, -.2, 0], el: [1, -.2, 0], head: [0, 0, sway * .14 * k], up: [0, 0, sway * .09 * k], legR: [0, -.02, 0], legL: [-.1 * k, .03, .35 * k] };
  }),
  S('laugh', 'Mort de rire', 'Gestes humoristiques', 3, 4.4, 1.5, [1.3, 2], [500, 420, 500, 420, 500, 420], 'Plié en deux, une main sur le ventre, l’autre qui pointe.', t => {
    const k = window_(t, .1, 4.2), shake = sin(t * 17) * k, bend = .2 + .22 * Math.abs(sin(t * 2.2));
    return { r: mix(REST.r, [-.32, 1.2, .55], k), l: mix(REST.l, [.05, 1.03, .25], k), er: [-1, -.5, 0], el: [1, -.4, 0], up: [bend * k + shake * .03, 0, 0], head: [-.25 * k + shake * .08, 0, shake * .05], y: -.06 * k, legR: [-.25 * k, -.12 * k, .4 * k], legL: [-.25 * k, .12 * k, .4 * k] };
  }),
  S('sleep', 'Petite sieste', 'Gestes humoristiques', 17, 6.6, 3, [1, 2], [220, 165, 220, 165], 'Il s’assoit, la tête sur les mains, et les « Z » s’envolent.', t => {
    const k = at(t, .2, 1.4) - at(t, 5.4, 6.4), breathe = sin(t * 2.4) * .03;
    return { legR: [-1.5 * k, -.12 * k, .25 * k], legL: [-1.6 * k, .12 * k, .5 * k], y: -.68 * k, r: mix(REST.r, [.08, 1.52, .2], k), l: mix(REST.l, [.14, 1.46, .22], k), er: [-1, -1, 0], el: [1, -1, 0], head: [(.12 + breathe) * k, 0, .42 * k], up: [(-.16 + breathe) * k, 0, .06 * k] };
  }),
  S('coffee', 'Pause café', 'Gestes humoristiques', 5, 5.4, 2, [1.45, 1.6], [330, 262], 'Une tasse fumante, une longue gorgée et un soupir de contentement.', t => {
    const k = window_(t, .1, 5.2), sip = at(t, 1.4, 2) - at(t, 3, 3.6);
    return { r: mix(mix(REST.r, [-.16, 1.2, .42], k), [-.04, 1.55, .27], sip), l: mix(REST.l, [.25, .99, .04], k), er: [-1, -.8, 0], el: [1, 0, -.2], head: [-.28 * sip + .06 * at(t, 3.6, 4) * k, 0, 0], up: [-.07 * sip, 0, 0], legR: [-.12 * k, -.06 * k, .2 * k], legL: [0, .08 * k, 0] };
  }),
  S('robot', 'Automate', 'Danses originales', 9, 6, 1.4, [1.3, 2], beat([440, 330, 550, 220], 8), 'Des gestes saccadés de machine, avec arcs électriques aux articulations.', t => {
    const k = window_(t, .1, 5.8), step = Math.floor(t * 2.6) % 4;
    const R: V3[] = [[-.5, 1.4, .3], [-.3, 1.75, .25], [-.62, 1.38, .02], [-.3, 1.05, .45]], L: V3[] = [[.3, 1.05, .45], [.5, 1.4, .3], [.3, 1.75, .25], [.62, 1.38, .02]];
    return { r: mix(REST.r, R[step], k), l: mix(REST.l, L[step], k), er: [-1, -1, 0], el: [1, -1, 0], up: [0, [.35, 0, -.35, 0][step] * k, 0], head: [0, [-.5, 0, .5, 0][step] * k, 0], legR: [step === 1 ? -.45 * k : 0, -.06 * k, step === 1 ? .7 * k : 0], legL: [step === 3 ? -.45 * k : 0, .06 * k, step === 3 ? .7 * k : 0] };
  }),
  S('flag', 'Porte-étendard', 'Gestes de célébration', 19, 5.8, 2, [1.6, 2.8], [392, 392, 523, 659], 'Il plante la hampe puis fait claquer un grand drapeau.', t => {
    const k = window_(t, .2, 5.6), wave = sin(t * 3) * .2 * at(t, 1.4, 2);
    return { r: mix(REST.r, [-.3 + wave, 1.62, .42], k), l: mix(REST.l, [-.18 + wave, 1.24, .42], k), er: [-1, -.6, 0], el: [.4, -1, 0], up: [-.05 * k, wave * .8, 0], head: [-.22 * k, wave, 0], legR: [.15 * k, -.16 * k, .1 * k], legL: [-.35 * k, .16 * k, .3 * k], y: -.05 * k };
  }),
  S('cloud', 'Mauvais temps personnel', 'Gestes humoristiques', 7, 5.6, 2.6, [1.4, 2.5], [200, 180, 160], 'Un petit nuage le poursuit et ne pleut que sur lui.', t => {
    const k = window_(t, .2, 5.4), look = at(t, .6, 1.2) - at(t, 2, 2.4), slump = at(t, 2.2, 3) - at(t, 4.8, 5.4);
    return { r: mix(mix(REST.r, [-.62, 1.25, .2], look), [-.2, .85, .2], slump), l: mix(mix(REST.l, [.62, 1.25, .2], look), [.2, .85, .2], slump), er: [-1, -1, 0], el: [1, -1, 0], head: [-.5 * look + .42 * slump, 0, 0], up: [.2 * slump, sin(t * 9) * .02 * k, 0], legR: [0, -.04, .2 * slump], legL: [0, .04, .2 * slump], y: -.04 * slump };
  }),
  S('hologram', 'Briefing holographique', 'Communication non verbale', 26, 5.8, 2.2, [1.25, 1.9], [880, 1175, 880, 1480], 'Il déploie une carte en trois dimensions et y trace un plan.', t => {
    const k = window_(t, .1, 5.6), open = at(t, .4, 1.2);
    return { r: mix(REST.r, [-.12 - .28 * open + sin(t * 3.1) * .14 * open, 1.22 + sin(t * 4.3) * .08, .46], k), l: mix(REST.l, [.12 + .3 * open, 1.16, .44], k), er: [-1, -.6, 0], el: [1, -.6, 0], head: [.3 * k, sin(t * 3.1) * .18 * k, 0], up: [.08 * k, 0, 0], legR: [0, -.08 * k, 0], legL: [0, .08 * k, 0] };
  }),
];
EMOTES.push(...SPECIAL);
EMOTES.sort((a, b) => a.level - b.level);

export const getEmote = (id: unknown) => typeof id === 'string' ? EMOTES.find(e => e.id === id) : undefined;
export const unlocked = (e: Emote, level: number, stat: (s: 'medGiven') => number) => level >= e.level && (!e.need || stat(e.need.stat) >= e.need.n);
export const condition = (e: Emote) => `Niveau ${e.level}${e.need ? ` · ${e.need.text}` : ''}`;

// pose à l'instant t : entrée et sortie en douceur depuis la position de repos
export function poseAt(e: Emote, t: number): Pose {
  const raw: Pose = { ...REST, ...e.pose(Math.max(0, Math.min(e.duration, t))) };
  const w = smooth(t / .3) * smooth((e.duration - t) / .35), out = { ...raw };
  for (const k of ['r', 'l', 'er', 'el', 'legR', 'legL', 'up', 'head'] as const) out[k] = mix(REST[k], raw[k], w);
  out.y = raw.y * w; out.glint = raw.glint * w; out.sparks = raw.sparks * w; // la rotation revient d'elle-même à un tour entier
  return out;
}

// ───── Emplacements de la roue ─────
export const SLOTS = 6, SLOT_KEY = 'wz-emotes';
export type Slots = (string | null)[];
type Store = { getItem(k: string): string | null; setItem(k: string, v: string): void };
export function loadSlots(store: Store | undefined, can: (e: Emote) => boolean): Slots {
  let raw: unknown; try { raw = JSON.parse(store?.getItem(SLOT_KEY) ?? 'null'); } catch { raw = null; }
  const list = Array.isArray(raw) ? raw : ['salute', 'hello', 'copy', 'victory'];
  const seen = new Set<string>();
  return Array.from({ length: SLOTS }, (_, i) => { const e = getEmote(list[i]); if (!e || !can(e) || seen.has(e.id)) return null; seen.add(e.id); return e.id; });
}
export const saveSlots = (store: Store | undefined, s: Slots) => { try { store?.setItem(SLOT_KEY, JSON.stringify(s)); } catch { /* stockage indisponible : la roue reste valable pour la session */ } };
// placer une émote : elle quitte son ancien emplacement, une émote verrouillée est refusée
export function assign(s: Slots, slot: number, id: string | null, can: (e: Emote) => boolean): Slots | null {
  const e = id === null ? null : getEmote(id);
  if (slot < 0 || slot >= SLOTS || (id !== null && (!e || !can(e)))) return null;
  return s.map((v, i) => i === slot ? id : v === id ? null : v);
}
