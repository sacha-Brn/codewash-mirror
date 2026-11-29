# Runbook : exploiter, livrer, dépanner

Procédures pour l'équipe qui reprend le jeu. Toutes les commandes se lancent depuis
`CodeWashGame/CodeWashGame/`, avec Node 22 (`nvm use` à la racine du dépôt).

---

## 1. Vérifier que tout va bien

```bash
npm ci
npm run lint && npm run format:check && npm run test:coverage && npm run build
```

C'est exactement ce que lance la CI (`.github/workflows/ci.yml`). Si tout passe en local, la PR doit
passer.

## 2. Livrer une nouvelle version

### Version web

```bash
npm run build          # produit dist/
npm run preview        # vérifier sur http://localhost:4173
```

Copier `dist/` sur le serveur web. Servir le jeu **à la racine** d'un domaine (DEBT-07 : sous un
sous-chemin, images et sons ne se chargent pas).

### Exécutable Windows portable

```bash
npm run electron:build   # produit release/LevelUpRPG-Portable.exe
```

- À lancer **sous Windows** (sous Linux ou macOS, electron-builder demande Wine).
- Le workflow `CodeWashGame/CodeWashGame/.github/workflows/build-exe.yml` du projet d'origine
  **ne s'exécute pas** : GitHub ne lit que le dossier `.github/` à la racine du dépôt (DEBT-21).
- Le `.exe` portable se décompresse à chaque lancement : garder `public/assets/` léger
  (`docs/PERFORMANCE.md` § 6).

**Liste de vérification après chaque build** (en jouant, environ 5 minutes) :

1. La fenêtre s'ouvre directement sur l'écran de chargement noir « LEVEL UP! », sans fenêtre blanche.
2. Le menu apparaît complet : logo, cartes, images des monstres.
3. Un combat lance la musique ; les clics et les coups font du bruit.
4. La sauvegarde est conservée après avoir fermé puis relancé le jeu.
5. Le plein écran fonctionne.
6. La carte Lecture demande l'autorisation du micro.
7. Le bouton 文A change la langue, et le choix est conservé au redémarrage.
8. Le bouton Bug prépare un rapport (voir § 4).

## 3. Mesurer la performance

```bash
npm run build && npm run preview -- --port 4173 &
npm run perf:measure -- http://localhost:4173/ 7
```

Comparer avec les chiffres de `docs/PERFORMANCE.md` § 4. Une régression nette (premier écran au-delà
de 100 ms, calcul de styles au repos au-delà de 300 ms) mérite une entrée dans `DEBT.md`.

## 4. Rapports de bug

| Besoin | Procédure |
|---|---|
| Changer le contact | Modifier `public/bug-report.config.json` (`contactEmail`, `endpoint`). Dans le jeu compilé : `dist/bug-report.config.json`, **sans recompiler**. |
| Recevoir les rapports en local | `npm run bug-report-server` : les rapports arrivent dans `bug-reports/`. Vérifier : `curl http://localhost:8787/health`. |
| Sans serveur | Le jeu télécharge le rapport (`.json`) et ouvre un e-mail prérempli vers `contactEmail`. |

Détails : `docs/BUG_REPORTING.md`.

## 5. Pannes connues

| Symptôme | Cause | Solution |
|---|---|---|
| `npm ci` échoue | Mauvaise version de Node | `node -v` doit donner 22 ; `nvm use`, puis `rm -rf node_modules && npm ci`. |
| Electron s'arrête sous Ubuntu (`SUID sandbox helper…`) | AppArmor bloque le bac à sable de Chromium | `npm run electron:dev -- --no-sandbox` (développement seulement), ou voir le README. |
| Images remplacées par 📦, sons muets (version web) | Jeu ouvert sous un sous-chemin (DEBT-07) | Ouvrir à la racine (`http://localhost:5173/`). |
| Le micro ne marche pas | Autorisation refusée ou navigateur sans `webkitSpeechRecognition` (Firefox) | Autoriser le micro, utiliser Chrome ou Edge. Voir aussi DEBT-34. |
| Le quiz affiche une erreur réseau | Pas d'internet, ou plus d'une requête toutes les 5 s vers Open Trivia DB | Vérifier la connexion, attendre 5 s. Le reste du jeu fonctionne hors ligne. |
| Un texte affiche une clé (`menu.title`) | Clé absente de toutes les langues | `npm test` la signale ; l'ajouter dans `src/i18n/locales/*.json`. |
| La CI échoue sur la couverture | Nouveau code pas assez testé | Ajouter des tests. **Ne jamais baisser un seuil** sans entrée dans `DEBT.md`. |
| La CI échoue sur Prettier | Fichier non formaté | `npm run format`. Un fichier de la liste « cliquet » de `.prettierignore` : le formater dans un commit à part, puis retirer sa ligne. |

## 6. Sauvegarde d'un joueur perdue ou corrompue

Depuis le correctif DEBT-01, une sauvegarde illisible n'est **plus jamais écrasée sans copie** :

1. Ouvrir les outils de développement (dans Electron, ils sont bloqués en version empaquetée : passer
   par `npm run electron:dev`, ou par le navigateur pour la version web).
2. Application → Local Storage : chercher une clé `heroSkills_v23_p<N>_corrupted` (ou `_2`, `_3`…).
3. Copier son contenu, le réparer (JSON valide), le recoller dans `heroSkills_v23_p<N>`, recharger.
4. Le rapport de bug du joueur contient aussi une copie de ses fichiers de jeu (case cochée par défaut).

## 7. Effacer la progression d'un profil

Réglages → Zone de danger → effacer la progression : il faut taper `DELETE` (ou `EFFACER` en
français). L'action ne touche que le profil courant.
