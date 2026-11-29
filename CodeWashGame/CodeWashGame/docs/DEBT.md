# Registre de la dette technique

Dernière mise à jour : 2026-11-29

Ce registre est la référence pour prioriser, refactorer et transmettre la dette
du projet. Toute pull request de refactoring doit citer au moins un
identifiant `DET-xxx`. Les statuts sont mis à jour à chaque évolution.

## 1. Carte du codebase

### Vue générale

```mermaid
flowchart TD
    Browser[Navigateur / Electron] --> Main[src/main.jsx]
    Main --> App[src/App.jsx]
    App --> Profiles[Profils / localStorage]
    App --> Progression[Progression / achievements]
    App --> Battles[Combats]
    Battles --> SkillCard[SkillCard]
    SkillCard --> GameData[constants/gameData.jsx]
    SkillCard --> GameUtils[utils/gameUtils.js]
    App --> AchievementUtils[utils/achievementUtils.js]
    App --> SoundManager[utils/soundManager.js]
    App --> Speech[Web Speech API]
    SoundManager --> Audio[HTML Audio]
    App --> Fullscreen[Fullscreen API]
    Electron[electron/main.cjs] --> Dist[dist/index.html]
```

### Responsabilités principales

| Module | Rôle | Dépendances principales | I/O |
|---|---|---|---|
| `src/main.jsx` | Montage React | `App.jsx`, CSS | DOM |
| `src/App.jsx` | Orchestrateur du jeu | composants, constantes, utils | localStorage, Web Speech, Fullscreen, timers |
| `src/components/skills/SkillCard.jsx` | Interface des combats | gameData, gameUtils, Audio | audio, timers, états locaux |
| `src/components/drawers/*` | Menus et cosmétiques | App, assets | aucun accès persistant direct connu |
| `src/components/modals/*` | Modales transverses | App, lucide | interactions utilisateur |
| `src/constants/gameData.jsx` | Configuration des contenus | assets | aucun |
| `src/utils/gameUtils.js` | Règles de jeu et progression | gameData | Math.random |
| `src/utils/achievementUtils.js` | Calcul des achievements | achievements | aucun |
| `src/utils/soundManager.js` | Musiques et effets | assets | API Audio |
| `electron/main.cjs` | Fenêtre Electron | Electron, dist | fichiers locaux |

### État et I/O

- L'état central est réparti dans de nombreux `useState` de `App.jsx`.
- Profils, noms, statuts parentaux, thèmes, stats et progression utilisent
  `localStorage` avec plusieurs clés et des migrations ad hoc.
- Le hasard (`Math.random`) est utilisé directement dans les mobs, les défis,
  les effets sonores et quelques composants.
- Les timers sont gérés dans les composants et dans `App.jsx`, sans horloge
  injectable ni gestion centralisée du cycle de vie.
- La reconnaissance vocale utilise `webkitSpeechRecognition` dans `App.jsx`,
  avec redémarrage automatique.
- Les sons utilisent directement l'API `Audio`.
- Electron charge `dist/index.html` depuis le système de fichiers local.

## 2. Inventaire de la dette

| ID | Localisation | Dette / smell | Impact | Risque | Effort | Priorité | Statut |
|---|---|---|---|---|---|---|---|
| DET-001 | `src/App.jsx` | Composant monolithique de 1492 lignes, 5 fonctions de complexité > 15 (max 31) | Couplage élevé, lecture difficile | Élevé | 3-5 jours | P1 | Ouvert |
| DET-002 | `App.jsx`, `SkillCard.jsx`, utils | Couverture insuffisante : 50,03 % global, `App.jsx` 34 %, `SkillCard.jsx` 45 %, `soundManager.js` 41 %. Tests de caractérisation en place (59 tests) | Régressions silencieuses | Élevé | 2-4 jours | P0 | En cours |
| DET-003 | `.github/workflows/ci.yml` | CI limitée à install, lint, build : pas de tests, couverture, format ni analyse statique | Pas de garde-fou complet | Élevé | 1 jour | P0 | Ouvert |
| DET-004 | `App.jsx`, utils | Horloge, hasard, audio, speech et localStorage non injectés | Tests fragiles ou impossibles | Élevé | 2-3 jours | P1 | Ouvert |
| DET-005 | `App.jsx` | Multiples clés localStorage et migrations ad hoc dans le composant | Perte possible de la progression | Élevé | 1-2 jours | P1 | Ouvert |
| DET-006 | `drawers/MenuDrawer_old.jsx` | Ancien menu inutilisé (231 lignes), 78 lignes dupliquées avec `MenuDrawer.jsx`, 0 % de couverture | Code mort, confusion | Moyen | 0.5 jour | P2 | Ouvert |
| DET-007 | `ui/GlobalStyles.jsx` | 1302 lignes de styles embarqués | Maintenance CSS difficile | Moyen | 2-3 jours | P2 | Ouvert |
| DET-008 | `constants/gameData.jsx` | Gros catalogue de contenus et d'assets en dur | Thèmes et ajouts de contenu difficiles | Moyen | 1-2 jours | P2 | Ouvert |
| DET-009 | `App.jsx`, `SkillCard.jsx` | Timers, reconnaissance vocale et sons sans contrat commun | Fuites, effets après démontage | Élevé | 1-2 jours | P1 | Ouvert |
| DET-010 | `utils/soundManager.js` | Erreurs audio avalées par `.catch(() => {})` | Pannes silencieuses | Moyen | 0.5 jour | P2 | Ouvert |
| DET-011 | `electron/main.cjs` | Packaging Electron sans runbook complet | Échecs difficiles à diagnostiquer | Moyen | 0.5 jour | P2 | Ouvert |
| DET-012 | `modals/BugReportModal.jsx` | Modale de signalement incomplète (couverte à 67 %) : À COMPLÉTER après lecture du fichier | Information utilisateur incomplète | Moyen | 1 jour | P1 | À vérifier |
| DET-013 | `package.json`, `package-lock.json` | 31 vulnérabilités `npm audit` (1 critique, 20 hautes, 9 modérées, 1 faible) | Sécurité | Moyen | 1 jour | P1 | Ouvert |
| DET-014 | Racine du dépôt | Double dossier `CodeWashGame/CodeWashGame` | Chemins lourds, CI et docs confus | Faible | 0.5 jour | P2 | Ouvert |
| DET-015 | `components/*`, `App.jsx` | Textes en dur dans les composants | Bloque la traduction | Moyen | 2 jours | P1 | Ouvert |
| DET-016 | `gameData.jsx`, `public/` | Branding et assets Minecraft en dur, thèmes incomplets | Thèmes et jeux non cohérents | Moyen | 2-3 jours | P2 | Ouvert |
| DET-017 | `public/` | Assets très lourds (242 Mo, GIF), pas de chargement différé | Démarrage lent | Élevé | 2 jours | P1 | Ouvert |
| DET-018 | README, CI, `.nvmrc`, `package.json` | Version de Node à aligner entre README, CI, `.nvmrc` et `engines` | Builds non reproductibles | Faible | 0.5 jour | P2 | Ouvert |
| DET-019 | `package.json` | Dépendances périmées (browserslist, baseline-browser-mapping, paquets npm dépréciés) | Maintenance | Faible | 0.5 jour | P3 | Ouvert |
| DET-020 | `coverage/`, `eslint.config.js`, `.gitignore` | Dossier `coverage/` (généré par les tests) à ignorer de Git et du lint | Mesures faussées | Faible | 0.25 jour | P2 | Ouvert |
| DET-021 | `App.jsx` (`loadTheme` l.178, `loadStats` l.192) | Erreurs levées puis avalées à chaque premier lancement (localStorage vide) | Pannes masquées, logs pollués | Moyen | 0.5 jour | P2 | Ouvert |
| DET-022 | `components/skills/SkillCard.jsx` (l.65) | Fonction de complexité cyclomatique 107, point chaud n°1 | Quasi intestable, très fragile | Élevé | 3-4 jours | P1 | Ouvert |
| DET-023 | `drawers/CosmeticsDrawer.jsx` | Bloc de 25 lignes dupliqué (l.152 et l.259), complexité 21 | Maintenance doublée | Moyen | 0.5 jour | P2 | Ouvert |

Priorités : P0 bloque les refactorings, P1 traite les risques directs,
P2 améliore la maintenance, P3 est facultatif. Les efforts sont estimés pour
une personne qui connaît React.

## 3. Métriques de référence

Mesures prises le 2026-11-29, avant refactoring majeur.

| Métrique | Valeur | Outil / commande | Interprétation |
|---|---:|---|---|
| Lignes de code source (JS/JSX/CJS) | 6938 | `find src ... \| xargs wc -l` | Volume global |
| Plus gros fichier | `App.jsx` : 1492 lignes | `wc -l` | Concentration élevée |
| Plus gros fichier de composants | `GlobalStyles.jsx` : 1302 lignes | `wc -l` | Risque CSS |
| Ancien menu | `MenuDrawer_old.jsx` : 231 lignes | `wc -l` | Candidat à suppression |
| Build de production | Réussi (1692 modules) | `npm run build` | Référence |
| Bundle JavaScript | 362.79 kB (102.62 kB gzip) | sortie Vite | À comparer à la fin |
| Lint | Réussi, 2 warnings (dossier `coverage/`) | `npm run lint` | Voir DET-020 |
| Tests | 59 tests, 3 fichiers, tous verts | `npm test` (Vitest 4.1.12) | Tests de caractérisation |
| Couverture globale | 50,03 % lignes, 47,58 % instructions, 44,84 % branches, 40,65 % fonctions | `npm test -- --coverage` (v8) | Baseline |
| Couverture `App.jsx` | 34,28 % lignes | idem | Cœur du jeu mal couvert |
| Couverture `SkillCard.jsx` | 45,09 % lignes | idem | Combats mal couverts |
| Couverture `soundManager.js` | 41,46 % lignes | idem | Audio mal couvert |
| Complexité cyclomatique | 14 fonctions > 10 ; pire : `SkillCard.jsx:65` = 107, puis `App.jsx:94` = 31, `MenuDrawer.jsx:142` = 27 | `npx eslint src --rule '{"complexity":["warn",10]}'` | Points chauds |
| Duplication | 2,37 % (144 lignes, 6 clones) ; plus gros clone : 78 lignes `MenuDrawer` / `MenuDrawer_old` | `npx jscpd src --min-lines 6` (jscpd 5.4.3) | Voir DET-006, DET-023 |
| Vulnérabilités npm | 31 (1 critique, 20 hautes, 9 modérées, 1 faible) | `npm audit` | Voir DET-013 |
| Poids des assets | 242 Mo | `du -sh public` | Démarrage lent |
| Temps de démarrage | À COMPLÉTER | Lighthouse ou onglet Network de Chrome | Baseline performance |

Les anciens rapports de `coverage/` concernaient des modules qui n'existent
plus (`I18nProvider.jsx`, `i18n.js`, `bugReportUtils.js`) : le dossier est
régénéré par `npm test -- --coverage`, la baseline ci-dessus est la valide.

### Reproductibilité

```bash
cd CodeWashGame/CodeWashGame
npm ci
npm run lint
npm run build
npm test -- --coverage
npx jscpd src --reporters console --min-lines 6
npx eslint src --rule '{"complexity":["warn",10]}'
npm audit
du -sh public
```

## 4. Matrice de risques

Échelle : Impact de 1 (mineur) à 5 (critique), Probabilité de 1 (rare) à 5
(presque certaine). Score = Impact × Probabilité.

Seuils : 15-25 critique, 8-14 élevé, 1-7 faible.

| ID | Impact | Probabilité | Score | Niveau | Exposition |
|---|---:|---:|---:|---|---|
| DET-001 | 4 | 4 | 16 | Critique | Chaque évolution traverse un gros composant |
| DET-002 | 5 | 5 | 25 | Critique | Toute modification peut casser le gameplay |
| DET-003 | 5 | 4 | 20 | Critique | Aucun arbitre automatique complet |
| DET-004 | 4 | 4 | 16 | Critique | Tests dépendants du hasard, du temps et du navigateur |
| DET-005 | 5 | 3 | 15 | Critique | Une migration ou un JSON invalide peut perdre une progression |
| DET-006 | 2 | 3 | 6 | Faible | Confusion, code mort |
| DET-007 | 3 | 4 | 12 | Élevé | Changements visuels difficiles |
| DET-008 | 3 | 3 | 9 | Élevé | Ajout de contenu sensible aux erreurs |
| DET-009 | 4 | 3 | 12 | Élevé | Fuites ou actions tardives |
| DET-010 | 3 | 3 | 9 | Élevé | Pannes audio invisibles |
| DET-011 | 3 | 2 | 6 | Faible | Packaging difficile à diagnostiquer |
| DET-012 | 3 | 3 | 9 | Élevé | Fonction de reporting incomplète |
| DET-013 | 3 | 3 | 9 | Élevé | Failles dans les dépendances |
| DET-014 | 2 | 4 | 8 | Élevé | Confusion pour les nouveaux arrivants |
| DET-015 | 3 | 4 | 12 | Élevé | Traduction impossible sans refactoring |
| DET-016 | 3 | 4 | 12 | Élevé | Thèmes incohérents |
| DET-017 | 4 | 4 | 16 | Critique | Démarrage lent, mauvaise expérience |
| DET-018 | 3 | 3 | 9 | Élevé | CI et README en désaccord |
| DET-019 | 2 | 3 | 6 | Faible | Données de compatibilité périmées |
| DET-020 | 2 | 4 | 8 | Élevé | Mesures de lint et de couverture faussées |
| DET-021 | 2 | 5 | 10 | Élevé | Erreur silencieuse à chaque premier lancement |
| DET-022 | 4 | 4 | 16 | Critique | Toute modif des combats risque une régression |
| DET-023 | 2 | 3 | 6 | Faible | Correctifs à appliquer deux fois |

## 5. Plan d'attaque par phases

### Phase 1 : Stabiliser

Objectif : rendre chaque modification mesurable et réversible.

1. DET-002 : compléter les tests de caractérisation (combats `SkillCard`,
   `App.jsx`, `soundManager`) pour monter de 50 % vers 80 %.
2. DET-003 : compléter la CI (tests, couverture avec seuils, Prettier,
   analyse statique CodeQL). DET-018 et DET-020 y sont traités en même temps.
3. DET-004 : extraire horloge, hasard et adaptateurs localStorage/audio/speech
   sans changer les contrats publics.

Sortie attendue : aucun refactoring sans tests, build vert sur chaque PR.

### Phase 2 : Sécuriser les données et les cycles de vie

1. DET-005 : module de stockage avec migration et validation.
2. DET-021 : corriger `loadTheme` / `loadStats` (valeurs par défaut explicites).
3. DET-009 : centraliser les timers, nettoyer reconnaissance vocale et audio.
4. DET-010 : rendre les erreurs audio observables.
5. DET-011 : documenter et vérifier le packaging Electron (runbook).
6. DET-013 : traiter les vulnérabilités sans `npm audit fix --force` à l'aveugle.

Sortie attendue : sauvegarde récupérable, aucun timer ni listener actif hors combat.

### Phase 3 : Réduire les points chauds

1. DET-022 puis DET-001 : découper `SkillCard.jsx` et `App.jsx` en hooks et
   modules de domaine / I/O.
2. DET-015 : extraire les textes (prérequis de la mission Translation).
3. DET-017 : compresser les assets, chargement différé, écran de chargement.
4. DET-007, DET-008, DET-016 : styles, catalogue et thèmes.
5. DET-006 et DET-023 : supprimer `MenuDrawer_old.jsx` après vérification dans
   Git, factoriser le bloc dupliqué de `CosmeticsDrawer.jsx`.
6. DET-014 : décider d'aplatir le dossier (ADR dédié).

Sortie attendue : responsabilités plus petites, suppressions justifiées.

### Phase 4 : Missions

Translation, Bug Reporting, Trivia, Performance. Mettre à jour les ADR et
documenter chaque fonctionnalité.

## 6. Suivi des métriques

| Date | PR | ID | Lignes | Complexité | Duplication | Couverture globale | Couverture modifiée | Notes |
|---|---|---|---:|---|---:|---:|---:|---|
| 2026-11-29 | Baseline | - | 6938 | 14 fonctions > 10 (max 107) | 2,37 % | 50,03 % | - | État initial, 59 tests |

## 7. Règles de gouvernance

- Toute dette découverte ou introduite reçoit un nouvel identifiant.
- Statuts : `Ouvert`, `En cours`, `Résolu`, `Accepté`.
- Une dette `Acceptée` garde sa justification et une date de revue.
- Aucun seuil ne peut être baissé sans l'écrire dans DET-002 ou DET-003.
- Toute PR de refactoring cite son identifiant `DET-xxx` dans le titre ou la description.
- Limite connue : la protection de `main` est configurée sur le dépôt miroir
  (ruleset), pas sur le dépôt de l'école, faute de droits administrateur.