# VORAKEN - identité, introduction, chargement, renommage (chantiers 1, 2, 3 et 13)

## Fait
- Palette appliquée à toutes les feuilles de style (graphite, anthracite, vert militaire, olive, acier, ivoire, ambre, rouge d'alerte). Violet retiré. Le bleu d'équipe reste pour lire les camps.
- `theme.css` : couleurs et polices centralisées, boutons principaux et sélections en ambre, police technique pour les chiffres, fondus entre les écrans (désactivés si l'appareil demande moins d'animations).
- Logo `V [mascotte] RAKEN` (`logo.ts`, dossier `brand/`) : complet, sombre, monochrome, compact, symbole seul, symbole monochrome.
- Icône d'application, favicon et manifeste (`public/`).
- Introduction : nouveau décor militaire (`backdrop.ts`), la mascotte pose les lettres de VORAKEN puis prend la place du O. Touchez pour passer : conservé.
- Chargement : illustration tirée de la vraie map, nom, mode, objectif, conseil, barre qui avance seulement quand une étape réelle est terminée (3 étapes).
- Renommage : titre, menu, introduction, chargement, crédits, monnaie, métadonnées.

## Écarts avec le cahier des charges
- L'animation garde l'ordre de l'ancienne (les lettres d'abord, la mascotte au O à la fin), alors que le brief demandait la mascotte au O en premier.
- Le son est la musique d'introduction déjà présente ; aucun nouveau son n'a été composé.
- Système graphique incomplet : pas encore d'emblèmes, de motifs secondaires ni de marqueurs tactiques dédiés.
- Les interfaces ont la nouvelle palette mais ne sont pas redessinées (chantier 4).

## Non modifié volontairement
Identifiants internes (`eclipse-stats`, `wz-pseudo`, nom du paquet) : les changer ferait perdre les sauvegardes. Les anciens rapports gardent l'ancien nom.

## Vérifications
- Types et compilation : OK.
- Tests : tous réussis sauf `tests5.ts`, qui échouait déjà avant ces travaux.
- En ligne (serveur local) : `tests9.mjs` et `tests24.mjs` réussis.
- Jeu lancé sur PC et en simulation mobile 800 x 360 (rendu logiciel) : introduction, menu, chargement, HUD ; pages du menu sur PC.
- Non testé : téléphone réel, installation sur l'écran d'accueil Android, fluidité.

## Prochain lot
Interfaces (chantiers 4, 11, 12) : menu principal, sélection des modes avec illustrations, salon, équipement, profil, résultats, pause.
