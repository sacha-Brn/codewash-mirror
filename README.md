# Level Up RPG — Code Wash

Jeu éducatif (lecture, calcul, orthographe, rangement, mémoire, logique) façon RPG,
reçu entièrement « vibe-codé » et en cours de nettoyage selon le protocole Code Wash Inc.

- **Stack** : React 19 · Vite 7 (`rolldown-vite`) · Tailwind CSS 4 · Electron 39
- **Cible d'origine** : exécutable Windows portable (`.exe`), mais le jeu tourne aussi
  dans un navigateur Chromium et sous Linux (voir plus bas).
- **Code source** : [`CodeWashGame/CodeWashGame/`](CodeWashGame/CodeWashGame/)
  (double imbrication héritée du livrable d'origine, conservée volontairement pour
  l'instant — voir `docs/DEBT.md`, DEBT-24).

## Sommaire

- [Démarrage rapide](#démarrage-rapide--5-minutes)
- [Utilisation](#utilisation)
- [Structure du dépôt](#structure-du-dépôt)
- [Architecture](#architecture)
- [Contribuer](#contribuer)
- [Documentation](#documentation)
- [Dépannage](#dépannage)
- [Limites connues](#limites-connues)

---

## Démarrage rapide (≈ 5 minutes)

### Prérequis

| Outil | Version | Vérifier |
|-------|---------|----------|
| Node.js | **≥ 20.19** (22 recommandé, celle de la CI) | `node -v` |
| npm | ≥ 10 | `npm -v` |
| Git | n'importe laquelle récente | `git --version` |

Avec [nvm](https://github.com/nvm-sh/nvm) : `nvm use` à la racine lit le fichier `.nvmrc`.

> Le navigateur doit être basé sur Chromium (Chrome, Edge, Brave…) : la carte
> « Reading » utilise `webkitSpeechRecognition`, absent de Firefox.

### Installation

```bash
git clone git@github.com:EpitechBachelorPromo2028/B-ING-300-LIL-3-1-codewash-7.git
cd B-ING-300-LIL-3-1-codewash-7/CodeWashGame/CodeWashGame
npm ci            # installe exactement les versions du package-lock.json
```

### Lancer le jeu

| Objectif | Commande (depuis `CodeWashGame/CodeWashGame/`) | Résultat |
|----------|-----------------------------------------------|----------|
| Développement (rechargement à chaud) | `npm run dev` | http://localhost:5173 |
| Build web de production | `npm run build` | dossier `dist/` |
| Prévisualiser le build web | `npm run preview` | http://localhost:4173 |
| Application de bureau (Electron) | `npm run electron:dev` | build + fenêtre 1280×720 |
| Exécutable Windows portable | `npm run electron:build` | `release/LevelUpRPG-Portable.exe` |
| Lint | `npm run lint` | ESLint, 0 erreur et 0 avertissement attendus |
| Formater le code | `npm run format` | réécrit les fichiers avec Prettier |
| Vérifier le format | `npm run format:check` | échoue si un fichier n'est pas formaté |
| Tests | `npm test` | tous les tests Vitest, une fois |
| Tests + couverture | `npm run test:coverage` | tableau dans le terminal + `coverage/index.html` |
| Tests en continu | `npx vitest` | relance les tests à chaque sauvegarde |
| Mesurer le démarrage et la fluidité | `npm run perf:measure` (après `npm run preview`) | voir `docs/PERFORMANCE.md` |
| Serveur de réception des rapports de bug | `npm run bug-report-server` | http://localhost:8787/bug-reports |

### Spécificités par système

**Windows** — tout fonctionne nativement, y compris `npm run electron:build`.

**Linux (Ubuntu ≥ 23.10)** — Electron s'arrête avec :

```
FATAL: The SUID sandbox helper binary was found, but is not configured correctly…
```

AppArmor bloque le sandbox Chromium pour les utilisateurs non privilégiés. Deux solutions :

```bash
# Option A — développement local uniquement (désactive le sandbox Chromium)
npm run electron:dev -- --no-sandbox

# Option B — réparer le binaire sandbox (à refaire après chaque `npm ci`)
sudo chown root:root node_modules/electron/dist/chrome-sandbox
sudo chmod 4755 node_modules/electron/dist/chrome-sandbox
```

**Construire le `.exe` depuis Linux/macOS** — `electron-builder` a besoin de Wine pour
la cible Windows. Le plus simple est de passer par une machine Windows ou par la CI.

### Messages sans gravité pendant l'installation ou le build

- `npm warn deprecated glob@…` et `31 vulnerabilities` : ils viennent des **dépendances de
  développement** (outillage Electron). `npm audit --omit=dev` ne remonte **0 vulnérabilité**
  dans ce qui est livré au joueur. Suivi dans `docs/DEBT.md`.
- `baseline-browser-mapping … over two months old` / `caniuse-lite is … old` :
  données de compatibilité navigateur périmées, sans effet sur le jeu.

---

## Utilisation

1. Ouvrir la page ou lancer l'exécutable Electron.
2. Choisir ou créer un profil (3 profils indépendants).
3. Sélectionner une carte de compétence.
4. Répondre aux défis pour infliger des dégâts au monstre.
5. Gagner de l'expérience, monter de niveau, débloquer des succès.
6. Utiliser les tiroirs pour les profils, les options et les cosmétiques.
7. Changer de langue avec le bouton 文A, sous le bouton des réglages (anglais, français).

| Compétence | Principe |
|---|---|
| Lecture | Lire à voix haute le mot affiché (micro, Web Speech API) |
| Calcul | Résoudre des opérations de difficulté progressive |
| Écriture | Écrire ou épeler des mots |
| Rangement | Organiser des objets |
| Mémoire | Retrouver des paires de cartes |
| Motifs | Reproduire une séquence |

La compétence Lecture dépend des autorisations micro du navigateur et du système. Voir
[`MICROPHONE_FEATURE.md`](CodeWashGame/CodeWashGame/docs/MICROPHONE_FEATURE.md).

---

## Structure du dépôt

```
.
├── .github/workflows/ci.yml      # CI : lint, format, tests + couverture, build, audit
├── .github/workflows/codeql.yml  # analyse de sécurité CodeQL
├── docs/
│   ├── DEBT.md                   # registre de dette technique
│   └── adr/                      # décisions d'architecture (ADR)
├── README.md                     # ce fichier
└── CodeWashGame/CodeWashGame/
    ├── electron/main.cjs         # processus principal Electron (fenêtre, raccourcis)
    ├── public/assets/            # images, WebP animés, sons, thèmes (~55 Mo)
    ├── src/
    │   ├── App.jsx               # composant racine (≈1 500 lignes : état + logique + UI)
    │   ├── components/           # drawers, modals, skills (mini-jeux), ui
    │   ├── constants/            # données de jeu, succès, chemins d'assets
    │   ├── utils/                # logique de jeu, succès, son
    │   ├── test/setup.js         # configuration commune des tests
    │   └── **/__tests__/         # tests, à côté du code testé
    └── docs/MICROPHONE_FEATURE.md
```

## Fonctionnalités et guides

| Fonctionnalité | Guide |
|---|---|
| Signaler un bug (bouton **Bug** du menu) : configuration du contact, réception, tests | [`docs/BUG_REPORTING.md`](docs/BUG_REPORTING.md) |
| Quiz de culture générale (bouton cerveau) : jouer, architecture, ajouter un mini-jeu | [`docs/TRIVIA.md`](docs/TRIVIA.md) |
| Changer de langue (bouton 文A), ajouter une langue | [`docs/HOW_TO_ADD_A_LANGUAGE.md`](docs/HOW_TO_ADD_A_LANGUAGE.md) |
| Écran de chargement, démarrage et fluidité | [`docs/PERFORMANCE.md`](docs/PERFORMANCE.md) |

## Où sont les données du joueur ?

La progression est stockée dans le `localStorage` du navigateur / de la fenêtre Electron.
Pour repartir de zéro : bouton de réinitialisation du jeu, ou DevTools →
Application → Local Storage → supprimer les clés.

## Architecture

```mermaid
flowchart TD
    Entry[src/main.jsx] --> App[src/App.jsx]
    App --> Skill[components/skills/SkillCard.jsx]
    App --> Drawers[components/drawers/*]
    App --> Modals[components/modals/*]
    App --> Profile[components/profile/*]
    App --> GameUtils[utils/gameUtils.js]
    App --> AchievementUtils[utils/achievementUtils.js]
    App --> Sound[utils/soundManager.js]
    GameUtils --> Data[constants/gameData.jsx]
    AchievementUtils --> Achievements[constants/achievements.js]
    App --> Storage[(localStorage)]
    Skill --> Audio[(Audio API)]
    App --> Speech[(Web Speech API)]
    App --> Fullscreen[(Fullscreen API)]
    Electron[electron/main.cjs] --> Dist[dist/index.html]
    Vite[vite.config.js] --> Dist
```

Les entrées/sorties (stockage, audio, micro, plein écran, temps, hasard) sont aujourd'hui
mélangées à la logique. Toute fonction qui les utilise doit être rendue injectable avant un
refactoring en profondeur (DEBT-16). Carte détaillée du code : section 1 de `docs/DEBT.md`.

## Contribuer

### Règles
- `main` est protégée : on passe toujours par une branche et une **PR relue par l'autre membre**.
  On ne pousse jamais directement sur `main`.
- On part de `main` à jour : `git checkout main && git pull`.
- Une branche et une PR par intention. Pas de merge si la CI est rouge.
- Messages de commit : `[+]Add/…` (ajout), `[*]Fix/…` (correction ou modification), `[-]Remove/…` (suppression).
- Chaque refactoring ou correction référence l'entrée du registre de dette (`DEBT-xx` dans `docs/DEBT.md`)
  et met à jour son statut.
- **Pas de refactoring sans test** : on fige d'abord le comportement actuel par un test de
  caractérisation, on corrige ensuite dans une PR séparée.
- Pas de changement du format de sauvegarde sans migration.
- Tout nouveau code est couvert à 100 % par des tests, et au moins 80 % du code modifié.
- Aucun texte affiché en dur : `t('clé')` et une entrée dans chaque fichier de langue
  (`docs/HOW_TO_ADD_A_LANGUAGE.md`).

### Avant de pousser
```bash
npm run lint && npm run format:check && npm run test:coverage && npm run build
```
C'est exactement ce que lance la CI.

### Quality gates (CI)
| Contrôle | Bloque si… | Où le régler |
|---|---|---|
| ESLint | une erreur ou un avertissement | `eslint.config.js` |
| Prettier | un fichier non formaté (hors liste de `.prettierignore`) | `.prettierrc.json` |
| Tests | un test échoue | `src/**/__tests__/` |
| Couverture | instructions < 62 %, branches < 57 %, fonctions < 58 %, lignes < 62 % | `vite.config.js` → `coverage.thresholds` |
| Build | la compilation échoue | `vite.config.js` |
| Audit | vulnérabilité ≥ *high* dans les dépendances livrées | — |
| CodeQL | alerte de sécurité (onglet Security) | `.github/workflows/codeql.yml` |

Les seuils de couverture ne se **baissent jamais** ; on les remonte quand la couverture progresse.
Toute exception à un contrôle est une dette et doit être notée dans `docs/DEBT.md`.

### Fichiers d'origine non formatés (cliquet Prettier)
Les fichiers listés en bas de `CodeWashGame/CodeWashGame/.prettierignore` datent du projet reçu et
ne sont pas encore formatés. **Quand tu modifies l'un d'eux** : `npm run format`, puis retire sa ligne de
`.prettierignore`, dans un commit à part. Les nouveaux fichiers sont toujours vérifiés.

## Documentation

| Document | Contenu |
|---|---|
| [`CHANGELOG.md`](CHANGELOG.md) | Ce qui a changé depuis le projet reçu |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Modules, démarrage, données sauvegardées, « où modifier quoi » |
| [`docs/RUNBOOK.md`](docs/RUNBOOK.md) | Livrer (web, `.exe`), vérifier après un build, pannes connues, récupérer une sauvegarde |
| [`docs/DEBT.md`](docs/DEBT.md) | Registre de dette : carte du code, métriques, matrice des risques, plan d'attaque |
| [`docs/adr/`](docs/adr/README.md) | Décisions d'architecture (ADR) |
| [`docs/PERFORMANCE.md`](docs/PERFORMANCE.md) | Démarrage et fluidité : mesures avant / après, règles pour les assets et les animations |
| [`docs/HOW_TO_ADD_A_LANGUAGE.md`](docs/HOW_TO_ADD_A_LANGUAGE.md) | Traduction : ajouter une langue (sans code), ajouter un texte, ce qui reste en anglais |
| [`MICROPHONE_FEATURE.md`](CodeWashGame/CodeWashGame/docs/MICROPHONE_FEATURE.md) | Fonctionnement du micro (document d'origine) |

## Dépannage

**`npm ci` échoue** : vérifier la version de Node (`node -v`, 22 attendu), puis
`rm -rf node_modules && npm ci`.

**Assets absents dans Electron** : relancer `npm run build`, vérifier que `base: './'` est conservé
dans `vite.config.js` et que `electron/main.cjs` charge `dist/index.html`.

**Images ou sons absents en mode web** : ouvrir le jeu à la racine (`http://localhost:5173/`),
pas sous un sous-chemin (DEBT-07).

**Le micro ne fonctionne pas** : autoriser le micro dans le navigateur et le système, utiliser
Chrome ou Edge, vérifier l'entrée audio.

**Une sauvegarde semble corrompue** : les sauvegardes sont des JSON stockés sous des clés
`localStorage` commençant par `heroSkills_`. Copier leur contenu depuis les outils de développement
avant toute suppression.

## Limites connues

- Le `.exe` portable se décompresse à chaque lancement (≈ 2 s estimées pour 56 Mo d'assets) ;
  les auras animées des monstres restent coûteuses sur un PC lent (DEBT-27, DEBT-33).
- Interface en anglais et en français ; noms des monstres, mots à lire et à épeler, et questions du
  quiz restent en anglais (DEBT-25).
- `App.jsx` (1 492 lignes) et `SkillCard.jsx` (complexité 107) sont les points chauds du
  refactoring (DEBT-13, DEBT-31).
- 31 vulnérabilités `npm audit`, toutes dans l'outillage de développement (DEBT-23). Ne pas lancer
  `npm audit fix --force` sans tests.
- Protection de `main` configurée sur le dépôt miroir seulement, faute de droits administrateur sur
  le dépôt de l'école.

La liste complète est dans le [registre de dette](docs/DEBT.md).
