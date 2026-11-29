# ADR 0008 : Quiz (Trivia) comme mini-jeu autonome, en trois couches

- **Statut :** Acceptée
- **Date :** 2026-11-28 (rédigée le 2026-11-29)
- **Guide :** [`docs/TRIVIA.md`](../TRIVIA.md)

## Contexte

La mission *New game* demande un jeu de culture générale basé sur Open Trivia DB, cohérent avec
l'interface existante, et précise que le reste du jeu (succès, niveaux) doit continuer de
fonctionner **sans** relier ce nouveau jeu à ces systèmes.

## Décision

- **Trois couches** : client API (`src/trivia/triviaApi.js`), règles du jeu en **reducer pur**
  (`src/trivia/triviaGame.js`, sans React ni réseau), composant (`TriviaGame.jsx`) qui reçoit ses
  services par une prop.
- **Hors du carrousel des compétences** : ouvert par un bouton dédié (cerveau violet), dans une
  fenêtre au style des autres (pierre, police VT323, sons du jeu).
- Texte demandé à l'API en `encode=url3986` (plus sûr que les entités HTML) ; limite d'une requête
  toutes les 5 s gérée comme une erreur explicite.

## Solutions envisagées

| Option | Pour | Contre |
|---|---|---|
| **Jeu autonome** (retenu) | Aucun risque pour la progression ; testé à 100 %. | Ne donne ni XP ni succès (c'est la mission *New game+*). |
| Nouvelle entrée de `SKILL_DATA` | Intégration visuelle complète. | Relie **automatiquement** le jeu à l'XP, aux niveaux et aux succès, et plusieurs succès supposent exactement 6 compétences. |

## Conséquences

- Un test joue une partie dans `App` et vérifie que la sauvegarde (niveaux, succès, stats) est
  identique avant et après.
- `docs/TRIVIA.md` explique comment ajouter un autre mini-jeu autonome sur ce modèle.
- Les questions restent en anglais (Open Trivia DB) ; l'interface du quiz est traduite.
