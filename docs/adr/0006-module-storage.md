# ADR 0006 : Un seul module pour lire les sauvegardes

- **Statut :** Acceptée
- **Date :** 2026-11-28 (rédigée le 2026-11-29)
- **Dette liée :** DEBT-01, DEBT-02, DEBT-03 (et DEBT-04 à venir)

## Contexte

`App.jsx` lisait le `localStorage` à plusieurs endroits, avec `JSON.parse` sans protection ou avec
des erreurs ignorées. Une sauvegarde illisible était remplacée par une partie neuve : **perte
définitive** de la progression d'un enfant (DEBT-01). Des noms de profils illisibles donnaient un
**écran blanc** (DEBT-02).

## Décision

- Module `src/utils/storage.js` : `safeParse` (ne lève jamais d'exception), `readJSON`,
  `readProfileSave` (un seul endroit pour lire une sauvegarde de profil) et `backupCorrupted`.
- Une donnée illisible est **copiée** sous `<clé>_corrupted` (puis `_2`, `_3`…) **avant** d'être
  écrasée, et l'erreur est signalée (`console.error`, donc aussi dans les rapports de bug).
- Le stockage et la console sont **injectables** : les tests utilisent un faux stockage en mémoire.
- `App.jsx` : seules les lectures fragiles sont remplacées, pour limiter le risque.

## Solutions envisagées

| Option | Pour | Contre |
|---|---|---|
| **Module unique, changement minimal dans `App.jsx`** (retenu) | Corrige les 3 bugs, testable à 100 %, petit diff relisible. | Les écritures restent dans `App.jsx` (phase 2 du plan d'attaque). |
| `try/catch` local à chaque lecture | Plus rapide à écrire. | La même logique dupliquée quatre fois, et la copie de secours oubliée à un endroit. |
| Refondre toute la persistance (migrations, schéma) | Solution complète. | Trop risqué sans tests d'`App.jsx` ; prévu en phase 2 du plan. |

## Conséquences

- Aucune progression ne peut plus être perdue sans copie : procédure de récupération dans
  `docs/RUNBOOK.md` § 6.
- Les tests de caractérisation de DEBT-01 à 03 ont changé d'attente (preuve de la correction) ; les
  autres sont restés verts.
