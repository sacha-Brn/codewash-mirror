# ADR 0004 : Vitest et tests de caractérisation avant tout changement

- **Statut :** Acceptée
- **Date :** 2026-11-25 (rédigée le 2026-11-29)

## Contexte

Le projet a été reçu sans aucun test (couverture 0 %), avec des composants de plusieurs centaines de
lignes et des comportements que personne ne connaissait avec certitude. Le protocole Code Wash
interdit de refactorer sans filet.

## Décision

- **Vitest** comme framework de test, avec **jsdom** et **Testing Library**, couverture **v8**.
- Avant toute correction, écrire des **tests de caractérisation** : ils figent le comportement
  **actuel**, bugs compris (par exemple « une sauvegarde corrompue est écrasée »). La correction se
  fait ensuite dans une PR séparée, qui change l'attente du test.
- Les tests vivent à côté du code (`**/__tests__/`), configuration commune dans `src/test/setup.js`
  (nettoyage du DOM et du `localStorage` entre deux tests).

## Solutions envisagées

| Option | Pour | Contre |
|---|---|---|
| **Vitest** (retenu) | Réutilise la configuration de Vite (JSX, alias), rapide, API compatible Jest. | Moins ancien que Jest. |
| Jest | Très répandu. | Configuration séparée pour JSX et ESM, plus lent avec Vite. |
| Tests de bout en bout seulement (Playwright) | Proches de l'usage réel. | Lents, ne localisent pas la cause d'un échec ; à ajouter plus tard. |

## Conséquences

- Chaque bug trouvé est d'abord **figé** puis noté dans `DEBT.md` avec sa preuve (nom du test).
- Une correction se voit dans le diff du test : l'attente passe de « bug » à « comportement voulu ».
- Sans l'option `globals`, Testing Library ne démonte pas les composants seul : `cleanup()` est
  appelé dans `src/test/setup.js`.
