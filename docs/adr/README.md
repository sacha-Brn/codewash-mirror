# Registres de décisions d'architecture

Ce dossier regroupe les décisions qui définissent l'architecture de Level Up
RPG. Chaque décision est décrite dans un fichier numéroté qui présente son
contexte, la décision prise, les solutions envisagées et ses conséquences.

Les premières ADR décrivent l'architecture actuellement présente dans le dépôt.
Les discussions d'origine n'étant pas disponibles, les justifications exposent
les contraintes auxquelles répond l'implémentation, sans prétendre restituer
ces échanges.

## Décisions

- [ADR 0001 : Partager une application React entre le navigateur et Electron](0001-application-web-et-electron.md)
- [ADR 0002 : Démarrage rapide, écran de chargement et formats des assets](0002-performance-demarrage-et-formats.md)
- [ADR 0003 : Traduction par fichiers de langue découverts automatiquement](0003-traduction.md)
- [ADR 0004 : Vitest et tests de caractérisation avant tout changement](0004-vitest-et-tests-de-caracterisation.md)
- [ADR 0005 : Formatage progressif (« cliquet ») avec Prettier](0005-cliquet-prettier.md)
- [ADR 0006 : Un seul module pour lire les sauvegardes](0006-module-storage.md)
- [ADR 0007 : Rapport de bug envoyé à un serveur, avec repli fichier et e-mail](0007-rapport-de-bug.md)
- [ADR 0008 : Quiz (Trivia) comme mini-jeu autonome, en trois couches](0008-trivia-jeu-autonome.md)

Lorsqu'une décision évolue, ajouter une nouvelle ADR décrivant la solution de
remplacement et indiquer que la décision précédente est obsolète. Ne pas
réécrire les décisions historiques.
