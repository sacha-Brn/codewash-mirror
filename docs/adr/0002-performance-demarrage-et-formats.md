# ADR 0002 : Démarrage rapide, écran de chargement et formats des assets

- **Statut :** Acceptée
- **Date :** 2026-11-29
- **Dette liée :** DEBT-27 · Guide : [`docs/PERFORMANCE.md`](../PERFORMANCE.md)

## Contexte

Les clients trouvent que le jeu démarre lentement (« est-ce que j'ai bien cliqué ? ») et que le
menu manque de réactivité. Les mesures (`docs/PERFORMANCE.md`) montrent trois causes :

1. Le `.exe` **portable** d'electron-builder décompresse toute l'application dans un dossier
   temporaire à chaque lancement. L'application pesait 243 Mo, dont 191 Mo de musique WAV et
   35 Mo de GIF.
2. Rien ne s'affiche avant que React ait rendu le menu, la fenêtre Electron est blanche pendant ce
   temps, et la police vient d'un serveur externe (Google Fonts).
3. Au repos, le menu fait tourner 13 animations invisibles (tiroir Cosmétiques fermé) qui animent
   `box-shadow` et `filter`.

Contraintes : garder les animations, ne rien perdre en qualité visible, fonctionner hors ligne
(écoles), ne pas changer la façon dont le jeu est distribué sans l'accord du client.

## Décision

1. **Musique en MP3** (LAME VBR V2), bruitages courts laissés en WAV.
2. **Images animées en WebP sans perte**, sauf quand le WebP est plus gros que le GIF.
3. **Écran de chargement en HTML statique dans `index.html`**, piloté ensuite par
   `src/loading/loadingScreen.js`. Pourcentage = part des éléments du démarrage prêts (code, puis
   images du menu, fond du thème, police). Délai maximum de 10 s : il ne bloque jamais le joueur.
4. **Fenêtre Electron** créée cachée, avec le fond du jeu, et montrée au premier affichage
   (`ready-to-show`).
5. **Police VT323 livrée avec le jeu** (`@fontsource/vt323`, licence OFL).
6. **Animations des tiroirs fermés mises en pause** (`animation-play-state: paused`).
7. **Toute optimisation est mesurée avant d'être gardée**, avec un script reproductible
   (`npm run perf:measure`) et le hasard fixé.

## Solutions envisagées

### Format de la musique

| Option | Pour | Contre |
|---|---|---|
| **MP3** (retenu) | Lu partout : Chromium, Electron, Firefox, Safari. 191 → 18 Mo. | Un peu moins efficace qu'Opus. |
| Ogg Opus | Meilleure compression. | Lecture moins universelle (Safari ancien). Gain de quelques Mo seulement. |
| Garder le WAV, charger plus tard | Aucune conversion. | Ne règle pas la décompression du `.exe` : les 191 Mo restent dans l'archive. |

### Format des images animées

| Option | Pour | Contre |
|---|---|---|
| **WebP sans perte** (retenu) | Pixels identiques (vérifié avec le décodeur de Chrome), 35 → 21 Mo. | Décodage un peu plus coûteux que le GIF ; aucun effet mesuré sur les images par seconde. |
| WebP avec perte | Bien plus petit (`book` : 12 → 3 Mo). | Artefacts possibles sur du pixel art : demande une validation visuelle. |
| Vidéo (MP4 / WebM) | Le plus compact. | Il faudrait remplacer `<img>` par `<video>` partout : refactoring risqué. |

### Écran de chargement

| Option | Pour | Contre |
|---|---|---|
| **HTML statique + petit module JS** (retenu) | Visible avant le téléchargement du code. Testable à 100 % sans React. | Le style vit dans `index.html`, à part du reste. |
| Composant React | Cohérent avec le reste du code. | N'apparaît qu'une fois React chargé : on perd justement les 400 ms qu'on veut supprimer. |
| Pourcentage selon les octets téléchargés | Plus proche d'un « temps restant ». | Demande de connaître la taille de chaque fichier à l'avance (manifeste de build) : complexité pour un gain faible. |

### Distribution de l'exécutable

| Option | Pour | Contre |
|---|---|---|
| **Garder `portable`, réduire le poids** (retenu) | Aucun changement pour les écoles. | Une décompression reste nécessaire à chaque lancement (2,0 s estimées au lieu de 4,9 s). |
| Passer à un installateur (`nsis`) | Plus de décompression au lancement. | Change la distribution (installation, droits administrateur dans les écoles) : décision du client. |

### Carrousel du menu

Animer seulement `transform` et `opacity` (voile au lieu du filtre `blur`) a été **essayé puis
retiré** : aucune différence mesurable, et l'apparence changeait. Voir `docs/PERFORMANCE.md` § 3.2.

## Conséquences

### Avantages

- Le joueur voit le jeu démarrer en 34 ms (au lieu de 396 ms d'écran vide) et le menu apparaît
  complet, d'un coup.
- Le `.exe` contient 187 Mo de moins à décompresser à chaque lancement.
- Le jeu fonctionne entièrement hors ligne (police incluse).
- Le menu au repos demande 35 % de calcul de styles en moins.
- Chaque gain est chiffré et reproductible.

### Compromis et contraintes

- Toute nouvelle musique doit être en MP3, toute nouvelle image animée de préférence en WebP
  (règles dans `docs/PERFORMANCE.md` § 6). Le test des assets vérifie que les chemins existent,
  pas le format.
- La conversion des GIF demande Pillow (Python), en plus de Node.
- Les auras des monstres (animations `box-shadow` visibles) restent le principal coût au repos
  (DEBT-33).
- Le pourcentage reflète la part des éléments chargés, pas un temps restant exact.
