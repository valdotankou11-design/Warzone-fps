# VORAKEN — rapport des chantiers 16 à 19 (1er janvier 2027)

Essais faits dans le jeu réel avec un navigateur automatisé (rendu logiciel). Aucun essai sur un vrai téléphone.

## 16. Année automatique sur la map du Nouvel An
- `event.ts` est la seule source : fuseau `Africa/Douala`, couleurs, décorations, effets. Solo : horloge de l'appareil. En ligne : horloge du serveur.
- Quatre chiffres indépendants (`yearsign.ts`, `yearplan.ts`). Seuls les chiffres qui changent se transforment ; la map n'est pas rechargée.
- Vérifié en jeu, horloge simulée à 23 h 59 le 31/12/2027 : 2027 devient 2028, annonce et feux d'artifice, aucune erreur.
- La map du Nouvel An reste hors ligne uniquement.

## 17. Propulsion des bottes
- Réserve 100, 24 par impulsion, 4 impulsions par vol, 0,32 s entre deux, 11 m maximum, recharge au sol.
- Serveur arbitre (`thrustwatch.ts`) : hauteur, cadence et réserve vérifiées.
- Les bots n'utilisent pas la propulsion.

| Essai demandé | Résultat en jeu |
|---|---|
| 1 verticale | 1,9 m, sur place |
| 2 avant / 3 diagonale / 4 latérale | 7,4 à 7,9 m |
| 5 deuxième impulsion | 3,2 m |
| 6 quatre impulsions | 6,3 m de haut, 33,7 m |
| 7 épuisement (6 appuis) | 4 acceptées |
| 8 chute du toit | atterrit au sol |
| 9 sol plat | atterrit |
| 10 pente | non applicable : les collisions du jeu n'ont aucune pente |
| 11 toit | posé à 3,3 m |
| 12 mur | arrêté, pas de traversée |
| 13 tir après atterrissage | possible 0,1 s après |
| 14 armes en vol | tir, rechargement, visée, changement d'arme |
| 15 synchronisation | serveur réel, plusieurs clients (`tests24.mjs`) |
| 16 tactile (écran simulé) | propulsion avec joystick, 4 impulsions |
| 17 clavier et souris | oui |
| Plafond bas, bord de map, compte à rebours | bloqué, retenu, aucune impulsion |

Non essayé en jeu : propulsion pendant la mort, passage très étroit.

## 18. Marquage libre sur la carte
Toucher ou cliquer, confirmer ou annuler, déplacer, supprimer, cinq catégories, zoom, glissement, recentrage, repère 3D avec distance, point sur la mini-carte. Partage d'équipe en ligne seulement.
- Écart entre le point visé et le repère : 0 à 0,04 m, y compris après zoom et déplacement (PC et tactile simulé).
- Partage : reçu par l'équipier, invisible pour l'adversaire (serveur réel). Le panneau de partage n'a pas été filmé entre deux joueurs.

## Corrigé pendant la vérification
- Les chiffres de l'année se chevauchaient : écartement et éclat revus.
- En troisième personne, les bottes sortaient de l'écran en vol : la caméra recule.
- Sur mobile, la jauge recouvrait les munitions : remontée.

## Tests automatiques
Compilation et build : réussis. Tests : tous réussis sauf `tests5.ts`, qui échouait déjà avant ces chantiers. Serveur : `tests9.mjs` (14 contrôles) et `tests24.mjs` (13 contrôles) réussis.

## Limites
- Pas de vidéo de la propulsion vue par un second joueur : deux jeux en rendu logiciel sont trop lents. Une image et les contrôles serveur la remplacent.
- Performances non mesurées sur Android réel.
- Les chantiers 1 à 15 (dont le nom VORAKEN dans le jeu) restent à faire.
