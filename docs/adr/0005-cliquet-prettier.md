# ADR 0005 : Formatage progressif (« cliquet ») avec Prettier

- **Statut :** Acceptée
- **Date :** 2026-11-27 (rédigée le 2026-11-29)
- **Dette liée :** DEBT-10

## Contexte

À l'ajout de Prettier dans la CI, 34 fichiers sur 34 n'étaient pas formatés. Tout reformater d'un
coup aurait décalé les numéros de ligne cités dans le registre, créé des conflits avec les branches
en cours de l'autre membre de l'équipe, et noyé l'historique `git blame`.

## Décision

- Les **nouveaux** fichiers sont toujours vérifiés par la CI.
- Les fichiers d'origine non formatés sont listés dans la section « cliquet » de `.prettierignore`.
- Un fichier d'origine est formaté **quand on le modifie**, **dans un commit à part** (sans autre
  changement), puis retiré de la liste.
- La liste ne peut que **rétrécir**.

## Solutions envisagées

| Option | Pour | Contre |
|---|---|---|
| **Cliquet** (retenu) | Pas de conflit massif, diffs lisibles, progrès mesurable. | Le code reste hétérogène un temps. |
| Tout reformater en un commit | Code homogène tout de suite. | Conflits avec toutes les branches ouvertes, numéros de ligne du registre faux. |
| Pas de contrôle de format | Aucun effort. | Le désordre continue dans le nouveau code. |

## Conséquences

- Suivi : 29 fichiers le 2026-11-27, 10 le 2026-11-29.
- Le commit de formatage étant séparé, on peut le relire en sachant qu'il ne change aucun
  comportement (les tests le confirment).
- Piège rencontré : Prettier peut déplacer une ligne sous un commentaire
  `eslint-disable-next-line`, qui ne la couvre plus. Lancer `npm run lint` après chaque formatage.
