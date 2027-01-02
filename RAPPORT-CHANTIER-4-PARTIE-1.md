# VORAKEN - interfaces, première partie (chantier 4, avec des éléments des chantiers 11 et 12)

## Fait
- Menu principal : Jouer, Multijoueur, Campagne, Opérations et Entraînement en grand ; Équipement, Profil, Boutique, Paramètres et Crédits en second.
- Carte de profil avec emblème, nom, niveau, grade et barre d'expérience réelle.
- Encart « à faire » tiré des vraies données : map saisonnière ouverte, prochaine mission, XP avant le niveau suivant.
- Bouton Jouer accompagné de l'illustration de la partie choisie. Caméra du menu recadrée.
- 12 illustrations 3D rendues par le jeu (`modeart.ts`) : 6 modes, 4 opérations, campagne, entraînement. Domination montre les zones A, B, C.
- Cartes de mode : titre, description, objectif, joueurs, durée, difficulté, bouton.
- Nouveau mode Entraînement (`training.ts`) : map, nombre d'IA, difficulté, dégâts reçus. Aucun crédit, expérience, titre ni statistique.
- Disposition adaptée au paysage mobile.

## Limites
- Les soldats des illustrations et du menu sont ceux du jeu actuel : leur anatomie sera refaite au chantier 5.
- Sur un petit écran, les cartes de mode se parcourent en faisant défiler.
- Le lobby, l'équipement, la boutique, le profil, la pause, les paramètres, les scores et les résultats n'ont pas été redessinés.
- La disposition portrait n'a pas été vérifiée.

## Vérifications
- Types et compilation : OK.
- Tests : tous réussis sauf `tests5.ts`, qui échouait déjà avant. En ligne (serveur local) : `tests9.mjs` et `tests24.mjs` réussis.
- Jeu lancé sur PC et en simulation mobile 800 x 360 (rendu logiciel) : menu, modes, opérations, campagne, entraînement (dégâts nuls, statistiques inchangées), préparation d'un match, multijoueur, équipement, boutique, paramètres, pause.
- Non testé : téléphone réel et fluidité.

## Suite
Interfaces, deuxième partie : salon, équipement, profil et grades, pause, scores, victoire, défaite et résultats.
