// Univers et campagne « Ligne de silence » : données pures (aucune dépendance au moteur).
export const UNIVERSE = 'Vallée de Kessar. La Coalition de Maravel protège une région dont le réseau électrique et les communications passent par un seul relais : la station Kessar. Le Consortium Ocre, une société militaire privée, vient de s’en emparer.';
export const FACTIONS = [
  { name: 'Coalition de Maravel', role: 'Votre camp. Elle défend les villages de la vallée et veut reprendre le relais sans détruire le réseau.' },
  { name: 'Consortium Ocre', role: 'Force privée qui loue la station au plus offrant. Son protocole « Silence » doit plonger la vallée dans le noir et couper toute communication.' },
];
export const CHARACTERS = {
  rook: { name: 'Vous (indicatif Rook)', role: 'Éclaireur de la section Vigie, envoyé seul devant.' },
  sarr: { name: 'Commandant Nadia Sarr', role: 'Dirige la section Vigie depuis la base avancée.' },
  lenz: { name: 'Ingénieure Mara Lenz', role: 'A conçu les systèmes de la station avant sa prise par Ocre.' },
  mbarga: { name: 'Lieutenant Idris Mbarga', role: 'Renseignement et transmissions.' },
};
export type Chapter = { id: string; kind: string; title: string; context: string; briefing: string; goals: string[]; bonus: string[]; cast: string[]; place: string; events: string; success: string; reward: string; playable?: boolean };
const chapter = (id: string, kind: string, title: string, context: string, briefing: string, goals: string[], bonus: string[], cast: string[], place: string, events: string, success: string, reward: string): Chapter => ({ id, kind, title, context, briefing, goals, bonus, cast, place, events, success, reward });
export const CHAPTERS: Chapter[] = [
  { ...chapter('silent-entry', 'Introduction et infiltration', 'OPÉRATION SILENT ENTRY', 'Ocre tient la station Kessar. Le protocole « Silence » se déclenche dans 48 heures.',
    'Entrez dans la station, récupérez les plans de déploiement et ressortez.', ['Parler à l’ingénieure Lenz', 'Trouver le plan d’accès', 'Ouvrir la porte sécurisée', 'Récupérer les données', 'Rejoindre l’extraction'],
    ['Couper le groupe électrogène', 'Neutraliser l’officier', 'Ne pas mourir'], ['Sarr', 'Lenz', 'Mbarga'], 'Station Kessar et base avancée', 'Renforts pendant le transfert, hélicoptère à l’extraction.', 'Revenir avec les données.', '600 crédits et une cagoule'), playable: true },
  { ...chapter('recon', 'Reconnaissance', 'YEUX SUR LA CRÊTE', 'Les données désignent trois postes d’écoute dans les hauteurs.', 'Observez sans être repéré et marquez les antennes.', ['Marquer les trois antennes', 'Redescendre au point de départ'], ['Aucune alerte', 'Ne pas mourir'], ['Mbarga'], 'Crêtes au nord de la vallée', 'Patrouille mobile.', 'Trois antennes marquées.', 'Crédits'), playable: true },
  { ...chapter('intel', 'Récupération d’informations', 'LE CARNET GRIS', 'Un comptable d’Ocre consigne les paiements du protocole.', 'Saisissez son registre au dépôt ferroviaire.', ['Atteindre le bureau', 'Saisir le registre', 'Sortir avant l’incendie'], ['Épargner les civils', 'Ne pas mourir'], ['Sarr'], 'Zone industrielle', 'Incendie des archives.', 'Registre rapporté.', 'Crédits'), playable: true },
  { ...chapter('rescue', 'Sauvetage', 'LA MAIN TENDUE', 'Mbarga est capturé pendant une écoute.', 'Retrouvez-le avant son transfert.', ['Libérer Mbarga', 'Escorter Mbarga'], ['Sans mort', 'Moins de 5 minutes'], ['Mbarga', 'Lenz'], 'Village de Tarn', 'Convoi de transfert.', 'Mbarga vivant à l’extraction.', 'Crédits'), playable: true },
  { ...chapter('sabotage', 'Sabotage', 'COURANT COUPÉ', 'Le protocole dépend de deux transformateurs.', 'Posez les charges sans toucher au réseau civil.', ['Saboter deux transformateurs', 'Rejoindre le point de repli'], ['Moins de 6 minutes', 'Ne pas mourir'], ['Lenz'], 'Sous-station de l’Oued', 'Alarme générale.', 'Transformateurs hors service.', 'Crédits'), playable: true },
  { ...chapter('battle', 'Grande bataille', 'LE COL DE FER', 'Ocre envoie ses renforts par le seul col praticable.', 'Tenez le col avec la section.', ['Tenir trois positions', 'Détruire le blindé', 'Ouvrir les caisses'], ['Aucune position perdue', 'Ne pas mourir'], ['Sarr'], 'Col de Fer', 'Blindés et vagues successives.', 'Col tenu.', 'Crédits et tenue de terrain'), playable: true },
  { ...chapter('shadows', 'Infiltration et confrontation', 'LES OMBRES DE KESSAR', 'Le chef des opérations d’Ocre s’est retranché près de la station.', 'Entrez de nuit, identifiez-le et forcez-le à parler.', ['Franchir le périmètre', 'Trouver le chef des opérations', 'Le faire parler'], ['Aucune alerte avant le bâtiment central', 'Ne pas mourir'], ['Sarr', 'Mbarga'], 'Abords de la station Kessar', 'Ronde renforcée, coupure des projecteurs.', 'Obtenir les codes du protocole.', 'Crédits'), playable: true },
  { ...chapter('protocol', 'Mission décisive', 'PROTOCOLE SILENCE', 'Le compte à rebours est lancé depuis la station.', 'Reprenez la salle serveur et arrêtez le protocole.', ['Atteindre la salle serveur', 'Protéger Lenz', 'Arrêter le protocole'], ['Sans mort', 'Moins de 5 minutes'], ['Sarr', 'Lenz', 'Mbarga'], 'Station Kessar', 'Compte à rebours, renforts.', 'Protocole annulé.', 'Crédits et veste de section'), playable: true },
  { ...chapter('final', 'Conclusion', 'EXTRACTION FINALE', 'Le protocole est arrêté, mais Ocre boucle la vallée.', 'Escortez les ingénieurs jusqu’à l’héliport et tenez-le.', ['Escorter les ingénieurs', 'Tenir l’héliport'], ['Tous les ingénieurs', 'Ne pas mourir'], ['Sarr', 'Lenz', 'Mbarga'], 'Plateau de Tarn', 'Tempête de sable, dernier assaut.', 'Évacuation complète.', 'Crédits et écusson d’unité'), playable: true },
];
export type Line = { who: string; text: string };
export const INTRO: Line[] = [
  { who: 'Narration', text: 'Vallée de Kessar. Quarante mille personnes, et un seul relais pour leur lumière et leurs appels.' },
  { who: 'Narration', text: 'Il y a trois jours, le Consortium Ocre a pris la station. Ses camions n’en sont pas repartis.' },
  { who: 'Narration', text: 'Dans quarante-huit heures, le protocole « Silence » coupera tout. Personne ne pourra appeler à l’aide.' },
  { who: 'Narration', text: 'La section Vigie n’a droit qu’à un essai. Elle vous envoie, vous.' },
];
export const BRIEFING: Line[] = [
  { who: 'Commandant Sarr', text: 'Rook, écoutez-moi bien. Nous ne reprenons pas la station aujourd’hui. Nous allons chercher leurs plans.' },
  { who: 'Lieutenant Mbarga', text: 'Sans ces plans, impossible de savoir où ils ont placé les coupures. La salle serveur est au nord, derrière le mur.' },
  { who: 'Commandant Sarr', text: 'L’ingénieure Lenz connaît les lieux. Parlez-lui avant de sortir.' },
];
export const TALK: Line[] = [
  { who: 'Ingénieure Lenz', text: 'C’est moi qui ai posé cette porte. Sans le code, elle ne cédera pas.' },
  { who: 'Ingénieure Lenz', text: 'Ils changent le code chaque matin et l’officier de garde le note. Sa fiche doit être au poste de garde, à l’est.' },
  { who: 'Ingénieure Lenz', text: 'Un dernier point : le groupe électrogène, à l’ouest. Coupez-le et leurs renforts mettront bien plus longtemps à vous trouver.' },
];
// liaison radio pendant la mission 1
export const RADIO: Record<'sortie' | 'code' | 'door' | 'power' | 'transfer' | 'halfway' | 'extract' | 'intel', Line[]> = {
  sortie: [{ who: 'Commandant Sarr', text: 'Vigie à Rook. Deux hommes sur votre chemin. Évitez-les ou faites vite.' }],
  code: [{ who: 'Lieutenant Mbarga', text: 'Code noté. Le portail est au nord, le clavier à droite des battants.' }],
  door: [{ who: 'Commandant Sarr', text: 'Portail ouvert. L’orage arrive, profitez-en : ils vous verront moins bien.' }, { who: 'Ingénieure Lenz', text: 'La salle serveur est au fond, au nord. Ne tirez pas dans les baies.' }],
  power: [{ who: 'Ingénieure Lenz', text: 'Le groupe est coupé. Leur système d’alerte tourne sur batteries, les renforts seront lents.' }],
  transfer: [{ who: 'Lieutenant Mbarga', text: 'Transfert en cours. Restez près du terminal, ils ont détecté l’accès.' }],
  halfway: [{ who: 'Commandant Sarr', text: 'Moitié faite. L’hélicoptère vient de décoller. Tenez bon.' }],
  extract: [{ who: 'Lieutenant Mbarga', text: 'Tout est là. Héliport à l’est de l’enceinte, on vous y attend.' }],
  intel: [{ who: 'Lieutenant Mbarga', text: 'Trois documents au dossier. Rook, leur client n’est pas celui qu’on croyait.' }],
};
// documents facultatifs à examiner dans la station
export const INTEL = [
  { id: 'contrat', x: 17.9, z: 17.3, header: 'CONSORTIUM OCRE · CONTRATS', title: 'Bon de commande 114',
    paragraphs: ['Prestation : interruption totale du réseau de la vallée de Kessar, durée minimale soixante-douze heures.', 'Règlement en trois versements. Le donneur d’ordre est désigné par le seul mot « Héron ».'] },
  { id: 'ronde', x: -10, z: -8.2, header: 'SECTION DE GARDE · MAIN COURANTE', title: 'Registre des rondes',
    paragraphs: ['Les relais des villages de Tarn et de l’Oued ont été visités de nuit par une équipe sans insigne.', 'Consigne du chef des opérations : aucune question sur les caisses livrées au Col de Fer.'] },
  { id: 'lenz', x: -3.6, z: -33.6, header: 'STATION KESSAR · MAINTENANCE', title: 'Note de l’ingénieure Lenz',
    paragraphs: ['Le réseau ne peut pas être coupé d’un seul endroit : il faut sept points, synchronisés depuis cette salle.', 'J’ai refusé d’écrire la séquence. S’ils y arrivent sans moi, c’est que quelqu’un d’autre connaît mes plans.'] },
];
export const ENDING: Line[] = [
  { who: 'Lieutenant Mbarga', text: 'Données reçues. Rook, ce ne sont pas deux coupures qu’ils préparent. Il y en a sept.' },
  { who: 'Commandant Sarr', text: 'Alors nous avons sept raisons de revenir. Rentrez à la maison.' },
];
