# Architecture

État du code **après** le nettoyage Code Wash (2026-11-29). L'état tel que reçu est décrit dans la
section 1 de [`DEBT.md`](DEBT.md). Les décisions et leurs raisons sont dans les [ADR](adr/README.md).

Tous les chemins sont relatifs à `CodeWashGame/CodeWashGame/`.

---

## 1. Vue d'ensemble

```mermaid
flowchart TD
    HTML[index.html<br/>écran de chargement statique] --> Main[src/main.jsx]
    Main --> Logs[bugReport/logCollector<br/>mémorise erreurs et avertissements]
    Main --> I18n[i18n/I18nProvider<br/>langue courante, t()]
    Main --> Loading[loading/loadingScreen<br/>pourcentage, fondu]
    I18n --> App[App.jsx<br/>état du jeu, profils, combats]
    App --> Cards[skills/SkillCard<br/>les 6 mini-jeux]
    App --> Drawers[drawers/*<br/>réglages, succès, cosmétiques]
    App --> Modals[modals/*<br/>bug, réinitialisation]
    App --> Trivia[trivia/TriviaGame<br/>quiz autonome]
    App --> LangMenu[i18n/LanguageMenu]
    App --> Storage[utils/storage<br/>lecture sûre, copie de secours]
    App --> Sound[utils/soundManager]
    Cards --> GameData[constants/gameData<br/>contenus, thèmes, assets]
    App --> Achievements[utils/achievementUtils<br/>constants/achievements]
    Modals --> BugReport[bugReport/*<br/>config, rapport, envoi]
    Trivia --> TriviaLogic[trivia/*<br/>client API, règles]
    Storage --> LS[(localStorage)]
    Sound --> Audio[(Audio)]
    App --> Speech[(Web Speech API)]
    BugReport --> Server[(scripts/bug-report-server.js)]
    TriviaLogic --> OTDB[(Open Trivia DB)]
    Electron[electron/main.cjs] --> HTML
```

## 2. Séquence de démarrage

1. `index.html` arrive : l'**écran de chargement** (HTML et CSS en ligne, sans texte) s'affiche
   tout de suite. Dans Electron, la fenêtre reste cachée jusqu'à ce premier affichage
   (`ready-to-show`), sur le fond du jeu.
2. `main.jsx` s'exécute (20 %) : il installe le collecteur de journaux, puis monte
   `I18nProvider > App` **sous** l'écran de chargement.
3. `loadingScreen.js` suit les images du menu, l'image de fond du thème et la police (20 → 100 %).
4. À 100 %, fondu de 300 ms : le menu apparaît complet. Délai maximum : 10 s.

Détails et mesures : [`PERFORMANCE.md`](PERFORMANCE.md).

## 3. Modules

| Dossier | Rôle | Testé |
|---|---|---|
| `src/App.jsx` | Orchestrateur : profils, progression, combats, thème, voix, plein écran. **Point chaud** (DEBT-13). | partiellement (caractérisation) |
| `src/components/skills/SkillCard.jsx` | Les 6 mini-jeux et l'affichage des combats. **Point chaud n° 1** (complexité 107, DEBT-31). | partiellement |
| `src/components/drawers/` | Tiroirs : réglages et profils, succès, cosmétiques. Les animations d'un tiroir fermé sont en pause. | partiellement |
| `src/components/modals/` | Fenêtres : rapport de bug, effacement de la progression. | oui |
| `src/components/trivia/`, `src/trivia/` | Quiz autonome : client API, règles en reducer pur, composant. Non relié à la progression. | 100 % |
| `src/components/i18n/`, `src/i18n/` | Traduction : fichiers de langue, `t()`, fournisseur, bouton de langue. | 100 % |
| `src/bugReport/` | Rapport de bug : configuration, collecte des journaux, pièces jointes, construction, envoi. | 100 % |
| `src/loading/` | Écran de chargement avec pourcentage. | 100 % |
| `src/utils/storage.js` | Lecture sûre du `localStorage`, copie de secours d'une sauvegarde illisible. | 100 % |
| `src/utils/achievementUtils.js` | Calcul des succès et de leurs noms (avec `t`). | oui |
| `src/utils/gameUtils.js` | Règles de jeu : défis, XP, monstres. | oui (caractérisation) |
| `src/utils/soundManager.js` | Musique (MP3, aléatoire) et effets sonores. | partiellement |
| `src/constants/` | Données : contenus, thèmes, chemins d'assets, définitions des succès (sans texte affiché). | via les tests d'assets |
| `scripts/` | Outils : serveur de réception des rapports, mesure de performance, conversion des GIF. | serveur : 100 % |
| `electron/main.cjs` | Fenêtre de bureau. Liens `mailto:` ouverts dans le client e-mail, autres fenêtres bloquées. | non (DEBT-21) |

## 4. Données persistantes (`localStorage`)

| Clé | Contenu | Écrite par |
|---|---|---|
| `currentProfile_v1` | Profil actif (1, 2 ou 3) | `App.jsx` |
| `heroSkills_v23_p1` … `_p3` | Sauvegarde d'un profil : compétences, stats, thème | `App.jsx` |
| `heroSkills_v23` | Ancienne sauvegarde (profil 1), relue en repli (DEBT-04) | ancienne version |
| `heroProfileNames_v1` | Noms des 3 profils | `App.jsx` |
| `heroParentStatus_v1` | Profils vérifiés « parent » | `App.jsx` |
| `borderEffect_p<N>`, `borderColor_p<N>` | Effet de bordure choisi | `App.jsx` |
| `phantomEvent_lastSpawn_v1` | Dernière apparition du Phantom | `PhantomEvent.jsx` |
| `language_v1` | Langue choisie | `I18nProvider.jsx` |
| `<clé>_corrupted`, `_corrupted_2`… | **Copie de secours** d'une donnée illisible, faite avant de l'écraser | `storage.js` |

Toute lecture d'une sauvegarde passe par `utils/storage.js` (`readJSON`, `readProfileSave`). Ne pas
changer un format sans migration (règle du README).

## 5. Où modifier quoi

| Je veux… | Fichier(s) | Guide |
|---|---|---|
| Ajouter une langue | `src/i18n/locales/<code>.json` | [`HOW_TO_ADD_A_LANGUAGE.md`](HOW_TO_ADD_A_LANGUAGE.md) |
| Changer un texte | `src/i18n/locales/*.json` (jamais dans les composants) | idem |
| Ajouter une musique ou une image animée | `public/assets/…` (MP3, WebP) + chemin dans `constants/` ou `soundManager.js` | [`PERFORMANCE.md`](PERFORMANCE.md) § 6 |
| Configurer le contact des rapports de bug | `public/bug-report.config.json` (aussi dans le jeu compilé) | [`BUG_REPORTING.md`](BUG_REPORTING.md) |
| Ajouter un mini-jeu autonome | modèle de `trivia/` | [`TRIVIA.md`](TRIVIA.md) |
| Construire l'exécutable, diagnostiquer une panne | – | [`RUNBOOK.md`](RUNBOOK.md) |
| Comprendre une dette ou en signaler une | `docs/DEBT.md` | – |

## 6. Principes appliqués

- **Pas de refactoring sans test** : on fige le comportement (test de caractérisation), puis on corrige
  dans une PR séparée.
- **Entrées / sorties injectables** dans le nouveau code (stockage, `fetch`, horloge, console,
  services des composants) : tout se teste sans navigateur ni réseau.
- **Une source par information** : textes dans les fichiers de langue, contact dans
  `bug-report.config.json`, lecture des sauvegardes dans `storage.js`.
- **Mesurer avant de garder une optimisation** (`npm run perf:measure`).
- **Cliquet** : la qualité ne peut que monter (seuils de couverture, liste Prettier, assets manquants).
