# ADR 0003 : Traduction par fichiers de langue découverts automatiquement

- **Statut :** Acceptée
- **Date :** 2026-11-29
- **Dette liée :** DEBT-25 · Guide : [`docs/HOW_TO_ADD_A_LANGUAGE.md`](../HOW_TO_ADD_A_LANGUAGE.md)

## Contexte

Tous les textes du jeu étaient écrits en anglais directement dans les composants et les
constantes (≈ 290 textes). La mission demande de pouvoir changer de langue depuis le menu
principal, d'ajouter une langue, et surtout de **ne rien coder en dur**, pour que les traductions
suivantes soient triviales. Certaines valeurs affichées servaient aussi de codes dans le code
(`'Mic Off'`), et des données (succès, compétences, effets de bordure) mélangeaient logique et texte.

## Décision

1. **Un fichier JSON par langue** dans `src/i18n/locales/`, chargé par `import.meta.glob` :
   ajouter un fichier suffit pour ajouter une langue. Le nom affiché vient de `_meta.name`.
2. **L'anglais est la langue de référence** : une clé absente dans une langue s'affiche en anglais,
   puis la clé elle-même. Le jeu ne casse jamais, et l'oubli reste visible.
3. **Un petit module maison** (`i18n.js`, ≈ 90 lignes) plutôt qu'une bibliothèque : `t(clé, params)`,
   paramètres `{nom}`, pluriels avec `Intl.PluralRules`. Un contexte React (`I18nProvider`) et un
   hook (`useTranslation`). Sans fournisseur, le jeu parle anglais : les tests existants ne changent pas.
4. **Les fichiers de langue sont la seule source des textes** : noms et descriptions des succès,
   textes des compétences et noms des effets de bordure sont **retirés des constantes**. Le code ne
   garde que les identifiants et la logique.
5. **Les codes internes restent en anglais** (`'Mic Off'`, codes d'erreur) et ne sont traduits qu'à
   l'affichage.
6. **Des tests protègent les traductions** : chaque langue doit avoir exactement les clés de
   l'anglais, les mêmes paramètres et des pluriels valides ; chaque clé `t('…')` du code doit exister.
7. **Langue au démarrage** : choix du joueur (`localStorage`), sinon langue du système, sinon anglais.
8. **Bouton de langue** dans le menu principal (sous les réglages), qui ouvre la liste des langues,
   chacune écrite dans sa propre langue.

## Solutions envisagées

| Option | Pour | Contre |
|---|---|---|
| **Module maison + JSON** (retenu) | Aucune dépendance, 100 % testé, tout le fonctionnement tient en un fichier lisible. Les JSON sont standards : un outil de traduction ou une bibliothèque pourra les reprendre. | Pas de fonctions avancées (formats de dates, genres) : inutiles aujourd'hui. |
| `react-i18next` | Standard, très complet. | ≈ 40 Ko de dépendances pour un usage simple ; une API de plus à apprendre pour l'équipe suivante. |
| Un fichier JS par langue | Commentaires possibles. | Un traducteur non développeur risque de casser la syntaxe ; moins d'outils de traduction compatibles. |
| Garder les textes anglais dans les constantes et ne traduire que l'affichage | Moins de changements. | Deux sources pour le même texte, qui finissent par diverger. |
| Clés = texte anglais (`t('Settings')`) | Lisible dans le code. | Changer un texte anglais casse toutes les traductions ; pas de contexte pour le traducteur. |

## Conséquences

### Avantages

- Ajouter une langue = copier `en.json`, traduire, lancer `npm test`. Aucun code à modifier.
- Un oubli de traduction est détecté par la CI, et ne casse jamais le jeu.
- Les constantes ne mélangent plus logique et texte.
- `<html lang>` suit la langue (accessibilité, lecteurs d'écran).

### Compromis et contraintes

- Tout nouveau texte doit passer par `t()` et être ajouté dans chaque langue (règle dans le guide,
  vérifiée par les tests pour les clés écrites en dur).
- Restent en anglais, volontairement : noms des monstres (aussi utilisés comme clés d'assets),
  contenu pédagogique (mots à lire et à épeler, reconnaissance vocale `en-US`), questions du quiz
  (Open Trivia DB), e-mail technique du rapport de bug. Les traduire est un travail de contenu, pas
  d'interface (voir le guide, § 3).
- Les textes plus longs que l'anglais peuvent déborder des zones de largeur fixe : à vérifier en
  jouant pour chaque nouvelle langue.
