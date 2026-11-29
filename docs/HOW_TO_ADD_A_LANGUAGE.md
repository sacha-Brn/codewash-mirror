# Traduction : ajouter une langue, ajouter un texte

Mission *Translation* · Dette traitée : [DEBT-25](DEBT.md#debt-25) · Décisions : [ADR 0003](adr/0003-traduction.md)

Le jeu existe en **anglais** (langue de référence) et en **français**. Le joueur change de langue avec
le bouton <kbd>文A</kbd> du menu principal, sous le bouton des réglages. Son choix est retenu
(`localStorage`, clé `language_v1`). Au premier lancement, le jeu prend la langue de l'ordinateur
si elle existe, sinon l'anglais.

---

## 1. Ajouter une langue (sans toucher au code)

Exemple : l'espagnol (`es`).

1. **Copier** `CodeWashGame/CodeWashGame/src/i18n/locales/en.json` en `es.json`, dans le même dossier.
   Le nom du fichier est le code de la langue : `es`, `de`, `pt-BR`…
2. **Écrire le nom de la langue dans la langue elle-même**, en haut du fichier :
   ```json
   "_meta": { "name": "Español" },
   ```
   C'est ce nom qui apparaît dans la liste des langues.
3. **Traduire les valeurs, jamais les clés** (à gauche des `:`) :
   ```json
   "title": "Settings"   →   "title": "Ajustes"
   ```
4. **Garder les mots entre accolades tels quels** : `{level}`, `{count}`, `{word}`… Le jeu les remplace
   par des valeurs. On peut les déplacer dans la phrase :
   ```json
   "levelReached": "LEVEL {level} REACHED!"   →   "levelReached": "¡NIVEL {level} ALCANZADO!"
   ```
5. **Pluriels** : certaines entrées ont une forme par nombre (`one`, `other`). Traduire chaque forme.
   Si la langue a d'autres formes (`few`, `many` en polonais ou en russe), on peut les ajouter : le jeu
   choisit la bonne selon les règles de la langue (`Intl.PluralRules`).
6. **Vérifier** depuis `CodeWashGame/CodeWashGame/` :
   ```bash
   npm test
   ```
   Le test `src/i18n/__tests__/locales.test.js` dit exactement ce qui ne va pas : clé manquante, clé
   en trop, `{paramètre}` oublié, texte vide.
7. **Lancer le jeu** (`npm run dev`) : la langue apparaît **toute seule** dans la liste. Aucun fichier
   de code n'est à modifier.

### Points d'attention

| Sujet | Règle |
|---|---|
| Mots à taper | `reset.confirmWord` (mot pour effacer un profil) et `parental.answer` (réponse au contrôle parental : l'objet montré est une **disquette**) sont des mots que le joueur doit **taper**. Choisir un mot simple, sans accent si possible. |
| Ton | En français : **tu** pour ce qui s'adresse à l'enfant, **vous** pour ce qui s'adresse aux parents (effacement de la progression, contrôle parental). |
| Typographie française | Espace insécable avant `? ! :` (déjà fait dans `fr.json`). |
| Longueur | Les boutons et les cartes ont une largeur fixe : un texte beaucoup plus long que l'anglais peut déborder. Vérifier en jouant. |
| Langue incomplète | Une clé absente s'affiche en anglais. Le test la signale quand même, pour ne rien oublier. |

---

## 2. Ajouter un texte dans le code

**Aucun texte affiché au joueur ne doit être écrit en dur.**

1. Choisir une clé par zone de l'écran : `menu.…`, `settings.…`, `battle.…`, `trivia.…`. Les clés
   existantes sont dans `en.json`.
2. L'ajouter dans **`en.json`** et dans **toutes les autres langues** (sinon le test échoue).
3. Dans le composant :
   ```jsx
   import { useTranslation } from '../../i18n/useTranslation';

   const MonComposant = ({ level }) => {
     const { t } = useTranslation();
     return <p>{t('loot.levelReached', { level })}</p>;
   };
   ```
4. Pour une donnée identifiée par un `id` (succès, compétence, effet de bordure, thème), construire
   la clé avec l'identifiant : ``t(`skills.${skill.id}.name`)``. Ne pas recopier le texte dans les
   constantes : le fichier de langue est la **seule source**.
5. Pour mettre en valeur une partie de la phrase (gras, couleur) sans la couper dans le fichier de
   langue : `splitAround(t, 'bugReport.sentTo', 'email')` renvoie le texte avant et après `{email}`.

### Ce que `t()` sait faire

| Appel | Résultat |
|---|---|
| `t('menu.title')` | texte simple |
| `t('battle.round', { count: 3 })` | remplace `{count}` |
| `t('trivia.intro', { count: 1 })` | choisit la forme `one` ou `other` selon la langue |
| `t('clé.absente')` | anglais si la clé manque dans la langue, sinon la clé elle-même (visible, donc facile à repérer) |

Hors composant React (logique, tests) : les fonctions de `achievementUtils.js` acceptent un `t`
facultatif, anglais par défaut.

---

## 3. Ce qui reste en anglais, volontairement

| Contenu | Pourquoi |
|---|---|
| Noms des monstres (Zombie, Creeper…) | Noms propres de l'univers du jeu, et ils servent aussi de clés pour trouver les images et les sons (`MOB_FOLDER_MAP`). Les traduire demande de séparer l'identifiant du nom affiché. |
| Mots à lire et à épeler (cartes Lecture et Écriture) | C'est du **contenu pédagogique** : listes construites par difficulté, homophones, et reconnaissance vocale réglée en anglais (`en-US`). Les traduire, c'est écrire de nouvelles listes, pas traduire une interface. |
| Questions du quiz (Trivia) | Elles viennent d'Open Trivia DB, qui n'existe qu'en anglais. L'écran du quiz le signale en français. |
| E-mail technique du rapport de bug | Destiné à la personne qui maintient le jeu. |
| Écran de chargement | Il n'a volontairement **aucun texte** (logo, barre, pourcentage) : il s'affiche avant le code. |
