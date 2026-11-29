# Level Up RPG

Jeu éducatif de type RPG où l'on affronte des monstres en réalisant de petites
activités de **lecture, calcul, orthographe, motifs et mémoire**. La même
interface React est distribuée comme **application web** et comme **application
Electron** (exécutable Windows portable).

> Projet Code Wash : héritage « vibe-codé » en cours de stabilisation
> (tests, CI, registre de dette, refactoring).

## Sommaire

- [Démarrage rapide](#démarrage-rapide)
- [Scripts disponibles](#scripts-disponibles)
- [Utilisation](#utilisation)
- [Architecture](#architecture)
- [Qualité et tests](#qualité-et-tests)
- [Contribuer](#contribuer)
- [Documentation](#documentation)
- [Build Electron](#build-electron)
- [Dépannage](#dépannage)
- [Limites connues](#limites-connues)

## Démarrage rapide

### Prérequis

| Outil | Version | Remarque |
|---|---|---|
| Node.js | 22 (voir `.nvmrc`) | npm est fourni avec Node |
| Navigateur | Chrome, Edge ou Chromium | Requis pour la reconnaissance vocale |
| Système | Linux, macOS ou Windows | Mode web. L'`.exe` se construit sous Windows (ou Wine) |

### Installation et lancement

Le projet se trouve dans `CodeWashGame/CodeWashGame` :

```bash
git clone <url-du-depot>
cd <dossier-du-depot>
nvm use                     # optionnel : aligne Node sur .nvmrc
cd CodeWashGame/CodeWashGame
npm ci
npm run dev
```

Vite affiche l'adresse du serveur, normalement <http://localhost:5173>.

### Vérifier que tout fonctionne

```bash
npm test
npm run lint
npm run build
npm run preview
```

Le build est généré dans `dist/`. `npm run preview` le sert localement.

## Scripts disponibles

Toutes les commandes se lancent depuis `CodeWashGame/CodeWashGame`.

| Commande | Fonction |
|---|---|
| `npm run dev` | Serveur de développement Vite |
| `npm run build` | Bundle web de production dans `dist/` |
| `npm run preview` | Prévisualise le build |
| `npm test` | Lance les tests Vitest **avec** le rapport de couverture |
| `npm run lint` | Analyse ESLint |
| `npm run electron:dev` | Build puis lance Electron |
| `npm run electron:build` | Paquet Electron Windows portable dans `release/` |

## Utilisation

1. Ouvrir la page ou lancer l'exécutable Electron.
2. Choisir ou créer un profil (3 profils indépendants).
3. Sélectionner une carte de compétence.
4. Répondre aux défis pour infliger des dégâts au monstre.
5. Gagner de l'expérience, monter de niveau, débloquer des succès.
6. Utiliser les tiroirs pour les profils, les options et les cosmétiques.

Les données sont enregistrées dans le `localStorage` du navigateur ou du profil
Electron actif. Elles ne sont pas synchronisées.

### Compétences

| Compétence | Principe |
|---|---|
| Lecture | Lire à voix haute le mot affiché (micro, Web Speech API) |
| Calcul | Résoudre des opérations de difficulté progressive |
| Écriture | Écrire ou épeler des mots |
| Rangement | Organiser des objets |
| Mémoire | Retrouver des paires de cartes |
| Motifs | Reproduire une séquence |

### Microphone

La compétence Lecture utilise l'API Web Speech. Elle dépend des autorisations
du navigateur et du système. Voir
[MICROPHONE_FEATURE.md](CodeWashGame/CodeWashGame/docs/MICROPHONE_FEATURE.md).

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

| Dossier / fichier | Rôle |
|---|---|
| `src/main.jsx` | Monte le composant racine |
| `src/App.jsx` | État principal, progression, profils, combats, thème, stockage, voix |
| `src/components/` | Cartes de jeu, menus, modales, profil |
| `src/constants/` | Données des monstres, compétences, succès, assets |
| `src/utils/` | Calculs de jeu, succès, sons, affichage |
| `electron/main.cjs` | Fenêtre Electron sans intégration Node dans le renderer |
| `public/` | Images et sons |

Les entrées/sorties (stockage, audio, micro, plein écran, temps, hasard) sont
aujourd'hui mélangées à la logique. Toute fonction qui les utilise doit être
rendue injectable avant un refactoring en profondeur (voir DET-004 dans le
registre de dette).

## Qualité et tests

```bash
npm test        # tests Vitest + couverture (v8)
npm run lint
npm run build
```

- **59 tests de caractérisation** qui figent le comportement actuel :
  utilitaires de jeu, succès, persistance `localStorage`.
- **Couverture de départ : 50 % des lignes.** Détails, complexité et
  duplication dans le [registre de dette](CodeWashGame/CodeWashGame/docs/DEBT.md).
- **CI** (`.github/workflows/ci.yml`) : installation, lint et build sur chaque
  pull request et chaque push vers `main`. Tests, couverture avec seuils,
  Prettier et analyse statique restent à ajouter (DET-003).
- `main` est protégé sur le dépôt miroir : pull request obligatoire, une
  approbation, pas de force push.

## Contribuer

1. Partir de `main` à jour : `git checkout main && git pull`.
2. Créer une branche par tâche : `git checkout -b type/description`
   (`feat/`, `fix/`, `docs/`, `test/`, `refactor/`, `ci/`).
3. Faire des commits petits, une intention chacun : `type: description`.
4. Avant de pousser : `npm test`, `npm run lint`, `npm run build`.
5. Ouvrir une pull request vers `main` avec `Closes #N` (issue) et, pour un
   refactoring, l'identifiant `DET-xxx` traité.
6. Attendre la CI verte et l'approbation de l'autre membre, puis fusionner.

Règles :

- Pas de refactoring sans tests de caractérisation.
- Ne pas modifier le format de sauvegarde sans migration.
- Ne pas modifier `MenuDrawer_old.jsx` : ancien prototype, suppression prévue
  (DET-006).
- Toute nouvelle dette est ajoutée au registre.

## Documentation

| Document | Contenu |
|---|---|
| [DEBT.md](CodeWashGame/CodeWashGame/docs/DEBT.md) | Registre de dette, métriques, risques, plan d'attaque |
| [adr/](CodeWashGame/CodeWashGame/docs/adr/README.md) | Décisions d'architecture |
| [MICROPHONE_FEATURE.md](CodeWashGame/CodeWashGame/docs/MICROPHONE_FEATURE.md) | Fonctionnement du micro |

Prévus : CHANGELOG, RUNBOOK, ARCHITECTURE, guides des fonctionnalités.

## Build Electron

```bash
npm run electron:dev     # build puis lance Electron
npm run electron:build   # produit release/LevelUpRPG-Portable.exe (Windows x64)
```

Après chaque modification Electron ou Vite, vérifier :

1. L'application démarre.
2. Les assets relatifs se chargent sans erreur.
3. La sauvegarde persiste après redémarrage.
4. Le plein écran fonctionne.
5. Le micro demande bien la permission.

## Dépannage

**`npm ci` échoue**

```bash
node --version      # doit être 22
rm -rf node_modules
npm ci
```

**Assets absents dans Electron** : relancer `npm run build`, vérifier que
`base: './'` est conservé dans `vite.config.js` et que `electron/main.cjs`
charge `dist/index.html`.

**Le micro ne fonctionne pas** : autoriser le micro dans le navigateur et le
système, utiliser Chrome ou Edge, vérifier l'entrée audio.

**Une sauvegarde semble corrompue** : les sauvegardes sont des JSON stockés
sous des clés `localStorage` commençant par `heroSkills_`. Copier leur contenu
depuis les outils de développement du navigateur avant toute suppression.

## Limites connues

- 31 vulnérabilités signalées par `npm audit` (DET-013). Ne pas lancer
  `npm audit fix --force` sans tests.
- Démarrage lent : environ 242 Mo d'assets (DET-017).
- Textes en dur, pas de traduction possible en l'état (DET-015).
- `App.jsx` (1492 lignes) et `SkillCard.jsx` (complexité 107) sont les points
  chauds du refactoring (DET-001, DET-022).
- Protection de `main` configurée sur le dépôt miroir seulement, faute de
  droits administrateur sur le dépôt de l'école.

La liste complète est dans le registre de dette.