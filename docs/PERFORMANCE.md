# Performance : démarrage et fluidité du menu

Mission *Improve performance* · Dette traitée : [DEBT-27](DEBT.md#debt-27) · Décisions : [ADR 0002](adr/0002-performance-demarrage-et-formats.md)

> « Le démarrage doit être instantané, avec un écran de chargement qui indique un pourcentage.
> Ensuite, rendre le jeu réactif. Garder les animations, mais les rendre plus agréables.
> Mesurer l'amélioration avec les bonnes métriques. »

Ce document explique **ce qui était lent, ce qui a changé, les chiffres avant / après**, comment
**refaire les mesures**, et les règles à suivre pour **ne pas réintroduire la lenteur**.

---

## 1. En bref

| | Avant | Après | Gain |
|---|---:|---:|---:|
| Poids des assets du jeu (`dist/`) | 243 Mo | 56 Mo | **−77 %** |
| Décompression du `.exe` portable à chaque lancement (estimation, voir § 3.1) | 4,9 s | 2,0 s | **−59 %** |
| Premier écran affiché (navigateur) | 396 ms, écran vide jusque-là | **34 ms** (écran de chargement) | **×11** |
| Premier écran affiché, réseau 20 Mbit/s | 423 ms | 80 ms | ×5 |
| Fenêtre Electron au lancement | blanche pendant le chargement | apparaît directement sur l'écran de chargement | – |
| Menu au repos : calcul des styles, sur 5 s | 417 ms | 271 ms | **−35 %** |
| Menu au repos : thread principal occupé, sur 5 s | 1 498 ms | 1 188 ms | **−21 %** |
| 3 clics dans le carrousel : thread principal occupé | 943 ms | 804 ms | −15 % |
| Images par seconde sur le menu | 60 | 60 | = |

Mesures du 2026-11-29 : Chrome headless, processeur ralenti ×4 (ordinateur d'école),
hasard fixé, médiane de 5 à 7 essais. Tableaux complets en § 4.

---

## 2. Ce qui était lent, et pourquoi

### 2.1 Le lancement du `.exe` : 243 Mo à décompresser à chaque fois

Le jeu est livré en `.exe` **portable** (cible `portable` d'electron-builder). Ce format est une
archive qui se **décompresse dans un dossier temporaire à chaque lancement**, avant d'ouvrir la
moindre fenêtre. Pendant ce temps, rien ne s'affiche : c'est le « est-ce que j'ai bien cliqué ? »
des clients.

Or 79 % du poids venait de **6 musiques en WAV non compressé** (191 Mo), et 15 % de GIF animés
(35 Mo, dont un livre animé de 12 Mo).

### 2.2 Une fenêtre blanche, puis un écran vide

- Electron ouvrait la fenêtre tout de suite, **blanche**, pendant le chargement de la page.
- Rien n'était affiché avant que React ait rendu le menu (≈ 400 ms sur un PC lent).
- La police VT323 venait de **Google Fonts** par un `@import` CSS : une requête externe qui bloque
  l'affichage, et une police absente si le PC de l'école n'a pas internet.

### 2.3 Un menu qui travaille même quand personne ne joue

Profil du menu au repos : le JavaScript ne coûte presque rien (7 ms sur 5 s). Le navigateur passait
en revanche **30 % de son temps** à recalculer des styles et à redessiner. En listant les
animations actives (`document.getAnimations()`), on a trouvé **13 animations de bordure** qui
tournaient en permanence dans le **tiroir Cosmétiques fermé**. Fermé, ce tiroir est seulement
décalé hors de l'écran, et ses aperçus animent `box-shadow` et `filter`, deux propriétés que le
navigateur recalcule et redessine à chaque image.

---

## 3. Ce qui a changé

| Changement | Fichiers | Effet |
|---|---|---|
| Musiques WAV → **MP3** (LAME VBR V2, 89 à 145 kbit/s) | `public/assets/sounds/bgm/`, `soundManager.js` | 191 Mo → 18 Mo |
| GIF animés → **WebP animé sans perte** (31 sur 32 ; `camel.gif` gardé, son WebP était plus gros) | `public/assets/**`, `gameData.jsx` | 35 Mo → 21 Mo, pixels identiques |
| **Écran de chargement avec pourcentage**, écrit dans `index.html` | `index.html`, `src/loading/loadingScreen.js`, `src/main.jsx` | quelque chose à l'écran en 34 ms |
| Fenêtre Electron cachée jusqu'au premier affichage, fond aux couleurs du jeu | `electron/main.cjs` | plus de fenêtre blanche |
| Police **VT323 livrée avec le jeu** (`@fontsource/vt323`) | `main.jsx`, `index.css`, `GlobalStyles.jsx` | plus de requête externe, police présente hors ligne |
| Animations du **tiroir fermé mises en pause** | `CosmeticsDrawer.jsx`, `GlobalStyles.jsx` | −35 % de calcul de styles au repos |
| Script de mesure reproductible | `scripts/perf/measure-startup.mjs` | `npm run perf:measure` |

### 3.1 L'écran de chargement : comment le pourcentage est calculé

L'écran est écrit **dans `index.html`**, pas en React : il s'affiche dès l'arrivée de la page,
avant même le téléchargement du code. Il ne contient **aucun texte** (titre du jeu, barre,
pourcentage) : rien à traduire.

`src/loading/loadingScreen.js` prend ensuite le relais :

| Étape | Pourcentage |
|---|---|
| La page est arrivée | 0 % |
| Le code du jeu est chargé et s'exécute | 20 % |
| React affiche le menu, **caché sous l'écran de chargement** | 20 % |
| Chaque image du menu, l'image de fond du thème et la police terminées | de 20 % à 100 %, à parts égales |
| 100 % : fondu de 300 ms, le menu apparaît complet | – |

Le pourcentage est donc **la part des éléments du démarrage déjà prêts**. Le joueur ne voit jamais
un menu à moitié dessiné.

**Le jeu n'est jamais bloqué** : une image en erreur compte comme terminée, et au bout de 10 s le
jeu démarre quand même (`DEFAULT_TIMEOUT_MS`).

**Estimation du temps de décompression du `.exe`** : on ne peut pas construire le `.exe` Windows
sous Linux sans Wine. On a donc compressé `dist/` en 7z (outil `7za` fourni par electron-builder,
`-mx=5`), puis mesuré le temps de décompression (3 essais, SSD rapide). Avant : archive de 118 Mo,
4,9 s. Après : 48 Mo, 2,0 s. Sur un PC d'école avec disque dur, les deux durées sont plus longues,
mais l'écart reste du même ordre. Le moteur Electron lui-même (≈ 200 Mo) est aussi décompressé, et
on ne peut pas le réduire.

### 3.2 Ce qui a été essayé puis abandonné

**Carrousel animé seulement en `transform` et `opacity`.** On a remplacé `transition-all` et le
filtre `brightness + blur` des cartes latérales par un voile noir dont seule l'opacité est animée.
Mesures avec le hasard fixé : **aucune différence mesurable** (styles 248 contre 252 ms, thread
principal 903 contre 935 ms, dans le bruit). Avec `will-change`, le 95e centile des images s'est
même dégradé. Le changement a été **retiré** : il modifiait l'apparence (le léger flou disparaissait)
sans gain démontrable. Le coût pendant la navigation vient du menu au repos (§ 2.3), pas du
carrousel lui-même.

**Conversion des GIF avec ffmpeg.** Plus simple, mais ffmpeg **ne respecte pas les durées
variables** entre images. Vérifié avec le décodeur de Chrome : une boucle de `chest.gif` passait de
4,08 s à 2,55 s (la pause de 1,6 s du coffre ouvert était raccourcie) et `frog.gif` était décalé.
Remplacé par Pillow (`scripts/assets/gif_to_webp.py`), qui garde la durée de chaque image.

**Vérification de la conversion.** Chaque paire GIF / WebP a été décodée par Chrome lui-même (API
`ImageDecoder`, le décodeur qu'utilise le jeu) : mêmes dimensions, même durée totale, et mêmes
pixels affichés à chaque instant de l'animation, pour les 32 fichiers. `phantom` et `sniffer` ont
moins d'images dans le WebP, parce que l'encodeur fusionne les images identiques qui se suivent :
l'animation affichée est la même.

---

## 4. Mesures détaillées

Version **avant** : `main` + les 8 branches en attente (`integration/all`). Version **après** :
`feature/performance`. Même machine, mêmes réglages, **hasard fixé** (graine 42 : mêmes monstres et
mêmes auras dans les deux versions).

### 4.1 Navigateur, sans limite de débit (proche d'Electron, qui lit les fichiers sur le disque)

CPU ÷ 4, médiane de 7 essais.

| Mesure | Avant | Après |
|---|---:|---:|
| Premier écran affiché | 396 ms | **34 ms** |
| Menu prêt (images chargées) | 416 ms | 422 ms |
| Téléchargé jusqu'au menu prêt | 2,8 Mo | 2,1 Mo |
| Images par seconde sur le menu | 60,2 | 60,2 |
| Menu au repos : calcul des styles (5 s) | 417 ms | **271 ms** |
| Menu au repos : thread principal occupé (5 s) | 1 498 ms | **1 188 ms** |
| Carrousel, 3 clics : calcul des styles | 260 ms | 186 ms |
| Carrousel, 3 clics : JavaScript | 71 ms | 69 ms |
| Carrousel, 3 clics : thread principal occupé | 943 ms | 804 ms |
| Carrousel : clic → image suivante | 36,2 ms | 34,2 ms |

« Menu prêt » ne change pas : le menu est déjà rapide une fois le code chargé. Ce qui change pour le
joueur, c'est qu'il voit immédiatement que le jeu démarre, puis le menu complet d'un coup.

### 4.2 Navigateur, réseau limité à 20 Mbit/s

CPU ÷ 4, médiane de 5 essais.

| Mesure | Avant | Après |
|---|---:|---:|
| Premier écran affiché | 423 ms | **80 ms** |
| Menu prêt (images chargées) | 1 417 ms | **1 101 ms** |
| Téléchargé jusqu'au menu prêt | 2,8 Mo | 2,1 Mo |

### 4.3 Attribution des gains

Pour vérifier que la baisse du travail au repos vient bien de la pause du tiroir, on a mesuré la
version **juste avant** ce commit (WebP, MP3 et police déjà en place) : 406 à 426 ms de calcul de
styles au repos, comme la version de départ. La pause du tiroir explique donc à elle seule la baisse.

---

## 5. Refaire les mesures

Depuis `CodeWashGame/CodeWashGame/`, avec Node 22 et Google Chrome installé :

```bash
npm run build
npm run preview -- --port 4173 &
npm run perf:measure -- http://localhost:4173/ 7              # sans limite de débit
NET_MBPS=20 npm run perf:measure -- http://localhost:4173/ 5   # réseau à 20 Mbit/s
```

Variables : `CHROME` (chemin du navigateur), `CPU_SLOWDOWN` (défaut 4), `NET_MBPS` (défaut : sans
limite). Pour comparer deux versions, construire l'ancienne dans un `git worktree` et la servir sur
un autre port, puis **alterner** les mesures des deux versions (la machine n'est pas toujours aussi
rapide).

Le script ne couvre que la version navigateur. Pour l'exécutable, mesurer le poids de `dist/` et le
temps de décompression (§ 3.1).

---

## 6. Règles pour ne pas réintroduire la lenteur

**Ajouter un son ou une musique**
- Musique : **MP3**, jamais de WAV. `ffmpeg -i piste.wav -c:a libmp3lame -q:a 2 -map_metadata -1 piste.mp3`
- Bruitage court : WAV accepté (petit fichier, démarrage immédiat du son), mais le moins possible.

**Ajouter une image animée**
- **WebP animé** de préférence : `python3 scripts/assets/gif_to_webp.py image.gif` (Pillow requis).
- Garder le GIF seulement si le WebP est plus gros.
- Ne pas convertir avec ffmpeg (durées perdues, § 3.2).

**Ajouter une animation CSS**
- Animer de préférence `transform` et `opacity`. `box-shadow`, `filter`, `border-color` et
  `background-position` sont recalculés à chaque image sur le thread principal.
- Une animation **infinie** dans un élément caché doit être mise en pause : classe `drawer-closed`
  pour les tiroirs, ou ne pas afficher l'élément.
- Respecter `prefers-reduced-motion`.

**Après toute modification d'assets** : `npm test` (le test des assets vérifie que chaque fichier
référencé existe), puis `npm run perf:measure` avant / après.

---

## 7. Ce qui reste (dette restante)

| Sujet | Pourquoi ce n'est pas fait | Entrée |
|---|---|---|
| Auras des monstres animées en `box-shadow` sur les cartes visibles | Il faudrait refaire le système d'auras : chaque aura cycle des couleurs d'ombre. Seul vrai coût restant au repos. | [DEBT-33](DEBT.md#debt-33) |
| 107 bruitages en WAV (9,9 Mo) | Gain faible (≈ 9 Mo) et risque de décalage du son au déclenchement. | DEBT-27 |
| `book.webp` : 8 Mo pour une animation de 160 × 160 px en 1 650 images | Un WebP avec perte la réduirait beaucoup, mais demande une validation visuelle. | DEBT-27 |
| Exécutable `portable` qui se décompresse à chaque lancement | Une cible `nsis` (installateur) supprimerait cette étape, mais changerait la façon de distribuer le jeu aux écoles : décision à prendre avec le client. | DEBT-27 |
| Mesure directe du `.exe` sous Windows | Impossible à automatiser ici (Linux, sans Wine). | – |
