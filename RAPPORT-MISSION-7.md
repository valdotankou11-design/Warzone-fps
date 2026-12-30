# Mission 7 et complément : rapport final

## 1. Audit initial

| Domaine | Ce qui existait | Décision |
|---|---|---|
| Menu Jouer | Modes, opérations et campagne mélangés | Trois catégories séparées |
| IA | Soldats qui avancent et tirent | Cerveau tactique et mémoire ajoutés (`brain.ts`, `tactics.ts`) |
| Récompenses | Crédits trop généreux, pas de carrière | Barème réduit, XP, niveaux, grades, titres |
| Armes | 4 armes | Les 4 conservées, 6 à trouver sur le terrain, maîtrise |
| Objets au sol | Formes simples, peu lisibles | Modèles détaillés et halos |
| Émotes | Architecture seule | Système complet |
| Maps | 4 maps, ciel et météo fixes, décors simples | Ciel, météo, matériaux, bâtiments et véhicules retravaillés |
| Campagne | Une mission jouable, 8 titres de chapitres | Bible narrative et briques réutilisables ; mission 1 enrichie |
| Vies | 999 vies affichées dans les modes de combat | Affichage supprimé |

## 2. Fonctionnalités réellement intégrées

- **Jouer** : Modes de combat, Opérations, Campagnes ; missions verrouillées dans l'ordre.
- **IA** : couverture, contournement, repli, partage d'information, adaptation au comportement du joueur ; les bots alliés se soignent.
- **Carrière** : XP, 60 niveaux, 15 grades, 32 titres à 6 paliers, titre et badge au-dessus de la tête.
- **Armes** : 6 nouvelles, ramassage, remplacement, 4 emplacements, maîtrise par arme.
- **Équipe** : triangles et pseudos, fiches compactes sur mobile, partage de trousses et de munitions.
- **Émotes** : 35, roue de 6, effets spéciaux, caméra libre, interruption au déplacement, joueur vulnérable.
- **Mondes** : 5 moments de la journée, 6 météos, cycle, pluie et neige arrêtées par les toits, sol mouillé, neige au sol, bâtiments avec intérieurs, camions, blindé, char, hélicoptère animé.
- **Mission 1** : documents, 3 renseignements, messages radio, code, météo scénarisée.

## 3. Structure des campagnes

- `campaigns.ts` : registre des campagnes et règle de déverrouillage. Ajouter une entrée suffit pour qu'elle apparaisse dans le menu.
- `story.ts` : univers, factions, personnages, chapitres, textes radio et renseignements.
- `campaign.ts` : déroulement de la mission 1. `storyui.ts`, `interact.ts`, `cinematic.ts` : briques réutilisables.
- `BIBLE-LIGNE-DE-SILENCE.md` : histoire, lieux, révélations et plan des 9 missions.

**Seule la mission 1 est jouable.** Les missions 2 à 9 sont conçues sur le papier. `campaign.ts` reste écrit pour la mission 1 : il faudra le généraliser en développant la mission 2.

## 4. Progression

**XP par partie** (rien sous 45 s ou sans aucune action) :

| Source | XP | Plafond |
|---|---|---|
| Participation | 1 par tranche de 6 s | 120 |
| Élimination | 15 | 450 |
| Assistance | 8 | 80 |
| Objectif | 40 | 240 |
| Victoire / égalité | 100 / 50 | |

**Niveaux** (XP cumulée) : 2 = 400 ; 5 = 2 612 ; 10 = 10 632 ; 20 = 50 122 ; 30 = 134 212 ; 45 = 378 972 ; 60 = 814 082.

**Grades** (niveau) : Recrue 1, Soldat 3, Soldat de première classe 5, Caporal 8, Caporal-chef 11, Sergent 14, Sergent-chef 18, Adjudant 22, Sous-lieutenant 26, Lieutenant 30, Capitaine 35, Commandant 40, Lieutenant-colonel 45, Colonel 50, Général 60.

**Titres** : 32, avec les paliers Bronze, Argent, Or, Diamant, Suprême, Transcendant. Chacun repose sur un compteur mesuré par le jeu. Équiper un titre remplace le grade et son badge.

**Boutique** : ses six paliers demandent les niveaux 1, 3, 6, 10, 15, 21 et 28.

## 5. Maîtrise des armes

- 10 niveaux, XP cumulée : 0, 150, 500, 1 200, 2 500, 4 500, 8 000, 13 000, 20 000, 29 000, 40 000.
- Gain : élimination 10, tir à la tête +5, 1 point par 25 dégâts, bonus de précision jusqu'à +20 % (à partir de 20 tirs).
- Plafond : 400 par arme et par partie. Rien sous 45 s.
- Bonus : +0,5 % de dégâts par niveau, +5 % au maximum.

## 6. Armes

| Arme | Origine | Dégâts | Délai entre tirs (s) | Chargeur / réserve | Recharge (s) | Portée (m) |
|---|---|---|---|---|---|---|
| AK-47 | Départ | 28 | 0,10 | 30 / 120 | 2,0 | 80 |
| Pistolet | Départ | 24 | 0,22 | 12 / 60 | 1,2 | 50 |
| Précision | Départ | 90 | 1,10 | 5 / 25 | 2,8 | 150 |
| Pompe | Départ | 14 × 8 | 0,85 | 6 / 30 | 2,5 | 30 |
| M4A1 | Terrain | 25 | 0,08 | 30 / 120 | 2,1 | 80 |
| MP5 | Terrain | 19 | 0,075 | 30 / 150 | 1,7 | 45 |
| SVD | Terrain | 55 | 0,40 | 10 / 30 | 3,0 | 130 |
| SPAS-12 | Terrain | 11 × 8 | 0,45 | 8 / 32 | 3,0 | 28 |
| M249 | Terrain | 24 | 0,085 | 100 / 200 | 4,5 | 90 |
| Desert Eagle | Terrain | 55 | 0,40 | 7 / 35 | 1,5 | 55 |

Tir à la tête : dégâts × 2 (M249 : × 1,75). Une arme posée réapparaît après 90 s ; une arme abandonnée disparaît après 90 s.

## 7. Émotes

35 émotes, roue de 6 emplacements. Niveau requis :

- **1 à 5** : Salut réglementaire et Salut amical (1) ; Bien reçu, Du fond du cœur (2) ; Poings levés, Mort de rire (3) ; Sur moi, Platines de campagne (4) ; Genou à terre, Pause café (5).
- **6 à 15** : Poings de feu (6) ; Amène-toi, Mauvais temps personnel (7) ; Solo endiablé (8) ; Désespoir, Automate (9) ; Plaques des frères d'armes (10, et 3 trousses données et utilisées) ; Le champion (11) ; Pas de la sentinelle (12) ; Pluie de billets (13) ; Batterie de fortune (14) ; Gros bras (15).
- **16 à 45** : Ailes de lumière (16) ; Petite sieste (17) ; Saut du vainqueur (18) ; Porte-étendard (19) ; Méditation en apesanteur (20) ; Toupie de caserne (22) ; Onde de choc (24) ; Briefing holographique (26) ; Feu d'artifice (28) ; Maître de l'orage (30) ; Dernier éclat (35) ; Envol du phénix (40) ; Le sacre (45).

## 8. Équilibrage des récompenses

**Crédits par partie** (mêmes conditions que l'XP) :

| Source | Crédits | Plafond |
|---|---|---|
| Participation | 1 par tranche de 20 s | 25 |
| Élimination | 2 | 50 |
| Assistance | 1 | 12 |
| Objectif | 8 | 40 |
| Victoire / égalité | 30 / 12 | |

- Niveau gagné : 40 crédits ; montée en grade : 150 de plus.
- Une partie ne paie qu'une fois ; un abandon ne rapporte rien.
- Opération rejouée : 25 % des points.
- Aucun achat ne donne d'avantage en ligne.

## 9. Tests

| Vérification | Résultat |
|---|---|
| Types (`tsc --strict`) et `vite build` | Réussis (un avertissement sur la taille du fichier) |
| `tests.ts`, `tests8.ts`, `tests10.ts` à `tests18.ts` | Réussis |
| `tests9.mjs` (serveur réel, plusieurs clients) | Réussi |
| `tests5.ts` | Échoue (« 0 !== 1 »), échec antérieur à cette étape |
| Navigateur, format PC et mobile (856 × 395) | Météos, décors, véhicules, halos, menu : aucune erreur |
| Mission 1 (PC) | Document, code, renseignement, clavier, infiltration : validés. La fin n'a pas été rejouée à cette étape |
| Appels de dessin sur mobile simulé | 81 à 206, 48 000 à 69 000 triangles |
| Bots : déplacement sur les 4 maps | 57 à 103 m, aucune erreur |
| Bots : combat avant / après les décors | Pas de régression visible ; résultats très variables dans les deux versions |

## 10. Problèmes non résolus et limites

- Missions 2 à 9 non développées.
- Rien n'a été essayé sur un vrai téléphone Android : la fluidité n'est pas mesurée.
- En ligne : toujours plein jour, pas d'armes de terrain, de maîtrise ni d'objets au sol ; le niveau et le grade sont déclarés par le client.
- Sauvegardes sur l'appareil uniquement.
- Pas de réanimation d'un coéquipier.
- La caméra libre pendant une émote permet de regarder derrière un mur.
- Les bots peuvent parfois rester plusieurs minutes sans s'affronter (déjà le cas avant).
- Les pseudos des joueurs distants en ligne n'ont pas été vérifiés visuellement.
- `tests5.ts` reste à corriger.

## 11. Fichiers de cette étape (9, 10 et 12)

**Nouveaux** : `atmosphere.ts`, `weather.ts`, `surface.ts`, `details.ts`, `loot.ts`, `storyui.ts`, `tests18.ts`, `BIBLE-LIGNE-DE-SILENCE.md`, `RAPPORT-MISSION-7.md`.

**Modifiés** : `audio.ts`, `brain.ts`, `campaign.css`, `campaign.ts`, `compound.ts`, `enemy.ts`, `main.ts`, `maps.ts`, `medkits.ts`, `pickups.ts`, `props.ts`, `settings.ts`, `shell.ts`, `stage.ts`, `story.ts`, `terrain.ts`, `vehicles.ts`, `world.ts`.

Les fichiers des étapes précédentes ont été livrés dans les zips correspondants. Le serveur (`server.ts`) n'a pas changé à cette étape.

## 12 et 13. Captures et vidéos

Elles viennent du jeu en fonctionnement. Les vidéos sont enregistrées image par image avec un rendu logiciel : elles sont muettes et ne montrent pas la fluidité réelle. Pour la vidéo de combat, les émotes sont débloquées artificiellement et le joueur est invulnérable ; dans les plans de décor, les ennemis sont retirés.
