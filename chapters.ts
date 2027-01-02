// Missions 2 à 9 de « Ligne de silence » : données pures (aucun moteur). Le déroulé est exécuté par chapterrun.ts.
import type { Line } from './story.ts';
import type { Unit } from './objectives.ts';

export type At = { x: number; z: number };
export type Place = 'base' | 'desert' | 'industrie' | 'foret' | 'station';
export type Prop =
  | { kind: 'antenna'; id: string; x: number; z: number }
  | { kind: 'desk' | 'cell' | 'transformer' | 'terminal' | 'charge' | 'post' | 'helipad' | 'crates' | 'markers'; id: string; x: number; z: number }
  | { kind: 'civil-line'; id: string; x: number; z: number }
  | { kind: 'fire'; id: string; x: number; z: number; from: number }   // s'allume à partir de cette étape
  | { kind: 'searchlight'; id: string; x: number; z: number; r: number; turn: number };
export type Who = 'mbarga' | 'lenz' | 'calder' | 'ingenieur1' | 'ingenieur2' | 'civil1' | 'civil2' | 'civil3';
export type Npc = { who: Who; x: number; z: number; yaw?: number };

type Base = { goal: string; spawn?: Unit[]; radio?: Line[]; timer?: number; waves?: { every: number; units: Unit[] } };
export type Step = Base & (
  | { type: 'reach'; at: At; r: number }
  | { type: 'talk'; at: At; label: string; lines: Line[]; follow?: Who[] }
  | { type: 'use'; at: At; label: string; hold?: number; done?: string }
  | { type: 'mark'; targets: string[] }
  | { type: 'escort'; at: At; r: number; who: Who[] }
  | { type: 'take'; zones: (At & { name: string })[]; seconds: number }
  | { type: 'defend'; at: At; r: number; seconds: number; protect?: Who }
  | { type: 'destroy'; target: 'armor'; from: At; to: At }
  | { type: 'choice'; at: At; label: string; title: string; text: string[]; options: { id: string; label: string; lines: Line[] }[] }
);
export type Bonus = { id: string; title: string } & ({ rule: 'quiet' } | { rule: 'alive' } | { rule: 'fast'; seconds: number } | { rule: 'civils' } | { rule: 'positions' } | { rule: 'escorts' } | { rule: 'quiet-until'; step: number });
export type ChapterRun = {
  id: string; place: Place; name: string; weather: 'clair' | 'couvert' | 'pluie' | 'brouillard' | 'poussiere' | 'neige'; hour: number;
  start: At & { yaw: number }; props: Prop[]; npcs: Npc[]; intro: Line[]; steps: Step[]; bonus: Bonus[]; ending: Line[];
  stealth?: boolean; gift?: string; initial?: Unit[];
};

const u = (kind: number, x: number, z: number, r = 5): Unit => ({ kind, x, z, order: { type: 'hold', x, z, r } });
const rush = (kind: number, x: number, z: number, tx: number, tz: number): Unit => ({ kind, x, z, order: { type: 'attack', x: tx, z: tz, r: 5 } });
const say = (who: string, text: string): Line => ({ who, text });
const SARR = (t: string) => say('Commandant Sarr', t), MBARGA = (t: string) => say('Lieutenant Mbarga', t), LENZ = (t: string) => say('Ingénieure Lenz', t),
  CALDER = (t: string) => say('Commandant Calder', t), NARR = (t: string) => say('Narration', t);

export const RUNS: ChapterRun[] = [
  {
    id: 'recon', place: 'foret', name: 'YEUX SUR LA CRÊTE', weather: 'brouillard', hour: 7, stealth: true,
    start: { x: 0, z: 35, yaw: 0 }, npcs: [],
    props: [{ kind: 'antenna', id: 'a1', x: -27, z: 2 }, { kind: 'antenna', id: 'a2', x: 25, z: -8 }, { kind: 'antenna', id: 'a3', x: 2, z: -30 }],
    initial: [u(0, -20, 8, 7), u(3, 20, -2, 7), u(2, 8, -24, 6), u(0, -6, -12, 9)],
    intro: [NARR('Les plans récupérés désignent trois postes d’écoute sur les crêtes, au nord de la vallée.'), MBARGA('Rook, il me faut les trois antennes. Visez-les aux jumelles et gardez-les en ligne de mire.'), SARR('Vous êtes seul là-haut. S’ils vous voient, ils sauront que nous avons leurs plans.')],
    steps: [
      { type: 'mark', goal: 'Marquer les trois antennes (maintenir la visée)', targets: ['a1', 'a2', 'a3'] },
      { type: 'reach', goal: 'Redescendre au point de départ', at: { x: 0, z: 35 }, r: 4, radio: [MBARGA('Les trois sont relevées. Attendez… elles ne sont pas tournées vers nous. Elles écoutent les villages.')], spawn: [u(1, 0, 18, 6)] },
    ],
    bonus: [{ id: 'ghost', title: 'Aucune alerte', rule: 'quiet' }, { id: 'alive', title: 'Ne pas mourir', rule: 'alive' }],
    ending: [MBARGA('Ils n’espionnent pas la Coalition. Ils écoutent chaque maison de Tarn.'), SARR('Alors quelqu’un veut savoir qui parlera. Rentrez, Rook.')],
  },
  {
    id: 'intel', place: 'industrie', name: 'LE CARNET GRIS', weather: 'couvert', hour: 17.5,
    start: { x: 0, z: 36, yaw: 0 },
    props: [{ kind: 'desk', id: 'registre', x: 23, z: 21 }, { kind: 'fire', id: 'f1', x: 18, z: 12, from: 2 }, { kind: 'fire', id: 'f2', x: 10, z: 20, from: 2 }, { kind: 'fire', id: 'f3', x: 30, z: 11, from: 2 }, { kind: 'fire', id: 'f4', x: 4, z: 6, from: 2 }],
    npcs: [{ who: 'civil1', x: 27, z: 22, yaw: -1.6 }, { who: 'civil2', x: 19, z: 23, yaw: 2.4 }, { who: 'civil3', x: -20, z: 18, yaw: .8 }],
    initial: [u(0, 12, 16, 6), u(1, 6, 2, 7), u(3, 26, 6, 5)],
    intro: [NARR('Un comptable d’Ocre consigne chaque paiement du protocole dans un registre gris.'), SARR('Le registre est au dépôt ferroviaire, dans le bureau sud-est. Les employés sont des civils : ils n’ont rien signé.'), MBARGA('Faites vite. S’ils se sentent découverts, ils brûleront les archives.')],
    steps: [
      { type: 'reach', goal: 'Atteindre le bureau des comptes', at: { x: 23, z: 27 }, r: 3 },
      { type: 'use', goal: 'Saisir le registre', at: { x: 23, z: 21 }, label: 'Prendre le registre gris', hold: 2, radio: [MBARGA('Quelqu’un a déclenché l’incendie des archives. Sortez de là.')] },
      { type: 'reach', goal: 'Sortir avant que les archives ne brûlent', at: { x: 0, z: 36 }, r: 4, timer: 60, spawn: [rush(1, -30, 10, 23, 21), rush(0, 32, -6, 23, 21), u(3, 0, 22, 4)] },
    ],
    bonus: [{ id: 'civils', title: 'Épargner les employés civils', rule: 'civils' }, { id: 'alive', title: 'Ne pas mourir', rule: 'alive' }],
    ending: [MBARGA('Tous les virements partent d’un compte civil. Une seule signature : « Héron ».'), SARR('Un civil paie une armée privée pour couper sa propre vallée. Trouvez-moi pourquoi.')],
  },
  {
    id: 'rescue', place: 'desert', name: 'LA MAIN TENDUE', weather: 'clair', hour: 18.4,
    start: { x: -34, z: 34, yaw: -.75 },
    props: [{ kind: 'cell', id: 'cellule', x: 24, z: -23.9 }, { kind: 'helipad', id: 'lz', x: -30, z: 30 }],
    npcs: [{ who: 'mbarga', x: 24, z: -25, yaw: 0 }],
    initial: [u(0, 8, 4, 7), u(3, 20, -12, 5), u(2, 28, -14, 4), u(1, -6, -10, 8)],
    intro: [NARR('Mbarga a été pris pendant une écoute. Ocre le transfère à la tombée du jour.'), SARR('Il est retenu dans une maison de Tarn. Ramenez-le avant l’arrivée du convoi.'), LENZ('Il connaît les relais. S’ils l’emmènent, ils connaîtront les nôtres.')],
    steps: [
      { type: 'talk', goal: 'Libérer Mbarga', at: { x: 24, z: -25 }, label: 'Détacher Mbarga', follow: ['mbarga'], lines: [MBARGA('Rook… Ma famille est à Tarn. Je ne vous l’avais pas dit.'), MBARGA('Leur chef, Calder, a prononcé le nom de la concession. Sortons d’ici.')] },
      { type: 'escort', goal: 'Escorter Mbarga jusqu’à la zone d’extraction', at: { x: -30, z: 30 }, r: 4.5, who: ['mbarga'], timer: 200, radio: [SARR('Le convoi arrive. Mbarga est blessé : il vous suit. Approchez-vous pour lui demander d’attendre.')], spawn: [rush(0, 34, 34, 0, 0), rush(1, -34, -30, 0, 0), u(0, -18, 8, 6)] },
    ],
    bonus: [{ id: 'alive', title: 'Sans mort', rule: 'alive' }, { id: 'fast', title: 'Moins de 5 minutes', rule: 'fast', seconds: 300 }],
    ending: [MBARGA('Calder travaille pour la société qui tient la concession du réseau. Pas pour Ocre seul.'), SARR('On vous soigne. Ensuite, on leur coupe le courant avant eux.')],
  },
  {
    id: 'sabotage', place: 'industrie', name: 'COURANT COUPÉ', weather: 'pluie', hour: 20.5,
    start: { x: -34, z: 34, yaw: -.75 }, npcs: [],
    props: [{ kind: 'transformer', id: 't1', x: -15, z: -12 }, { kind: 'transformer', id: 't2', x: 20, z: -8 }, { kind: 'civil-line', id: 'ligne', x: 5, z: -8 }],
    initial: [u(0, -18, -6, 6), u(3, -6, -18, 5), u(0, 16, -14, 6), u(2, 28, -2, 5), u(1, 0, 6, 9)],
    intro: [NARR('Le protocole tire son courant de deux transformateurs de la sous-station de l’Oued.'), LENZ('Les deux, et seulement les deux. La ligne au milieu alimente l’hôpital de la vallée : ne tirez pas dessus.'), SARR('Posez les charges et éloignez-vous.')],
    steps: [
      { type: 'use', goal: 'Poser la charge sur le premier transformateur', at: { x: -15, z: -10.2 }, label: 'Poser la charge', hold: 4, done: 't1' },
      { type: 'use', goal: 'Poser la charge sur le second transformateur', at: { x: 20, z: -6.2 }, label: 'Poser la charge', hold: 4, done: 't2', spawn: [rush(1, 34, 30, 20, -8), rush(0, 30, -34, 20, -8)] },
      { type: 'reach', goal: 'S’éloigner puis rejoindre le point de repli', at: { x: -34, z: 34 }, r: 5, radio: [LENZ('Charges armées. Alarme générale : repliez-vous.')], spawn: [rush(0, -34, -10, -15, -12), rush(3, 12, 30, -20, 20)] },
    ],
    bonus: [{ id: 'fast', title: 'Moins de 6 minutes', rule: 'fast', seconds: 360 }, { id: 'alive', title: 'Ne pas mourir', rule: 'alive' }],
    ending: [LENZ('Les transformateurs sont morts. Mais le compte à rebours s’est recalé tout seul.'), LENZ('Quelqu’un qui connaît mes plans le corrige à distance. Quelqu’un de chez nous.')],
  },
  {
    id: 'battle', place: 'desert', name: 'LE COL DE FER', weather: 'poussiere', hour: 15,
    start: { x: 0, z: 36, yaw: 0 }, npcs: [],
    props: [{ kind: 'post', id: 'A', x: -14, z: 12 }, { kind: 'post', id: 'B', x: 14, z: 0 }, { kind: 'post', id: 'C', x: -12, z: -19 }, { kind: 'markers', id: 'caisses', x: 6, z: -30 }],
    initial: [u(0, -14, 10, 5), u(1, 14, -2, 5), u(3, -12, -17, 5)],
    intro: [NARR('Ocre fait passer ses renforts par le seul col praticable.'), SARR('Trois positions commandent le col. Prenez-les dans l’ordre que vous voulez, mais tenez-les.'), MBARGA('Un blindé accompagne la dernière vague. Vos grenades sont ce qu’il craint le plus.')],
    steps: [
      { type: 'take', goal: 'Prendre et tenir les trois positions', zones: [{ name: 'A', x: -14, z: 12 }, { name: 'B', x: 14, z: 0 }, { name: 'C', x: -12, z: -19 }], seconds: 12, waves: { every: 28, units: [rush(1, -20, -36, -14, 12), rush(0, 20, -36, 14, 0)] } },
      { type: 'destroy', goal: 'Détruire le blindé', target: 'armor', from: { x: 0, z: -36 }, to: { x: 0, z: 10 }, radio: [SARR('Le voilà. Restez à couvert et usez-le : balles, puis grenades.')], waves: { every: 25, units: [rush(0, 30, -30, 0, 0), rush(3, -30, -30, 0, 0)] } },
      { type: 'use', goal: 'Ouvrir les caisses du convoi', at: { x: 6, z: -28.4 }, label: 'Ouvrir la caisse', hold: 2 },
    ],
    bonus: [{ id: 'positions', title: 'Aucune position perdue', rule: 'positions' }, { id: 'alive', title: 'Ne pas mourir', rule: 'alive' }],
    ending: [MBARGA('Aucune arme là-dedans. Des bornes de cadastre, déjà numérotées.'), SARR('Ils ne préparent pas une guerre. Ils préparent le partage des terres.')],
    gift: 'uniform.field',
  },
  {
    id: 'shadows', place: 'station', name: 'LES OMBRES DE KESSAR', weather: 'couvert', hour: 23.5, stealth: true,
    start: { x: -16, z: 28, yaw: Math.PI / 2 },
    props: [{ kind: 'searchlight', id: 's1', x: -8, z: -12, r: 9, turn: .5 }, { kind: 'searchlight', id: 's2', x: 10, z: -20, r: 8, turn: -.65 }],
    npcs: [{ who: 'calder', x: 0, z: -31.5, yaw: 0 }],
    initial: [u(0, -8, -8, 6), u(0, 8, -10, 5), u(2, 16, -24, 4), u(3, -14, -24, 5), u(1, 22, 14, 6)],
    intro: [NARR('Calder, le chef des opérations d’Ocre, s’est retranché dans la salle serveur.'), SARR('De nuit, sans appui. Évitez leurs projecteurs : un seul éclat et tout le poste se réveille.'), MBARGA('Il me faut les codes. Vivant, il peut les donner.')],
    steps: [
      { type: 'reach', goal: 'Franchir le périmètre', at: { x: 0, z: -1 }, r: 3.5 },
      { type: 'reach', goal: 'Trouver le chef des opérations', at: { x: 0, z: -27 }, r: 3 },
      {
        type: 'choice', goal: 'Faire parler Calder', at: { x: 0, z: -31.5 }, label: 'Parler à Calder', title: 'Commandant Ruiz Calder',
        text: ['« Héron, c’est Aurèle Vasseur. L’administrateur de votre concession. »', '« Il paie le contrat, pas l’évacuation. Mes hommes resteront ici quand tout s’éteindra. Les codes contre leur sortie, ou livrez-moi. »'],
        options: [
          { id: 'livrer', label: 'Le livrer à la Coalition', lines: [CALDER('Très bien. Vous aurez les codes. Mes hommes, eux, paieront pour Vasseur.'), SARR('Bien reçu. Une équipe vient le chercher.')] },
          { id: 'evacuer', label: 'Le laisser évacuer ses hommes', lines: [CALDER('Les codes sont à vous. Je n’oublierai pas.'), SARR('Je porterai ce choix avec vous, Rook. Rentrez.')] },
        ],
      },
    ],
    bonus: [{ id: 'quiet', title: 'Aucune alerte avant le bâtiment central', rule: 'quiet-until', step: 1 }, { id: 'alive', title: 'Ne pas mourir', rule: 'alive' }],
    ending: [MBARGA('Les codes sont authentiques. Héron est Aurèle Vasseur.'), SARR('Et le compte à rebours vient de démarrer. Lenz, préparez-vous.')],
  },
  {
    id: 'protocol', place: 'station', name: 'PROTOCOLE SILENCE', weather: 'pluie', hour: 3,
    start: { x: 0, z: -1, yaw: 0 },
    props: [{ kind: 'terminal', id: 'cle', x: 2.2, z: -32.6 }],
    npcs: [{ who: 'lenz', x: 1, z: -31.8, yaw: Math.PI }],
    initial: [u(0, -8, -10, 6), u(3, 8, -14, 5), u(1, 0, -18, 5)],
    intro: [NARR('Le protocole est lancé. Dans quelques minutes, la vallée sera muette.'), LENZ('J’ai laissé la séquence d’arrêt inachevée, exprès. Je suis passée par la galerie technique : rejoignez-moi à la salle serveur.'), SARR('Rook, rejoignez-la et gardez-la en vie.')],
    steps: [
      { type: 'reach', goal: 'Atteindre la salle serveur', at: { x: 0, z: -27 }, r: 3, timer: 240 },
      { type: 'defend', goal: 'Protéger Lenz pendant qu’elle écrit la clé', at: { x: 0, z: -29 }, r: 9, seconds: 75, protect: 'lenz', radio: [LENZ('Je commence. Ne les laissez pas entrer.')], waves: { every: 18, units: [rush(0, -30, -30, 0, -28), rush(1, 30, -30, 0, -28), rush(0, 0, -6, 0, -28)] } },
      { type: 'use', goal: 'Arrêter le protocole', at: { x: 2.2, z: -31.2 }, label: 'Valider la clé d’arrêt', hold: 3, done: 'cle' },
    ],
    bonus: [{ id: 'alive', title: 'Sans mort', rule: 'alive' }, { id: 'fast', title: 'Moins de 5 minutes', rule: 'fast', seconds: 300 }],
    ending: [LENZ('C’est fini. Les sept points sont libres. La lumière reste.'), MBARGA('Pas encore gagné : Ocre ferme la vallée. Il faut sortir les ingénieurs.')],
    gift: 'uniform.jacket',
  },
  {
    id: 'final', place: 'desert', name: 'EXTRACTION FINALE', weather: 'poussiere', hour: 17,
    start: { x: -34, z: 34, yaw: -.75 },
    props: [{ kind: 'helipad', id: 'heliport', x: 30, z: -30 }],
    npcs: [{ who: 'ingenieur1', x: -31, z: 33, yaw: 0 }, { who: 'ingenieur2', x: -33, z: 31, yaw: 0 }],
    initial: [u(0, -10, 14, 7), u(1, 6, 2, 8), u(3, 14, -14, 6), u(2, 28, -18, 5)],
    intro: [NARR('Le protocole est arrêté, mais les derniers hommes de Vasseur bouclent la vallée.'), SARR('Les ingénieurs portent les preuves. Conduisez-les à l’héliport, à l’autre bout du plateau.'), LENZ('La tempête se lève. Nous vous suivons.')],
    steps: [
      { type: 'escort', goal: 'Escorter les ingénieurs jusqu’à l’héliport', at: { x: 30, z: -30 }, r: 6, who: ['ingenieur1', 'ingenieur2'], radio: [SARR('Approchez-vous d’eux pour les faire attendre, le temps de nettoyer le passage.')], waves: { every: 40, units: [rush(0, -34, -34, 0, 0), rush(1, 34, 34, 0, 0)] } },
      { type: 'defend', goal: 'Tenir l’héliport jusqu’à l’embarquement', at: { x: 30, z: -30 }, r: 10, seconds: 80, radio: [SARR('L’hélicoptère est à quatre-vingts secondes. Tenez.')], waves: { every: 16, units: [rush(0, 0, -36, 30, -30), rush(1, 34, 0, 30, -30), rush(3, 10, 10, 30, -30)] } },
    ],
    bonus: [{ id: 'all', title: 'Tous les ingénieurs', rule: 'escorts' }, { id: 'alive', title: 'Ne pas mourir', rule: 'alive' }],
    ending: [NARR('Les preuves quittent la vallée par radio, depuis le réseau que Vasseur voulait faire taire.'), NARR('Aurèle Vasseur est arrêté. La vallée garde sa lumière.'), SARR('Ils veulent me décorer. Qu’ils rendent plutôt leurs terres à ces gens.')],
    gift: 'arms.patch',
  },
];
export const runOf = (id: string) => RUNS.find(r => r.id === id);
