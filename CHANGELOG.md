# Changelog

Toutes les évolutions notables du jeu. Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/).
Les identifiants `DEBT-xx` renvoient au [registre de dette](docs/DEBT.md).

## [Non publié] : nettoyage Code Wash (novembre 2026)

### Ajouté

- **Traduction** : bouton de langue dans le menu principal, interface complète en anglais et en
  français ; ajouter une langue = ajouter un fichier JSON (DEBT-25, `docs/HOW_TO_ADD_A_LANGUAGE.md`).
- **Écran de chargement avec pourcentage**, affiché avant même le chargement du code (DEBT-27).
- **Signalement de bug** : formulaire complet (description, étapes, e-mail, captures d'écran, fichiers
  de jeu, journaux d'erreurs), contact configurable sans recompiler, serveur de réception
  (`npm run bug-report-server`) (DEBT-22, `docs/BUG_REPORTING.md`).
- **Quiz (Trivia)** : mini-jeu de culture générale (Open Trivia DB), autonome, sans effet sur les
  niveaux ni les succès (`docs/TRIVIA.md`).
- Tests : de 0 à 389 tests, couverture de 0 % à 63 % des lignes ; tests de caractérisation avant chaque
  correction.
- CI : lint, format, tests avec seuils de couverture, rapport de couverture sur les PR, audit des
  dépendances livrées, analyse CodeQL (DEBT-15).
- Outil de mesure du démarrage et de la fluidité : `npm run perf:measure`.
- Documentation : README, registre de dette, ADR 0001 à 0008, architecture, runbook, guides des
  fonctionnalités.

### Corrigé

- Une sauvegarde illisible n'est plus écrasée sans copie de secours (DEBT-01).
- Plus d'écran blanc si les noms ou le statut parent des profils sont corrompus (DEBT-02).
- Plus d'erreurs ignorées à chaque premier lancement (DEBT-03).
- Le thème Spy affiche enfin son propre fond d'écran (DEBT-08).
- Les sons d'interface, de monstres et du jeu Memory jouent : ils étaient dans des dossiers doublés
  (DEBT-11).
- Démarrage : 243 → 56 Mo d'assets (musique WAV → MP3, GIF → WebP sans perte), fenêtre Electron sans
  écran blanc, police livrée avec le jeu (fonctionne hors ligne) (DEBT-27).
- Menu au repos : 35 % de calcul de styles en moins (animations du tiroir fermé en pause) (DEBT-27).
- Titre de la fenêtre : « Level Up RPG » au lieu de « eliott-rpg-game ».

### Modifié

- Les textes affichés ne sont plus dans les constantes : les fichiers de langue en sont la seule source.
- 19 fichiers d'origine formatés avec Prettier en les modifiant (cliquet DEBT-10 : 29 → 10).

### Connu, non corrigé

Voir le [registre de dette](docs/DEBT.md) : notamment `App.jsx` monolithique (DEBT-13), `SkillCard`
de complexité 107 (DEBT-31), auras coûteuses (DEBT-33), refus du micro compté comme une erreur
(DEBT-34).

## [0.0.0] : projet reçu (commit `afd0585`)

Jeu « vibe-codé » livré sans tests, sans CI et sans documentation. Mesures de départ : section 2.1 du
registre de dette.
