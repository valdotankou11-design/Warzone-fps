// Titres d'exploits : chaque condition repose sur un compteur que le jeu mesure réellement.
export type Stat = 'kills' | 'headshots' | 'sniperHead' | 'ak' | 'pistol' | 'sniper' | 'pump' | 'grenade' | 'multiGrenade' | 'close' | 'long' | 'commanders'
  | 'streaks' | 'bestStreak' | 'lowHp' | 'revenge' | 'assists' | 'matches' | 'wins' | 'flawless' | 'comeback' | 'captures' | 'waves' | 'survivalWins' | 'operations' | 'campaign' | 'objectives' | 'secondaries' | 'ghost' | 'medGiven' | 'ammoGiven' | 'rescues' | 'protects' | 'covers';
export type Title = { id: string; name: string; family: string; motto: string; story: string; how: string; stat: Stat; tiers: number[]; secret?: boolean };
export const TIERS = [
  { name: 'Bronze', color: '#c78a4b' }, { name: 'Argent', color: '#cfd6dc' }, { name: 'Or', color: '#f0c93f' },
  { name: 'Diamant', color: '#7fe3f5' }, { name: 'Suprême', color: '#ff6b8a' }, { name: 'Transcendant', color: '#c79bff' },
];
const t = (id: string, name: string, family: string, stat: Stat, tiers: number[], how: string, motto: string, story: string, secret = false): Title => ({ id, name, family, stat, tiers, how, motto, story, secret });

export const TITLES: Title[] = [
  t('marksman', 'ŒIL DE FAUCON', 'Précision', 'headshots', [25, 120, 350, 900, 2000, 4500], 'Éliminations à la tête', 'Une balle suffit.', 'Surnom donné aux éclaireurs qui ne gâchent rien.'),
  t('sniper', 'TIREUR D’ÉLITE', 'Tireur d’élite', 'sniperHead', [10, 50, 150, 400, 900, 2000], 'Tirs à la tête au fusil de précision', 'La distance ne protège personne.', 'Héritage des guetteurs des crêtes de Kessar.'),
  t('patient', 'LONGUE VUE', 'Tireur d’élite', 'long', [15, 75, 220, 600, 1400, 3000], 'Éliminations à plus de 30 m', 'Vu de loin, réglé de loin.', 'Attendre est aussi un combat.'),
  t('assault', 'FER DE LANCE', 'Armes', 'ak', [100, 500, 1200, 2800, 5500, 10000], 'Éliminations à l’AK-47', 'Le premier à entrer.', 'La section d’assaut donne ce nom à sa pointe.'),
  t('sidearm', 'DERNIER RECOURS', 'Armes', 'pistol', [25, 120, 350, 900, 2000, 4000], 'Éliminations au pistolet', 'Jamais désarmé.', 'Quand le chargeur principal est vide, il reste lui.'),
  t('boom', 'ARTIFICIER', 'Grenades', 'grenade', [10, 50, 150, 350, 800, 1600], 'Éliminations à la grenade', 'Sortez de là.', 'Les démineurs de Vigie savent aussi poser.'),
  t('cluster', 'COUP DOUBLE', 'Grenades', 'multiGrenade', [1, 5, 15, 40, 100, 200], 'Grenades ayant éliminé au moins deux adversaires', 'Un lancer, deux silences.', 'Une affaire de rebond et de sang-froid.'),
  t('breacher', 'BRÈCHE', 'Combat rapproché', 'close', [30, 150, 450, 1100, 2400, 5000], 'Éliminations à moins de 6 m', 'Porte, angle, fin.', 'Nom des premiers hommes dans la pièce.'),
  t('pumpman', 'TONNERRE', 'Combat rapproché', 'pump', [25, 120, 350, 900, 2000, 4000], 'Éliminations au fusil à pompe', 'On l’entend une fois.', 'Le couloir lui appartient.'),
  t('hunter', 'CHASSEUR DE CHEFS', 'Stratégie', 'commanders', [3, 12, 30, 75, 160, 350], 'Commandants neutralisés', 'Sans tête, plus de corps.', 'Ocre met des primes sur ceux qui portent ce nom.'),
  t('streak', 'INARRÊTABLE', 'Performances', 'streaks', [3, 15, 45, 120, 300, 700], 'Séries de 5 éliminations sans mourir', 'Encore.', 'Le rythme ne retombe pas.'),
  t('legend', 'TEMPÊTE', 'Performances', 'bestStreak', [8, 12, 18, 25, 35, 50], 'Meilleure série sans mourir', 'Rien ne l’arrête, sinon elle.', 'Une seule partie suffit pour y entrer.'),
  t('survivor', 'SURVIVANT', 'Survie', 'lowHp', [5, 25, 70, 180, 400, 900], 'Éliminations avec moins de 25 PV', 'Pas encore.', 'Donné à ceux que l’infirmerie ne reconnaît plus.'),
  t('untouched', 'INTOUCHABLE', 'Survie', 'flawless', [1, 8, 25, 60, 130, 300], 'Victoires sans mourir avec au moins 5 éliminations', 'Pas une égratignure.', 'Rare, même chez les vétérans.'),
  t('wall', 'DERNIER REMPART', 'Défense', 'waves', [10, 50, 150, 350, 750, 1500], 'Vagues repoussées en survie', 'Ils ne passeront pas.', 'La nuit du col de Fer a fait ce nom.'),
  t('keeper', 'GARDIEN', 'Défense', 'survivalWins', [1, 5, 15, 35, 75, 150], 'Parties de survie entièrement tenues', 'La position est à nous.', 'Le poste tient tant qu’il est là.'),
  t('conqueror', 'CONQUÉRANT', 'Conquête', 'captures', [5, 30, 90, 220, 500, 1000], 'Captures et objectifs de terrain', 'Planter le drapeau, puis le garder.', 'Les cartes d’état-major se colorent derrière lui.'),
  t('tactician', 'TACTICIEN', 'Objectifs', 'objectives', [10, 60, 180, 450, 1000, 2200], 'Objectifs accomplis', 'La mission d’abord.', 'Il lit le terrain avant de tirer.'),
  t('extra', 'PERFECTIONNISTE', 'Objectifs', 'secondaries', [5, 25, 60, 140, 300, 600], 'Objectifs secondaires réussis', 'Rien ne reste derrière.', 'Même ce qu’on ne lui demandait pas.'),
  t('operator', 'OPÉRATEUR', 'Opérations', 'operations', [1, 8, 25, 60, 130, 300], 'Opérations réussies', 'Entrer, faire, sortir.', 'Le quotidien de la section Vigie.'),
  t('silence', 'LIGNE DE SILENCE', 'Campagnes', 'campaign', [1, 3, 5, 9, 18, 36], 'Missions de campagne réussies', 'J’y étais.', 'Ceux de Kessar.'),
  t('partner', 'FRÈRE D’ARMES', 'Coopération', 'assists', [10, 60, 180, 450, 1000, 2200], 'Assistances', 'Je l’ai affaibli, tu l’as fini.', 'On ne gagne pas seul.'),
  t('hand', 'MAIN SECOURABLE', 'Médical', 'medGiven', [3, 15, 40, 100, 220, 450], 'Trousses données puis réellement utilisées par un coéquipier', 'Tiens, prends.', 'Dans la section, on compte ce qu’on a passé aux autres.'),
  t('guardian', 'ANGE GARDIEN', 'Sauvetage', 'rescues', [1, 5, 15, 35, 80, 160], 'Coéquipiers en danger soignés grâce à votre trousse', 'Celui qui ne laisse jamais un frère tomber seul.', 'Les blessés de la brèche de Vigie se souviennent d’un visage.'),
  t('supply', 'SOUTIEN DE FER', 'Soutien', 'ammoGiven', [3, 15, 40, 100, 220, 450], 'Dons de munitions à un coéquipier à court', 'Chargeur plein, tête haute.', 'Celui qui porte toujours un peu plus que sa part.'),
  t('shield', 'BOUCLIER DE L’ESCOUADE', 'Défense', 'protects', [5, 25, 75, 180, 400, 800], 'Adversaires abattus alors qu’ils tiraient sur un coéquipier', 'Pas lui.', 'La ligne tient parce que quelqu’un regarde les autres.'),
  t('sentinel', 'SENTINELLE', 'Sauvetage', 'covers', [1, 5, 15, 40, 90, 200], 'Coéquipiers protégés pendant qu’ils se soignaient', 'Soigne-toi, je regarde.', 'La règle la plus ancienne des binômes.'),
  t('veteran', 'VÉTÉRAN', 'Performances', 'matches', [10, 50, 150, 400, 900, 2000], 'Parties terminées avec participation', 'Toujours au rendez-vous.', 'Le temps finit par parler.'),
  t('victor', 'CONQUÉRANT DES LIGNES', 'Performances', 'wins', [5, 30, 90, 220, 500, 1100], 'Victoires', 'Revenir vainqueur.', 'Les comptes sont faits.'),
  t('avenger', 'REPRÉSAILLES', 'Secret', 'revenge', [5], 'Éliminer cinq fois l’adversaire qui vient de vous abattre', 'Je n’oublie pas.', 'Certaines dettes se paient vite.', true),
  t('phoenix', 'PHÉNIX', 'Secret', 'comeback', [1], 'Gagner après être mort au moins quatre fois', 'Jamais fini.', 'La victoire n’a pas toujours commencé bien.', true),
  t('ghostwin', 'FANTÔME', 'Secret', 'ghost', [1], 'Réussir une mission de campagne sans mourir et avec le courant coupé', 'Personne ne m’a vu.', 'Mbarga n’a rien entendu à la radio.', true),
];
export const tierOf = (title: Title, value: number) => title.tiers.filter(v => value >= v).length; // 0 = verrouillé
