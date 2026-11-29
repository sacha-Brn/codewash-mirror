# Registre de dette technique

Document **vivant** : il décrit ce qui ne va pas dans le code, l'impact, et ce qu'on prévoit d'en faire.

- Chaque PR de refactoring ou de correction **cite l'identifiant** `DEBT-xx` qu'elle traite et met à jour son statut ici.
- Toute dette découverte **ou introduite** est ajoutée ici, même si on ne la traite pas.
- En fin de projet, ce fichier devient la carte de la dette résiduelle transmise à l'équipe suivante.

Les chemins de code sont relatifs à `CodeWashGame/CodeWashGame/`. Les numéros de ligne renvoient au
**code tel que reçu** (commit `afd0585`) : les fichiers reformatés depuis (cliquet DEBT-10) ont bougé.

> **Registre unique.** Ce fichier réunit deux registres écrits en parallèle : celui de la branche
> `docs/debt-register` (`DEBT-01` à `DEBT-12`) et celui du commit `29e1bc3`
> (`CodeWashGame/CodeWashGame/docs/DEBT.md`, `DET-001` à `DET-023`). On a gardé la numérotation
> `DEBT-xx`, déjà citée dans les commits, les tests et les PR. Les entrées `DET-xxx` qui manquaient
> sont devenues `DEBT-13` à `DEBT-32`. La [table de correspondance](#6-correspondance-avec-les-anciens-identifiants-det-xxx)
> permet de retrouver chaque ancien identifiant.

---

## Légende

| Champ | Valeurs |
|---|---|
| **Impact** | Critique · Élevé · Moyen · Faible : gravité pour le joueur ou l'équipe si le problème se produit |
| **Risque** | Élevé · Moyen · Faible : probabilité que le problème se produise |
| **Effort** | S (< 2 h) · M (½ journée) · L (1 jour) · XL (> 1 jour) |
| **Priorité** | P1 (à traiter maintenant) · P2 (pendant le projet) · P3 (si le temps le permet) |
| **Statut** | `Identifié` · `Figé` (comportement verrouillé par un test de caractérisation) · `En cours` (correction commencée ou PR en attente, pas encore terminée) · `Résolu` · `Accepté` (laissé volontairement, avec justification) |

---

## 1. Carte du code

État **tel que reçu**, avant refactoring.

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
| `src/components/skills/SkillCard.jsx` | Interface des combats et des mini-jeux | gameData, gameUtils, Audio | audio, timers, états locaux |
| `src/components/drawers/*` | Menus et cosmétiques | App, assets | aucun accès persistant direct |
| `src/components/modals/*` | Modales transverses | App, lucide | interactions utilisateur |
| `src/constants/gameData.jsx` | Configuration des contenus et des thèmes | assets | aucun |
| `src/utils/gameUtils.js` | Règles de jeu et progression | gameData | `Math.random` |
| `src/utils/achievementUtils.js` | Calcul des succès | achievements | date système |
| `src/utils/soundManager.js` | Musiques et effets | assets | API Audio |
| `electron/main.cjs` | Fenêtre Electron | Electron, dist | fichiers locaux |

### État et I/O

- L'état central est réparti dans de nombreux `useState` de `App.jsx`.
- Profils, noms, statuts parentaux, thèmes, stats et progression utilisent `localStorage`, avec
  plusieurs clés et des migrations ad hoc (DEBT-01, 02, 04).
- Le hasard (`Math.random`) et la date système sont appelés directement : mobs, défis, effets
  sonores, succès (DEBT-06, DEBT-16).
- Les timers vivent dans les composants et dans `App.jsx`, sans gestion centralisée du cycle de vie
  (DEBT-19).
- La reconnaissance vocale utilise `webkitSpeechRecognition` dans `App.jsx`, avec redémarrage
  automatique.
- Les sons utilisent directement l'API `Audio`, et leurs erreurs sont ignorées (DEBT-20).
- Electron charge `dist/index.html` depuis le système de fichiers local (`base: './'`, voir DEBT-07).

---

## 2. Métriques

### 2.1 Métriques de départ (code tel que reçu)

Mesures prises sur le **code tel que reçu** (commit `afd0585`), avant tout refactoring.
Pour les reproduire : `git worktree add /tmp/orig afd0585`, puis lancer les commandes depuis
`/tmp/orig/CodeWashGame/CodeWashGame` (lien symbolique vers un `node_modules` installé pour ESLint).

| Métrique | Valeur de départ | Outil et commande |
|---|---|---|
| Couverture de tests | **0 %** (aucun test) | `npm run test:coverage` (Vitest + v8) |
| Lignes de code (hors blancs et commentaires) | **5 832** dans 27 fichiers (JSX 4 885, JS 903) | `npx cloc@2 src electron` |
| Duplication | **5,95 %** : 9 clones, 324 lignes dupliquées | `npx jscpd@4 src --min-tokens 50` |
| Complexité cyclomatique | 396 fonctions, moyenne 2,8 ; **14 fonctions > 10**, **5 > 20** | `npx eslint src --rule '{"complexity":["warn",0]}' -f json` |
| Poids des assets | **242 Mo** dont **191 Mo de musique WAV** (`sounds/bgm`, 6 fichiers de 12 à 50 Mo) ; 16 fichiers > 1 Mo | `du -sh public/assets/*` |
| Bundle JS / CSS (build) | 362,8 Ko (102,6 Ko gzip) / 61,8 Ko (11,1 Ko gzip) | `npm run build` |
| Lint | 0 erreur (avertissements : voir commit `0158141`) | `npm run lint` |
| Format | 34 fichiers sur 34 non conformes à Prettier | `npx prettier --check .` |
| Vulnérabilités npm | 31 (1 critique, 20 hautes, 9 modérées, 1 faible), **toutes dans les dépendances de développement** : 0 avec `--omit=dev` | `npm audit`, `npm audit --omit=dev` |

**Fichiers les plus gros**

| Fichier | Lignes |
|---|---|
| `src/App.jsx` | 1 492 |
| `src/components/ui/GlobalStyles.jsx` | 1 302 |
| `src/components/skills/SkillCard.jsx` | 778 |
| `src/constants/gameData.jsx` | 416 |

**Fonctions les plus complexes** (complexité cyclomatique ; au-delà de 10, une fonction est considérée comme difficile à tester)

| Complexité | Emplacement |
|---|---|
| **107** | `src/components/skills/SkillCard.jsx:65` (composant `SkillCard` entier) |
| 31 | `src/App.jsx:94` (fusion de la sauvegarde dans `loadSkills`) |
| 27 | `src/components/drawers/MenuDrawer.jsx:142` |
| 24 | `src/App.jsx:569` |
| 21 | `src/components/drawers/CosmeticsDrawer.jsx:108` |
| 17 | `src/App.jsx:444` |
| 16 | `src/App.jsx:49` (composant `App`) et `src/App.jsx:1387` |

### 2.2 Mesures du 2026-11-29 (après les tests de caractérisation, avant refactoring)

Prises sur `main` avec les 59 tests de caractérisation déjà mergés.

| Métrique | Valeur | Outil et commande |
|---|---|---|
| Tests | 59 tests, 3 fichiers, tous verts | `npm test` (Vitest 4) |
| Couverture globale | 50,03 % lignes, 47,58 % instructions, 44,84 % branches, 40,65 % fonctions | `npm run test:coverage` (v8) |
| Couverture `App.jsx` | 34,28 % lignes | idem |
| Couverture `SkillCard.jsx` | 45,09 % lignes | idem |
| Couverture `soundManager.js` | 41,46 % lignes | idem |
| Lignes de code (**avec** blancs et commentaires) | 6 938 | `find src electron -name '*.js*' \| xargs wc -l` |
| Duplication | 2,37 % (144 lignes, 6 clones) ; plus gros clone : 78 lignes `MenuDrawer` / `MenuDrawer_old` | `npx jscpd src --min-lines 6` (jscpd 5) |
| Build | réussi (1 692 modules), JS 362,79 Ko (102,62 Ko gzip) | `npm run build` |
| Temps de démarrage | premier écran 396 ms, menu prêt 416 ms (CPU ÷ 4) | `npm run perf:measure`, voir `docs/PERFORMANCE.md` |

> **Attention aux comparaisons.** Les deux tableaux n'utilisent pas tous les mêmes réglages :
> `cloc` ne compte pas les lignes vides ni les commentaires, `wc -l` les compte ; `jscpd@4 --min-tokens 50`
> et `jscpd@5 --min-lines 6` ne détectent pas les mêmes clones. Pour mesurer un progrès, on refait
> **la même commande** que la mesure de départ. Les commandes de référence sont celles du tableau 2.1.

### 2.3 Historique des métriques

À compléter après chaque refactoring important, avec les commandes du tableau 2.1.

| Date | PR | ID | Lignes (cloc) | Complexité | Duplication | Couverture globale | Notes |
|---|---|---|---:|---|---:|---:|---|
| 2026-11-25 | Reçu (`afd0585`) | – | 5 832 | 14 fonctions > 10 (max 107) | 5,95 % | 0 % | État initial |
| 2026-11-29 | `main` | DEBT-14 | – | inchangé | – | 50,03 % | 59 tests de caractérisation |
| 2026-11-29 | 8 PR + Performance + Translation (`docs/handover`) | DEBT-14, 25, 27 | 8 160 (JSX 6 745, JS 1 415) | 17 fonctions > 10 (max 108) | 1,81 % | 63,0 % | 389 tests. Assets 242 → 55 Mo. **Hausse des lignes** : formatage Prettier de 19 fichiers (les longues lignes sont coupées) et 3 fonctionnalités (bug, quiz, traduction). **Points chauds inchangés** : `SkillCard` et `App.jsx` restent à découper (DEBT-31, DEBT-13). |

---

## 3. Matrice des risques et plan d'attaque

### 3.1 Matrice

Impact de 1 (mineur) à 5 (critique), probabilité de 1 (rare) à 5 (presque certaine).
Score = impact × probabilité. Seuils : **15-25 critique**, 8-14 élevé, 1-7 faible.

| ID | Impact | Probabilité | Score | Niveau | Exposition |
|---|---:|---:|---:|---|---|
| DEBT-14 | 5 | 5 | 25 | Critique | Toute modification peut casser le gameplay sans qu'on le voie |
| DEBT-11 | 4 | 5 | 20 | Critique | La plupart des sons ne jouent jamais |
| DEBT-15 | 5 | 4 | 20 | Critique | Aucun arbitre automatique complet sur les PR |
| DEBT-13 | 4 | 4 | 16 | Critique | Chaque évolution traverse un composant de 1 500 lignes |
| DEBT-16 | 4 | 4 | 16 | Critique | Tests dépendants du hasard, du temps et du navigateur |
| DEBT-27 | 4 | 4 | 16 | Critique | Démarrage lent, le joueur croit que le jeu ne s'est pas lancé |
| DEBT-31 | 4 | 4 | 16 | Critique | Toute modification des combats risque une régression |
| DEBT-01 | 5 | 3 | 15 | Critique | Perte définitive de la progression |
| DEBT-02 | 5 | 3 | 15 | Critique | Écran blanc, jeu inutilisable |
| DEBT-06 | 3 | 4 | 12 | Élevé | Succès faussé entre 0 h et 2 h |
| DEBT-08 | 3 | 4 | 12 | Élevé | Le thème Spy semble ne pas marcher |
| DEBT-09 | 3 | 4 | 12 | Élevé | Trois thèmes sur quatre incomplets |
| DEBT-17 | 3 | 4 | 12 | Élevé | Changements visuels difficiles |
| DEBT-19 | 4 | 3 | 12 | Élevé | Fuites ou actions après la fin d'un combat |
| DEBT-25 | 3 | 4 | 12 | Élevé | Traduction impossible sans refactoring |
| DEBT-26 | 3 | 4 | 12 | Élevé | Thèmes incohérents |
| DEBT-33 | 3 | 4 | 12 | Élevé | Menu moins fluide sur un ordinateur lent |
| DEBT-03 | 2 | 5 | 10 | Élevé | Faux avertissements à chaque premier lancement |
| DEBT-18 | 3 | 3 | 9 | Élevé | Ajout de contenu sensible aux erreurs |
| DEBT-20 | 3 | 3 | 9 | Élevé | Pannes audio invisibles |
| DEBT-22 | 3 | 3 | 9 | Élevé | Le bouton Bug ne fait rien |
| DEBT-23 | 3 | 3 | 9 | Élevé | Failles dans l'outillage de développement |
| DEBT-28 | 3 | 3 | 9 | Élevé | CI et poste de travail en désaccord |
| DEBT-04 | 2 | 4 | 8 | Élevé | Une sauvegarde obsolète peut revenir |
| DEBT-24 | 2 | 4 | 8 | Élevé | Confusion pour les nouveaux arrivants |
| DEBT-30 | 2 | 4 | 8 | Élevé | Mesures de lint et de couverture faussées |
| DEBT-07 | 3 | 2 | 6 | Faible | Jeu cassé seulement sous un sous-chemin web |
| DEBT-12 | 2 | 3 | 6 | Faible | Code mort, confusion |
| DEBT-21 | 3 | 2 | 6 | Faible | Packaging difficile à diagnostiquer |
| DEBT-29 | 2 | 3 | 6 | Faible | Données de compatibilité périmées |
| DEBT-32 | 2 | 3 | 6 | Faible | Correctifs à appliquer deux fois |
| DEBT-10 | 1 | 5 | 5 | Faible | Diffs bruités dans le code d'origine |
| DEBT-34 | 2 | 2 | 4 | Faible | Retour d'erreur trompeur sans micro |
| DEBT-05 | 2 | 1 | 2 | Faible | Seulement si un jeu démarre sans compétence |

### 3.2 Plan d'attaque par phases

**Phase 1 : stabiliser.** Objectif : rendre chaque modification mesurable et réversible.

1. DEBT-14 : tests de caractérisation (persistance, utilitaires, puis combats `SkillCard`, `App.jsx`,
   `soundManager`) pour monter de 50 % vers 80 %. **Fait en partie** : 389 tests, 63 % des lignes le 2026-11-29.
2. DEBT-15 : CI complète (tests, couverture avec seuils, Prettier, CodeQL). **Fait** (`ci/quality-gates`).
   DEBT-28 et DEBT-30 sont déjà résolus sur `main`.
3. DEBT-16 : extraire horloge, hasard et adaptateurs (stockage, audio, voix) sans changer les contrats
   publics.

Sortie attendue : aucun refactoring sans tests, CI verte sur chaque PR.

**Phase 2 : sécuriser les données et les cycles de vie.**

1. DEBT-01, 02, 03 : module `storage` avec lecture sûre et sauvegarde de secours. **Fait**
   (`fix/safe-storage`). DEBT-04 ensuite.
2. DEBT-11 : sons déplacés hors des dossiers doublés. **Fait** (`fix/sound-paths`).
3. DEBT-19 : centraliser les timers, nettoyer reconnaissance vocale et audio.
4. DEBT-20 : rendre les erreurs audio observables.
5. DEBT-21 : documenter et vérifier le packaging Electron (runbook).
6. DEBT-23 : traiter les vulnérabilités sans `npm audit fix --force` à l'aveugle.

Sortie attendue : sauvegarde récupérable, aucun timer ni écouteur actif hors combat.

**Phase 3 : réduire les points chauds.**

1. DEBT-31 puis DEBT-13 : découper `SkillCard.jsx` et `App.jsx` en hooks et modules (domaine / I/O).
2. DEBT-25 : extraire les textes (prérequis de la mission Translation).
3. DEBT-27 : compresser les assets, chargement différé, écran de chargement (mission Performance).
4. DEBT-07, DEBT-08, DEBT-09, DEBT-17, DEBT-18, DEBT-26 : chemins d'assets, styles, catalogue et thèmes.
5. DEBT-12 et DEBT-32 : supprimer le code mort après vérification, factoriser le bloc dupliqué de
   `CosmeticsDrawer.jsx`.
6. DEBT-24 : décider d'aplatir le dossier (ADR dédié).

Sortie attendue : responsabilités plus petites, suppressions justifiées.

**Phase 4 : missions.** Bug Reporting (DEBT-22), New game / Trivia, Translation (DEBT-25),
Performance (DEBT-27). Chaque mission met à jour les ADR et documente sa fonctionnalité.

---

## 4. Registre

### Vue d'ensemble

| ID | Titre | Emplacement | Impact | Risque | Effort | Priorité | Statut |
|---|---|---|---|---|---|---|---|
| [DEBT-01](#debt-01) | Sauvegarde corrompue écrasée sans prévenir | `src/App.jsx` `loadSkills` + effet de sauvegarde | Critique | Moyen | M | P1 | Résolu (`fix/safe-storage`) |
| [DEBT-02](#debt-02) | Écran blanc si les profils sont corrompus | `src/App.jsx:51-52` | Critique | Moyen | S | P1 | Résolu (`fix/safe-storage`) |
| [DEBT-03](#debt-03) | Erreurs attrapées et ignorées au premier lancement | `src/App.jsx` `loadTheme`, `loadStats` | Moyen | Élevé | S | P2 | Résolu (`fix/safe-storage`) |
| [DEBT-04](#debt-04) | Ancienne clé de sauvegarde jamais nettoyée | `src/App.jsx:89,175,188,221` | Faible | Élevé | S | P3 | Figé |
| [DEBT-05](#debt-05) | `skill_mastery` au palier max sans compétence | `src/constants/achievements.js:105,109` | Faible | Faible | S | P3 | Figé |
| [DEBT-06](#debt-06) | Date de connexion calculée en UTC | `src/utils/achievementUtils.js:190`, `src/App.jsx:1117` | Moyen | Élevé | S | P2 | Figé |
| [DEBT-07](#debt-07) | Images et sons perdus sous une URL autre que `/` | ~200 chemins `assets/…` relatifs, `vite.config.js:7` | Moyen | Faible | M | P2 | Identifié |
| [DEBT-08](#debt-08) | Le thème Spy garde le fond Minecraft | `src/constants/gameData.jsx:205` | Moyen | Élevé | S | P1 | Résolu (`fix/spy-theme-background`) |
| [DEBT-09](#debt-09) | 4 fichiers de thème référencés mais absents | `src/constants/gameData.jsx` (`THEME_CONFIG`) | Moyen | Élevé | S | P2 | Figé (`test/referenced-assets-exist`) |
| [DEBT-10](#debt-10) | Code d'origine non formaté (exception au contrôle Prettier) | 29 fichiers listés dans `.prettierignore` | Faible | Élevé | M | P3 | Accepté (cliquet) |
| [DEBT-11](#debt-11) | Sons introuvables : dossiers `ui/ui` et `mob/mob` doublés | `public/assets/sounds/`, `src/utils/soundManager.js` | Élevé | Élevé | S | P1 | Résolu, sauf 3 monstres sans son (`fix/sound-paths`) |
| [DEBT-12](#debt-12) | Code mort : `assets.js`, entrées audio inutilisées, ancien menu | `src/constants/assets.js`, `gameData.jsx`, `MenuDrawer_old.jsx` | Faible | Moyen | S | P3 | Figé |
| [DEBT-13](#debt-13) | `App.jsx` monolithique | `src/App.jsx` (1 492 lignes) | Élevé | Élevé | XL | P1 | Identifié |
| [DEBT-14](#debt-14) | Couverture de tests insuffisante | `App.jsx`, `SkillCard.jsx`, `soundManager.js` | Critique | Élevé | XL | P1 | En cours |
| [DEBT-15](#debt-15) | CI limitée à install, lint et build | `.github/workflows/ci.yml` | Critique | Élevé | L | P1 | Résolu (`ci/quality-gates`) |
| [DEBT-16](#debt-16) | Horloge, hasard et I/O non injectés | `App.jsx`, `utils/*` | Élevé | Élevé | XL | P1 | Identifié |
| [DEBT-17](#debt-17) | 1 302 lignes de styles embarqués | `src/components/ui/GlobalStyles.jsx` | Moyen | Élevé | XL | P2 | Identifié |
| [DEBT-18](#debt-18) | Catalogue de contenus et d'assets en dur | `src/constants/gameData.jsx` | Moyen | Moyen | XL | P2 | Identifié |
| [DEBT-19](#debt-19) | Timers, voix et sons sans cycle de vie commun | `App.jsx`, `SkillCard.jsx` | Élevé | Moyen | XL | P1 | Identifié |
| [DEBT-20](#debt-20) | Erreurs audio avalées par `.catch(() => {})` | `soundManager.js`, `SkillCard.jsx` (10 appels) | Moyen | Moyen | M | P2 | Identifié |
| [DEBT-21](#debt-21) | Packaging Electron sans runbook, workflow `.exe` jamais exécuté | `electron/main.cjs`, `package.json` (`build`), `build-exe.yml` | Moyen | Faible | M | P2 | En cours : runbook fait, workflow `.exe` à déplacer |
| [DEBT-22](#debt-22) | Le bouton Bug n'affiche qu'un message | `src/components/modals/BugReportModal.jsx` | Moyen | Moyen | XL | P1 | Résolu (`feature/bug-reporting`) |
| [DEBT-23](#debt-23) | 31 vulnérabilités `npm audit` (outillage de dev) | `package.json`, `package-lock.json` | Moyen | Moyen | L | P2 | Identifié |
| [DEBT-24](#debt-24) | Double dossier `CodeWashGame/CodeWashGame` | racine du dépôt | Faible | Élevé | M | P2 | Accepté (pour l'instant) |
| [DEBT-25](#debt-25) | Textes en dur dans les composants | `src/components/*`, `App.jsx` | Moyen | Élevé | XL | P1 | Résolu pour l'interface (`feature/translation`) |
| [DEBT-26](#debt-26) | Branding et assets Minecraft en dur | `gameData.jsx`, `public/` | Moyen | Élevé | XL | P2 | Identifié |
| [DEBT-27](#debt-27) | Assets très lourds, démarrage lent | `public/assets/` (242 Mo) | Élevé | Élevé | XL | P1 | Résolu, reste noté (`feature/performance`) |
| [DEBT-28](#debt-28) | Version de Node non alignée | README, CI, `.nvmrc`, `package.json` | Faible | Moyen | M | P2 | Résolu (`1a4de0d`, PR #9) |
| [DEBT-29](#debt-29) | Dépendances et données de compatibilité périmées | `package.json` | Faible | Moyen | M | P3 | Identifié |
| [DEBT-30](#debt-30) | Dossier `coverage/` ni ignoré par Git ni par le lint | `.gitignore`, `eslint.config.js` | Faible | Élevé | S | P2 | Résolu (`bac3135`, `db8ba77`) |
| [DEBT-31](#debt-31) | `SkillCard` de complexité 107 | `src/components/skills/SkillCard.jsx:65` | Élevé | Élevé | XL | P1 | Identifié |
| [DEBT-32](#debt-32) | Bloc de 25 lignes dupliqué | `src/components/drawers/CosmeticsDrawer.jsx:152,259` | Faible | Moyen | M | P2 | Identifié |
| [DEBT-33](#debt-33) | Auras des monstres animées en `box-shadow` | `src/components/ui/GlobalStyles.jsx` (`aura-*-cycle`) | Moyen | Élevé | L | P3 | Identifié |
| [DEBT-34](#debt-34) | Un refus du micro compte comme une mauvaise lecture | `src/components/skills/SkillCard.jsx` (détection de mauvaise réponse) | Faible | Faible | S | P3 | Identifié |

---

### DEBT-01

**Sauvegarde corrompue écrasée sans prévenir : perte de progression silencieuse**

- **Emplacement** : `src/App.jsx`, `loadSkills` (l. 56-170, `catch` l. 168) et l'effet de sauvegarde (l. 283-289).
- **Problème** (*silent error*) : si `heroSkills_v23_p<N>` contient du JSON illisible, `loadSkills` attrape l'erreur, la logue en `console.warn` et repart d'une partie neuve. L'effet de sauvegarde s'exécute aussitôt et **remplace la sauvegarde corrompue par la partie neuve**. Le joueur perd toute sa progression sans message, et la donnée d'origine est détruite : impossible de la récupérer ensuite.
- **Impact** : Critique. Perte définitive de la progression d'un enfant.
- **Risque** : Moyen. Une modification manuelle, une extension de navigateur ou un futur changement de format de sauvegarde suffit.
- **Effort** : M.
- **Priorité** : P1.
- **Statut** : Résolu (`fix/safe-storage`, commits `e1a0ae3` et `ad35023`, mergé sur `main` le 2026-11-29).
- **Preuve** : `src/__tests__/persistence.characterization.test.jsx` › *sauvegardes corrompues* › « heroSkills_v23_p1 corrompu : pas de crash, mais la sauvegarde est écrasée ».
- **Piste** : lecture via un module `storage` unique avec `safeParse(raw, fallback)`. En cas d'échec, copier la donnée brute sous une clé de secours (`…_corrupted_<date>`) avant toute écriture, et informer le joueur.

### DEBT-02

**Écran blanc si les noms ou le statut parent des profils sont corrompus**

- **Emplacement** : `src/App.jsx:51` (`heroProfileNames_v1`) et `src/App.jsx:52` (`heroParentStatus_v1`).
- **Problème** (*fragile parser*) : `JSON.parse` est appelé directement dans l'initialiseur de `useState`, **sans `try/catch`**. Une valeur illisible lève une `SyntaxError` au rendu de `App` : toute l'application plante et l'écran reste blanc.
- **Impact** : Critique. Le jeu est inutilisable tant que le `localStorage` n'est pas vidé à la main.
- **Risque** : Moyen.
- **Effort** : S.
- **Priorité** : P1.
- **Statut** : Résolu (`fix/safe-storage`, mergé sur `main` le 2026-11-29).
- **Preuve** : `src/__tests__/persistence.characterization.test.jsx` › *sauvegardes corrompues* › « JSON corrompu : comportement actuel figé (parser fragile) » (snapshot `"SyntaxError"`).
- **Piste** : même `safeParse` que DEBT-01, avec les valeurs par défaut actuelles comme repli. Le test changera d'attente : « l'app démarre avec les profils par défaut ».
- **Remarque** : `src/App.jsx:50` lit `currentProfile_v1` avec `parseInt` sans vérification. Une valeur non numérique donnerait `NaN`, donc une clé `heroSkills_v23_pNaN`. Non testé pour l'instant.

### DEBT-03

**Erreurs attrapées et ignorées à chaque premier lancement**

- **Emplacement** : `src/App.jsx`, `loadTheme` (l. 172-183) et `loadStats` (l. 185-199).
- **Problème** (*silent error*) : sans sauvegarde, `saved` vaut `null`. `JSON.parse(null)` renvoie `null`, puis `.theme` ou `.stats` lève une `TypeError`. Elle est attrapée et logue `Failed to parse theme:` / `Failed to parse stats:`. Le comportement final est correct, mais il repose sur une exception, et les vrais problèmes sont noyés parmi ces faux avertissements.
- **Impact** : Moyen. Masque les vraies erreurs (voir DEBT-01) et rend le diagnostic difficile.
- **Risque** : Élevé. Se produit à **chaque** nouveau profil.
- **Effort** : S.
- **Priorité** : P2.
- **Statut** : Résolu (`fix/safe-storage`, mergé sur `main` le 2026-11-29).
- **Preuve** : `src/__tests__/persistence.characterization.test.jsx` › « premier lancement : avertissements console (erreurs attrapées) ».
- **Piste** : tester l'absence de sauvegarde avant de la parser. Même logique de lecture factorisée dans `loadSkills`, `loadTheme`, `loadStats` et `getProfileStats`, qui dupliquent aujourd'hui la lecture de la clé (*duplication*).

### DEBT-04

**Ancienne clé `heroSkills_v23` jamais nettoyée après migration**

- **Emplacement** : `src/App.jsx:89, 175, 188, 221` (lecture de repli pour le profil 1). La seule suppression est à la réinitialisation, l. 967.
- **Problème** : la migration vers `heroSkills_v23_p1` recopie les données mais laisse l'ancienne clé. Elle est relue en repli à chaque fois que la nouvelle clé est absente, donc une sauvegarde obsolète peut « revenir » (par exemple si `_p1` est supprimée).
- **Impact** : Faible.
- **Risque** : Élevé. Concerne tous les joueurs ayant une ancienne sauvegarde.
- **Effort** : S.
- **Priorité** : P3.
- **Statut** : Figé. `fix/safe-storage` regroupe les 4 lectures de repli dans `readProfileSave`, mais ne supprime pas encore l'ancienne clé.
- **Preuve** : `src/__tests__/persistence.characterization.test.jsx` › *migration* › « ne supprime pas l'ancienne clé après migration ».
- **Piste** : migration explicite, exécutée une seule fois au démarrage : copier, vérifier, supprimer l'ancienne clé. Ensuite, retirer la lecture de repli.

### DEBT-05

**Succès `skill_mastery` au palier maximum quand il n'y a aucune compétence**

- **Emplacement** : `src/constants/achievements.js:105` (`getProgress`) et `:109` (`getProgressText`).
- **Problème** : `Math.min(...[])` vaut `Infinity`. Avec un objet `skills` vide, la progression vaut `Infinity` : palier 7 (« Mythic ») et texte « 0/6 skills at level Infinity+ ».
- **Impact** : Faible. Dans le jeu actuel, `skills` contient toujours les 6 compétences.
- **Risque** : Faible. Mais devient réel si on ajoute un mode ou un jeu qui démarre sans compétence (mission *New game*). Le jeu Trivia n'est volontairement relié ni aux compétences ni aux succès.
- **Effort** : S.
- **Priorité** : P3.
- **Statut** : Figé.
- **Preuve** : `src/utils/__tests__/achievementUtils.characterization.test.js` › « skill_mastery sans aucune compétence -> palier max ».
- **Piste** : renvoyer 0 si la liste est vide.

### DEBT-06

**Date de connexion calculée en UTC au lieu de l'heure locale**

- **Emplacement** : `src/utils/achievementUtils.js:190` (`recordLoginDate`) et `src/App.jsx:1117`, qui **duplique** la même logique au lieu d'appeler `recordLoginDate`.
- **Problème** : `new Date().toISOString()` donne la date UTC. En France, entre 0 h et 1 h (2 h en été), le jeu considère qu'on est encore la veille. Le succès `dedicated` (« jouer 3 jours différents ») peut ne pas se débloquer, ou se débloquer un jour de travers.
- **Impact** : Moyen. Succès faussé, et confusion possible pour les parents et enseignants.
- **Risque** : Élevé. Systématique pour tout fuseau ≠ UTC sur cette plage horaire.
- **Effort** : S.
- **Priorité** : P2.
- **Statut** : Figé.
- **Preuve** : `src/utils/__tests__/achievementUtils.characterization.test.js` › « utilise la date UTC ».
- **Piste** : horloge injectée (`clock.today()` en heure locale, voir DEBT-16), un seul point de calcul utilisé par `App.jsx` et `achievementUtils.js`.

### DEBT-07

**Toutes les images et tous les sons disparaissent quand le jeu est ouvert sous une URL autre que `/`**

- **Emplacement** : les chemins d'assets sont écrits en **relatif** (`'assets/…'`, sans `/` initial) et en dur, à environ 200 endroits : `src/constants/gameData.jsx` (173), `src/utils/soundManager.js` (17), `src/constants/assets.js` (10), `src/components/skills/SkillCard.jsx` (2, dont `new Audio(\`assets/sounds/axolotl/…\`)` l. 102). Origine du choix : `vite.config.js:7` (`base: './'`, nécessaire pour qu'Electron charge `dist/index.html` en `file://`).
- **Problème** : un chemin relatif se résout par rapport à l'URL de la page. Sur `http://localhost:5173/quelque_chose/`, le navigateur demande `/quelque_chose/assets/themes/minecraft.png`. Le serveur Vite n'a pas ce fichier et renvoie `index.html` (**HTTP 200, `text/html`**) à la place de l'image. Toutes les icônes sont remplacées par le repli 📦 de `SafeImage`, et les sons échouent sans message (*silent error*). Reproduit avec `curl` : `/assets/themes/minecraft.png` → `image/png`, `/quelque_chose/assets/themes/minecraft.png` → `text/html`.
- **Impact** : Moyen. Jeu visuellement cassé. **Electron n'est pas touché** : la page y est toujours `dist/index.html`, l'utilisateur ne peut pas changer l'URL.
- **Risque** : Faible aujourd'hui (seulement en `npm run dev` / `preview` ou pour un hébergement web avec un lien profond). Il devient **élevé** si on ajoute des routes (par exemple `/fr/` pour la mission *Translation*) ou un hébergement web sous un sous-chemin.
- **Effort** : M (environ 200 chemins à faire passer par une seule fonction).
- **Priorité** : P2. La correction centralise les chemins d'assets, ce dont les missions *Themes* et *Performance* ont aussi besoin.
- **Statut** : Identifié. Pas encore figé par un test : la résolution d'URL du navigateur n'est pas reproduite par jsdom.
- **Piste** :
  1. Créer un helper unique `assetUrl(path)` qui préfixe avec `import.meta.env.BASE_URL`.
  2. Configurer `base: '/'` pour le web et `base: './'` seulement pour le build Electron (variable d'environnement dans `electron:build`).
  3. Remplacer les ~200 chemins en dur.
  4. Test : tous les chemins exposés par les constantes passent par `assetUrl`. Plus un test e2e (Playwright) qui ouvre `/quelque_chose/` et vérifie qu'aucune image ne tombe en repli.

### DEBT-08

**Le thème Spy garde le fond d'écran Minecraft**

- **Emplacement** : `src/constants/gameData.jsx:205`, `THEME_CONFIG.spy.style.backgroundImage`.
- **Problème** (*duplication* / copier-coller) : le thème Spy pointe vers `assets/themes/minecraft.png` au lieu de `assets/themes/spy.png`. Le fichier `spy.png` existe bien : il est utilisé pour la vignette du menu des thèmes (`THEMES_LIST`). Résultat : on choisit « Spy » dans le menu, la vignette est correcte, mais le fond du jeu reste celui de Minecraft. Le joueur croit que le changement n'a pas marché.
- **Impact** : Moyen. Fonctionnalité visiblement cassée.
- **Risque** : Élevé. Se produit à chaque sélection du thème Spy.
- **Effort** : S (une ligne).
- **Priorité** : P1.
- **Statut** : Résolu (`fix/spy-theme-background`, commits `6717150` et `27f8738`, mergé sur `main` le 2026-11-29).
- **Preuve** : test manuel (Menu → Thèmes → Spy), puis test « chaque thème utilise son propre fond ».
- **Piste** : figer par un test, puis corriger le chemin. Cause profonde : chaque thème recopie à la main la même structure de chemins (voir DEBT-18). Un thème devrait être décrit par son seul identifiant, les chemins étant dérivés automatiquement (`assets/themes/<id>/background.png`…). C'est le cœur de la mission *Themes*.

### DEBT-09

**4 fichiers de thème référencés dans le code mais absents du disque**

- **Emplacement** : `src/constants/gameData.jsx`, `THEME_CONFIG` → fichiers attendus dans `public/assets/themes/`.
- **Problème** (*silent error*) : ces chemins pointent vers des fichiers qui n'existent pas :

  | Thème | Fichier manquant | Effet |
  |---|---|---|
  | K-Pop | `kpop_memorycard.jpg` | dos des cartes du jeu Memory absent |
  | Pokémon | `pokemon_memorycard.jpg` | dos des cartes du jeu Memory absent |
  | Spy | `spy_memorycard.jpg` | dos des cartes du jeu Memory absent |
  | Spy | `spy_logo.png` | logo remplacé par le repli 📦 de `SafeImage` |

  Aucune erreur n'est signalée : `SafeImage` masque l'échec. À l'inverse, `fantasy.png`, `Scifi.png`, `pokemon_logo.svg` et un fichier `text` sont présents dans le dossier mais ne sont référencés nulle part (assets morts).
- **Impact** : Moyen. Trois thèmes sur quatre sont incomplets.
- **Risque** : Élevé. Systématique pour ces thèmes.
- **Effort** : S pour le test, M pour produire les visuels manquants.
- **Priorité** : P2.
- **Statut** : Figé par `src/__tests__/assets.test.js` (branche `test/referenced-assets-exist`). Les visuels restent à produire.
- **Preuve** : le test « tous les fichiers référencés existent dans `public/` (hors manquants connus) » fige la liste des fichiers manquants. Elle ne peut que rétrécir.
- **Piste** : produire les visuels manquants, puis les retirer de la liste du test. Le test sert aussi de garde-fou pour le guide « Ajouter un thème » demandé par la mission *Themes*.

### DEBT-10

**Code d'origine non formaté : exception au contrôle Prettier de la CI**

- **Emplacement** : `CodeWashGame/CodeWashGame/.prettierignore`, section « CLIQUET DE FORMATAGE » (29 fichiers d'origine, dont `App.jsx`, `GlobalStyles.jsx`, `gameData.jsx`, `electron/main.cjs`, `.github/workflows/build-exe.yml`).
- **Problème** : au moment d'ajouter Prettier à la CI, **34 fichiers sur 34** ne respectaient pas le format : indentation mélangeant tabulations et espaces, lignes de plusieurs centaines de caractères. Ce n'est pas un bug, mais une gêne de lecture et des diffs bruités.
- **Pourquoi une exception plutôt que tout reformater d'un coup** :
  1. Un reformatage global décalerait tous les numéros de ligne cités dans ce registre.
  2. Il provoquerait des conflits avec les branches en cours de l'autre membre de l'équipe (missions qui touchent `App.jsx` et les composants).
  3. Il noierait l'historique `git blame`.
- **Décision : « cliquet »** :
  - les **nouveaux** fichiers sont toujours vérifiés par la CI ;
  - un fichier d'origine est formaté **quand on le modifie**, dans un commit à part, puis retiré de `.prettierignore` ;
  - la liste ne peut que rétrécir. Règle rappelée dans le fichier et dans le README.
- **Impact** : Faible.
- **Risque** : Élevé (tous les fichiers d'origine).
- **Effort** : M au total, réparti au fil des PR.
- **Priorité** : P3.
- **Statut** : Accepté (cliquet en place).
- **Mesure de suivi** : nombre de lignes dans la section cliquet de `.prettierignore`. Départ : 29 le 2026-11-27. 20 le 2026-11-29 (mission Performance), 10 le même jour (mission Translation). Objectif : 0.

### DEBT-11

**La plupart des sons ne jouent jamais : dossiers `ui/ui` et `mob/mob` doublés**

- **Emplacement** : `public/assets/sounds/ui/ui/` et `public/assets/sounds/mob/mob/`, alors que `src/utils/soundManager.js` et `gameData.jsx` attendent `sounds/ui/` et `sounds/mob/`. Jeu Memory : `BASE_ASSETS.audio.match` et `.mismatch` (`gameData.jsx`).
- **Problème** (*silent error*) : les fichiers ont été livrés dans des dossiers doublés (déjà le cas dans l'archive d'origine `CodeWashGame.tgz`). Aucun son d'interface, aucun son de monstre, et pas de son dans le jeu Memory : `match_success.wav` et `mismatch.wav` n'ont jamais existé. Aucune erreur n'est visible (voir DEBT-20).
- **Impact** : Élevé. Une grande partie du retour sonore du jeu est absente.
- **Risque** : Élevé. Systématique.
- **Effort** : S.
- **Priorité** : P1.
- **Statut** : Résolu (`fix/sound-paths`, commit `39a22b5`, mergé sur `main` le 2026-11-29) : 107 fichiers déplacés avec `git mv`, Memory branché sur `successful_hit.wav` et `fail.wav`. **Reste** : 3 monstres sans aucun son fourni (`creaking`, `warden`, `witch`), figés dans le test.
- **Preuve** : `src/__tests__/assets.test.js` › « chaque dossier de sons de monstre attendu par soundManager existe ».
- **Piste** : produire ou choisir des sons pour les 3 monstres restants, puis vider la liste du test.

### DEBT-12

**Code mort : constantes d'assets jamais utilisées et ancien menu**

- **Emplacement** :
  - `src/constants/assets.js` : jamais importé, ses 10 chemins pointent vers des fichiers absents ;
  - `src/constants/gameData.jsx`, `BASE_ASSETS.audio` : 8 entrées inutilisées, vers des fichiers absents ;
  - `src/components/drawers/MenuDrawer_old.jsx` : ancien menu de 231 lignes, jamais importé, 0 % de couverture, 78 lignes dupliquées avec `MenuDrawer.jsx`.
- **Problème** : ce code laisse croire que des assets ou des écrans existent. Il gonfle les mesures de duplication et brouille la lecture.
- **Impact** : Faible.
- **Risque** : Moyen. Un développeur peut modifier le mauvais fichier.
- **Effort** : S.
- **Priorité** : P3.
- **Statut** : Figé : les chemins morts sont listés dans `src/__tests__/assets.test.js` (`KNOWN_MISSING`, commentés `DEBT-12`).
- **Piste** : vérifier dans l'historique Git qu'aucun code ne les utilise, les supprimer, puis retirer les entrées de `KNOWN_MISSING`. En attendant, ne pas modifier `MenuDrawer_old.jsx`.

### DEBT-13

**`App.jsx` monolithique**

- **Emplacement** : `src/App.jsx` (1 492 lignes, 5 fonctions de complexité > 15, max 31).
- **Problème** (*god component*) : profils, progression, combats, thème, stockage, voix et plein écran vivent dans le même composant. Toute évolution le traverse.
- **Impact** : Élevé. Couplage fort, lecture difficile, conflits de merge fréquents.
- **Risque** : Élevé.
- **Effort** : XL (3 à 5 jours).
- **Priorité** : P1.
- **Statut** : Identifié.
- **Piste** : après DEBT-14 et DEBT-16, extraire des hooks (`useProfiles`, `useProgression`, `useVoice`) et des modules de domaine, un à la fois, chacun dans sa PR.

### DEBT-14

**Couverture de tests insuffisante**

- **Emplacement** : surtout `src/App.jsx` (34 %), `src/components/skills/SkillCard.jsx` (45 %), `src/utils/soundManager.js` (41 %).
- **Problème** : 0 % à la réception. Après les 59 tests de caractérisation, 50,03 % des lignes. Les combats et l'audio restent mal couverts, donc une régression peut passer inaperçue.
- **Impact** : Critique. Bloque les refactorings sûrs.
- **Risque** : Élevé.
- **Effort** : XL (2 à 4 jours).
- **Priorité** : P1.
- **Statut** : En cours. Seuils de couverture bloquants dans la CI (`ci/quality-gates`), à remonter à chaque progrès, jamais à baisser. Le 2026-11-29 : 389 tests, 63 % des lignes, seuils remontés à 62 / 57 / 58 / 62 (instructions / branches / fonctions / lignes).
- **Piste** : tests de caractérisation des combats `SkillCard`, puis d'`App.jsx` et de `soundManager`. Objectif : 80 %.

### DEBT-15

**CI limitée à install, lint et build**

- **Emplacement** : `.github/workflows/ci.yml`.
- **Problème** : ni tests, ni couverture, ni format, ni analyse statique. Rien n'empêche de merger une régression.
- **Impact** : Critique.
- **Risque** : Élevé.
- **Effort** : L.
- **Priorité** : P1.
- **Statut** : Résolu (`ci/quality-gates`, mergé sur `main` le 2026-11-29) : lint sans avertissement, Prettier, tests avec seuils de couverture, rapport de couverture sur les PR, `npm audit --omit=dev --audit-level=high`, CodeQL. À faire ensuite : ajouter le check `analyze` (CodeQL) au ruleset de `main`.
- **Piste** : voir le tableau « Quality gates » du README.

### DEBT-16

**Horloge, hasard et I/O non injectés**

- **Emplacement** : `src/App.jsx`, `src/utils/gameUtils.js`, `src/utils/achievementUtils.js`, `src/utils/soundManager.js`.
- **Problème** : `Date`, `Math.random`, `Audio`, `webkitSpeechRecognition` et `localStorage` sont appelés directement. Les tests doivent tout simuler globalement, ou ne peuvent pas tester certains cas.
- **Impact** : Élevé. Tests fragiles ou impossibles.
- **Risque** : Élevé.
- **Effort** : XL (2 à 3 jours).
- **Priorité** : P1.
- **Statut** : Identifié. Le module `src/utils/storage.js` (`fix/safe-storage`) est un premier adaptateur pour `localStorage`.
- **Piste** : petits adaptateurs (`clock`, `random`, `audio`, `speech`) passés en paramètre ou par contexte React, sans changer les contrats publics. Corrige aussi DEBT-06.

### DEBT-17

**1 302 lignes de styles embarqués**

- **Emplacement** : `src/components/ui/GlobalStyles.jsx`.
- **Problème** : tout le CSS du jeu est une chaîne dans un composant React. Pas de découpage, pas de vérification, pas de réutilisation avec Tailwind.
- **Impact** : Moyen. Maintenance visuelle difficile, risques de régressions de style.
- **Risque** : Élevé.
- **Effort** : XL (2 à 3 jours).
- **Priorité** : P2.
- **Statut** : Identifié.
- **Piste** : déplacer les styles dans des fichiers CSS par zone, importés par les composants concernés.

### DEBT-18

**Catalogue de contenus et d'assets en dur**

- **Emplacement** : `src/constants/gameData.jsx` (416 lignes).
- **Problème** : monstres, thèmes et chemins d'assets sont écrits à la main, thème par thème. Ajouter du contenu demande de recopier des blocs, d'où des erreurs comme DEBT-08.
- **Impact** : Moyen.
- **Risque** : Moyen.
- **Effort** : XL (1 à 2 jours).
- **Priorité** : P2.
- **Statut** : Identifié.
- **Piste** : décrire un thème par son identifiant et dériver les chemins (voir DEBT-08). Prérequis de la mission *Themes*.

### DEBT-19

**Timers, reconnaissance vocale et sons sans cycle de vie commun**

- **Emplacement** : `src/App.jsx` (13 `setTimeout` / `setInterval`, reconnaissance vocale l. 1000-1012), `src/components/skills/SkillCard.jsx` (12).
- **Problème** : chaque composant crée ses timers et ses écouteurs sans contrat commun de nettoyage. Un timer peut agir après la fin d'un combat ou après le démontage du composant.
- **Impact** : Élevé. Fuites, actions tardives, bugs difficiles à reproduire.
- **Risque** : Moyen.
- **Effort** : XL (1 à 2 jours).
- **Priorité** : P1.
- **Statut** : Identifié.
- **Piste** : hooks `useTimeout` / `useInterval` qui nettoient au démontage ; reconnaissance vocale arrêtée explicitement en sortie de combat.

### DEBT-20

**Erreurs audio avalées par `.catch(() => {})`**

- **Emplacement** : `src/utils/soundManager.js` (l. 127, 136, 185, 255, 269, 283) et `src/components/skills/SkillCard.jsx` (l. 230, 340, 376, 411).
- **Problème** (*silent error*) : quand un son ne peut pas être joué (fichier absent, lecture bloquée par le navigateur), l'erreur est ignorée. C'est ce qui a caché DEBT-11 pendant tout le développement d'origine.
- **Impact** : Moyen. Pannes audio invisibles.
- **Risque** : Moyen.
- **Effort** : M.
- **Priorité** : P2.
- **Statut** : Identifié.
- **Piste** : une seule fonction `playSafely(audio)` qui distingue le blocage normal du navigateur (`NotAllowedError`, à ignorer) des vraies erreurs (à journaliser, et à remonter dans le rapport de bug).

### DEBT-21

**Packaging Electron sans runbook**

- **Emplacement** : `electron/main.cjs`, section `build` de `package.json`, `.github/workflows/build-exe.yml`.
- **Problème** : aucune procédure écrite pour construire, tester et diagnostiquer l'exécutable Windows. Sous Linux, Electron s'arrête à cause du sandbox (contournement documenté dans le README). Le workflow `build-exe.yml` du projet d'origine est dans `CodeWashGame/CodeWashGame/.github/workflows/` : GitHub ne lit que le `.github/` de la racine, il **ne s'est donc jamais exécuté**.
- **Impact** : Moyen. Échecs difficiles à diagnostiquer, savoir détenu par une seule personne.
- **Risque** : Faible.
- **Effort** : M.
- **Priorité** : P2.
- **Statut** : En cours (`docs/handover`, mergé sur `main` le 2026-11-29) : `docs/RUNBOOK.md` décrit la construction, la liste de vérification après build et les pannes connues. Reste : déplacer `build-exe.yml` dans `.github/workflows/` à la racine (en adaptant les chemins) pour construire le `.exe` en CI.
- **Piste** : `RUNBOOK.md` avec la construction, la liste de vérification après build (démarrage, assets, sauvegarde, plein écran, micro) et les pannes connues.

### DEBT-22

**Le bouton Bug n'affiche qu'un message**

- **Emplacement** : `src/components/modals/BugReportModal.jsx` (19 lignes).
- **Problème** : le bouton du menu ouvre une fenêtre « Discovered a bug? Whoa... That sucks... », sans aucun moyen de signaler le bug.
- **Impact** : Moyen. Les bugs des joueurs ne remontent pas.
- **Risque** : Moyen.
- **Effort** : XL.
- **Priorité** : P1 (mission *Bug Reporting*).
- **Statut** : Résolu (`feature/bug-reporting`, mergé sur `main` le 2026-11-29) : formulaire, captures d'écran, fichiers de jeu, journaux d'erreurs, contact configurable, serveur de réception testé. Guide : `docs/BUG_REPORTING.md`.

### DEBT-23

**31 vulnérabilités signalées par `npm audit`**

- **Emplacement** : `package.json`, `package-lock.json`.
- **Problème** : 1 critique, 20 hautes, 9 modérées, 1 faible. **Toutes** viennent des dépendances de développement (outillage Electron et de build) : `npm audit --omit=dev` n'en trouve aucune dans ce qui est livré au joueur.
- **Impact** : Moyen. Risque pour les postes de développement et la chaîne de build, pas pour le joueur.
- **Risque** : Moyen.
- **Effort** : L.
- **Priorité** : P2.
- **Statut** : Identifié. La CI bloque toute vulnérabilité haute ou critique dans les dépendances livrées (`ci/quality-gates`).
- **Piste** : mettre à jour les paquets un par un, tests à l'appui. Ne jamais lancer `npm audit fix --force` à l'aveugle : il change des versions majeures (Electron, electron-builder).

### DEBT-24

**Double dossier `CodeWashGame/CodeWashGame`**

- **Emplacement** : racine du dépôt.
- **Problème** : le code est à deux niveaux de profondeur, hérité du livrable d'origine. Chemins lourds dans la CI, la documentation et les commandes.
- **Impact** : Faible.
- **Risque** : Élevé. Tout nouvel arrivant tombe dessus.
- **Effort** : M.
- **Priorité** : P2.
- **Statut** : Accepté pour l'instant : l'aplatir aujourd'hui casserait toutes les branches en cours et l'historique des chemins.
- **Piste** : aplatir une fois toutes les branches mergées, dans une PR dédiée, avec un ADR.

### DEBT-25

**Textes en dur dans les composants**

- **Emplacement** : `src/App.jsx`, `src/components/*`, `src/constants/*`.
- **Problème** : tous les textes affichés sont écrits en anglais directement dans le code. Impossible de changer de langue sans modifier chaque composant.
- **Impact** : Moyen. Bloque la mission *Translation*.
- **Risque** : Élevé.
- **Effort** : XL (2 jours).
- **Priorité** : P1.
- **Statut** : Résolu pour l'interface (`feature/translation`, mergé sur `main` le 2026-11-29). Guide : `docs/HOW_TO_ADD_A_LANGUAGE.md`, décisions : ADR 0003.
  - 288 textes dans `src/i18n/locales/en.json`, traduits en français (`fr.json`) ; langues découvertes automatiquement ;
  - bouton de langue dans le menu principal, choix mémorisé ;
  - textes retirés des constantes (succès, compétences, effets de bordure) : les fichiers de langue sont la seule source ;
  - tests : clés identiques dans chaque langue, paramètres identiques, chaque clé utilisée existe.
- **Reste, volontairement en anglais** : noms des monstres (aussi clés d'assets), mots à lire et à épeler (contenu pédagogique, reconnaissance vocale `en-US`), questions du quiz (Open Trivia DB), e-mail technique du rapport de bug.

### DEBT-26

**Branding et assets Minecraft en dur**

- **Emplacement** : `src/constants/gameData.jsx`, `public/assets/`.
- **Problème** : des noms, des images et des sons propres à Minecraft sont utilisés en dehors du thème Minecraft. Changer de thème ne change pas tout le jeu.
- **Impact** : Moyen. Thèmes incohérents.
- **Risque** : Élevé.
- **Effort** : XL (2 à 3 jours).
- **Priorité** : P2.
- **Statut** : Identifié.
- **Piste** : noms neutres dans le code, éléments propres à un thème déplacés dans la configuration du thème (mission *Themes*).

### DEBT-27

**Assets très lourds : démarrage lent**

- **Emplacement** : `public/assets/` (242 Mo, dont 191 Mo de musique WAV dans `sounds/bgm/`, 16 fichiers > 1 Mo).
- **Problème** : pas de compression ni de chargement différé, et aucun écran de chargement. Au lancement, le joueur ne sait pas si le jeu démarre.
- **Impact** : Élevé. Mauvaise première impression.
- **Risque** : Élevé.
- **Effort** : XL (2 jours).
- **Priorité** : P1 (mission *Performance*).
- **Statut** : Résolu (`feature/performance`, mergé sur `main` le 2026-11-29), avec le reste ci-dessous. Mesures complètes dans `docs/PERFORMANCE.md`, décisions dans l'ADR 0002 :
  - musique WAV → MP3 (191 → 18 Mo), GIF → WebP sans perte (35 → 21 Mo) : `dist/` passe de 243 à 56 Mo, décompression du `.exe` estimée de 4,9 à 2,0 s ;
  - écran de chargement avec pourcentage, visible en 34 ms au lieu de 396 ms d'écran vide ;
  - fenêtre Electron montrée au premier affichage, police livrée avec le jeu ;
  - animations du tiroir fermé en pause : −35 % de calcul de styles au repos.
- **Reste** : 107 bruitages en WAV (9,9 Mo) ; `book.webp` (8 Mo) qu'un WebP avec perte réduirait après validation visuelle ; cible `portable` qui se décompresse à chaque lancement (passer à `nsis` est une décision du client) ; auras visibles (DEBT-33).

### DEBT-28

**Version de Node non alignée**

- **Emplacement** : README, `.github/workflows/ci.yml`, `.nvmrc`, `package.json` (`engines`).
- **Problème** : au démarrage du projet, la version de Node n'était fixée nulle part de façon cohérente. Un build peut marcher en local et échouer en CI.
- **Impact** : Faible.
- **Risque** : Moyen.
- **Effort** : M.
- **Priorité** : P2.
- **Statut** : Résolu (`1a4de0d`, PR #9) : `.nvmrc` = 22, CI = 22, `engines` = `>=20.19`, README aligné. Vérifié sur `main` le 2026-11-29.

### DEBT-29

**Dépendances et données de compatibilité périmées**

- **Emplacement** : `package.json`.
- **Problème** : `browserslist` / `caniuse-lite` et `baseline-browser-mapping` signalent des données de plus de deux mois ; plusieurs paquets sont dépréciés (`glob`…).
- **Impact** : Faible. Avertissements à l'installation, sans effet sur le jeu.
- **Risque** : Moyen.
- **Effort** : M.
- **Priorité** : P3.
- **Statut** : Identifié.
- **Piste** : `npx update-browserslist-db@latest`, puis mises à jour une par une, en même temps que DEBT-23.

### DEBT-30

**Dossier `coverage/` ni ignoré par Git ni par le lint**

- **Emplacement** : `.gitignore`, `eslint.config.js`.
- **Problème** : le rapport généré par les tests peut être analysé par ESLint et commité par erreur, ce qui fausse les mesures. Les 2 avertissements de lint relevés le 2026-11-29 venaient d'un dossier `coverage/` laissé par une ancienne version des tests.
- **Impact** : Faible.
- **Risque** : Élevé.
- **Effort** : S.
- **Priorité** : P2.
- **Statut** : Résolu : `coverage/` est dans `.gitignore` (`bac3135`) et dans les exclusions d'ESLint (`db8ba77`). Vérifié sur `main` le 2026-11-29.

### DEBT-31

**`SkillCard` de complexité 107**

- **Emplacement** : `src/components/skills/SkillCard.jsx:65` (composant entier, 778 lignes).
- **Problème** (*god component*) : les six mini-jeux, les sons, les timers et l'affichage sont dans une seule fonction de complexité 107. Point chaud n° 1 du code.
- **Impact** : Élevé. Quasi intestable, très fragile.
- **Risque** : Élevé.
- **Effort** : XL (3 à 4 jours).
- **Priorité** : P1.
- **Statut** : Identifié.
- **Piste** : un composant par mini-jeu derrière une interface commune. C'est aussi ce qui simplifierait l'ajout d'un nouveau jeu (mission *New game+*).

### DEBT-32

**Bloc de 25 lignes dupliqué dans `CosmeticsDrawer`**

- **Emplacement** : `src/components/drawers/CosmeticsDrawer.jsx`, l. 152 et l. 259 (fonction de complexité 21).
- **Problème** (*duplication*) : le même bloc est copié deux fois. Un correctif doit être appliqué aux deux endroits.
- **Impact** : Faible.
- **Risque** : Moyen.
- **Effort** : M.
- **Priorité** : P2.
- **Statut** : Identifié.
- **Piste** : extraire un petit composant commun, après un test de caractérisation de l'affichage.

### DEBT-33

**Auras des monstres animées en `box-shadow`**

- **Emplacement** : `src/components/ui/GlobalStyles.jsx`, animations `aura-frost-cycle`, `aura-plasma-cycle`, `aura-lava-cycle`, `aura-nature-cycle`, `aura-gradient-cycle`, `aura-pulse-spiky`.
- **Problème** : les auras visibles autour des monstres du menu font varier la couleur de `box-shadow` en boucle. Le navigateur recalcule les styles et redessine ces ombres à chaque image, sur le thread principal. C'est le principal coût restant du menu au repos (≈ 270 ms de calcul de styles sur 5 s avec un processeur ralenti ×4).
- **Impact** : Moyen. Menu moins fluide sur les ordinateurs lents.
- **Risque** : Élevé. Les auras sont affichées en permanence.
- **Effort** : L.
- **Priorité** : P3.
- **Statut** : Identifié pendant la mission Performance (2026-11-29).
- **Piste** : dessiner chaque aura une fois (dégradé ou image) et n'animer que son `opacity` ou sa rotation (`transform`), que le navigateur calcule sur la carte graphique. Mesurer avec `npm run perf:measure`.

### DEBT-34

**Un refus du micro compte comme une mauvaise lecture**

- **Emplacement** : `src/components/skills/SkillCard.jsx`, effet qui détecte une mauvaise réponse en lecture (il compare `spokenText` à la réponse attendue).
- **Problème** : `App.jsx` met dans `spokenText` à la fois le texte reconnu et des états du micro (`'Listening...'`, `'Mic Off'`, `'Mic permission denied'`, `'Mic not available'`). L'effet n'exclut que les deux premiers : si le micro est refusé ou absent, le message d'état est traité comme une réponse prononcée, donc comme une mauvaise lecture (retour visuel d'erreur).
- **Impact** : Faible. Retour d'erreur trompeur quand le micro ne marche pas.
- **Risque** : Faible. Seulement sans micro ou sans autorisation.
- **Effort** : S.
- **Priorité** : P3.
- **Statut** : Identifié pendant la mission Translation (2026-11-29). Non corrigé : il faut d'abord un test de caractérisation de cet effet.
- **Piste** : séparer l'état du micro (`micStatus`) du texte reconnu (`spokenText`), au lieu de mélanger les deux dans la même variable.

---

## 5. Historique

| Date | Changement |
|---|---|
| 2026-11-25 | Création du registre. DEBT-01 à DEBT-06 relevés pendant l'écriture des tests de caractérisation (branche `test/characterization`). |
| 2026-11-25 | Ajout de DEBT-07 (assets cassés sous un sous-chemin), signalé en test manuel. |
| 2026-11-25 | Ajout de DEBT-08 (fond du thème Spy), signalé en test manuel, et DEBT-09 (fichiers de thème manquants), trouvé en l'analysant. |
| 2026-11-27 | Ajout de DEBT-10 (exception Prettier pour le code d'origine), introduite avec les quality gates de la CI (branche `ci/quality-gates`). |
| 2026-11-27 | DEBT-11 (sons dans des dossiers doublés) et DEBT-12 (code mort) trouvés par le test des assets. Ils n'étaient jusqu'ici décrits que dans les commentaires du test. |
| 2026-11-29 | Second registre ajouté sur `main` (commit `29e1bc3`, `DET-001` à `DET-023`) : carte du code, métriques avec couverture, matrice des risques, plan par phases. |
| 2026-11-29 | **Fusion des deux registres** dans ce fichier : numérotation `DEBT-xx` conservée, DEBT-13 à DEBT-32 ajoutés, statuts mis à jour selon les PR en attente. |
| 2026-11-29 | Mission Performance (`feature/performance`) : DEBT-27 en cours, DEBT-33 ajoutée. Cliquet Prettier : 7 fichiers formatés en le modifiant (29 → 20, voir DEBT-10). |
| 2026-11-29 | Mission Translation (`feature/translation`) : DEBT-25 en cours, DEBT-34 ajoutée. Cliquet Prettier : 10 fichiers de plus (20 → 10). |
| 2026-11-29 | Toutes les branches mergées sur `main` (CI verte) et reportées sur le dépôt Epitech : DEBT-01, 02, 03, 08, 11, 15, 22, 25, 27 passent à `Résolu`. Restent en cours : DEBT-14 (couverture 63 %, objectif 80 %) et DEBT-21 (workflow `.exe`). |

---

## 6. Correspondance avec les anciens identifiants `DET-xxx`

| Ancien | Nouveau | | Ancien | Nouveau |
|---|---|---|---|---|
| DET-001 | DEBT-13 | | DET-013 | DEBT-23 |
| DET-002 | DEBT-14 | | DET-014 | DEBT-24 |
| DET-003 | DEBT-15 | | DET-015 | DEBT-25 |
| DET-004 | DEBT-16 | | DET-016 | DEBT-26 |
| DET-005 | DEBT-01, 02, 04 (même problème) | | DET-017 | DEBT-27 |
| DET-006 | DEBT-12 (code mort) | | DET-018 | DEBT-28 |
| DET-007 | DEBT-17 | | DET-019 | DEBT-29 |
| DET-008 | DEBT-18 | | DET-020 | DEBT-30 |
| DET-009 | DEBT-19 | | DET-021 | DEBT-03 (même problème) |
| DET-010 | DEBT-20 | | DET-022 | DEBT-31 |
| DET-011 | DEBT-21 | | DET-023 | DEBT-32 |
| DET-012 | DEBT-22 | | | |

---

## 7. Règles de gouvernance

- Toute dette découverte ou introduite reçoit un nouvel identifiant `DEBT-xx`, à la suite du dernier.
- Toute PR de refactoring ou de correction cite son identifiant dans le titre ou la description, et
  met à jour le statut ici.
- Une dette `Acceptée` garde sa justification et une date de revue.
- Aucun seuil de qualité (couverture, lint, format) ne peut être baissé sans l'écrire dans DEBT-14 ou
  DEBT-15.
- Les mesures de progrès reprennent les commandes de la section 2.1.
- Limite connue : la protection de `main` est configurée sur le dépôt miroir (ruleset), pas sur le
  dépôt de l'école, faute de droits administrateur.
