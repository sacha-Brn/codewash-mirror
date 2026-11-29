// Traduction du jeu (mission Translation, DEBT-25).
//
// Chaque langue est un fichier JSON de src/i18n/locales/, découvert automatiquement au build :
// ajouter une langue = ajouter un fichier, sans toucher au code. Guide : docs/HOW_TO_ADD_A_LANGUAGE.md.
//
// Une langue incomplète reste utilisable : une clé absente est cherchée en anglais (la langue de
// référence), puis la clé elle-même est affichée, pour qu'un oubli se voie sans casser le jeu.

export const DEFAULT_LANGUAGE = 'en';
export const STORAGE_KEY = 'language_v1';

/** Construit la liste des langues à partir des fichiers chargés par `import.meta.glob`. */
export function buildLanguages(modules) {
  const languages = {};
  for (const [path, module] of Object.entries(modules)) {
    const code = path.match(/([\w-]+)\.json$/)[1];
    const messages = module.default ?? module;
    languages[code] = { code, name: messages._meta?.name ?? code, messages };
  }
  return languages;
}

export const LANGUAGES = buildLanguages(import.meta.glob('./locales/*.json', { eager: true }));

/** Langues proposées au joueur, triées par nom. */
export function languageList(languages = LANGUAGES) {
  return Object.values(languages).sort((a, b) => a.name.localeCompare(b.name));
}

/** Valeur d'une clé à points (`menu.title`) dans un objet de messages, ou `undefined`. */
export function lookup(messages, key) {
  return key.split('.').reduce((node, part) => (node == null ? undefined : node[part]), messages);
}

/** Remplace les `{nom}` par les paramètres fournis ; un paramètre absent est laissé tel quel. */
export function interpolate(text, params = {}) {
  return text.replace(/\{(\w+)\}/g, (match, name) =>
    name in params ? String(params[name]) : match,
  );
}

/** Choisit la forme au pluriel (`one`, `other`…) selon `count` et les règles de la langue. */
export function pluralForm(forms, count, code) {
  const category = new Intl.PluralRules(code).select(count);
  return forms[category] ?? forms.other;
}

/** Fonction `t(clé, paramètres)` pour une langue, avec repli sur l'anglais puis sur la clé. */
export function createTranslator(code, languages = LANGUAGES) {
  const own = languages[code]?.messages;
  const fallback = languages[DEFAULT_LANGUAGE]?.messages;
  return (key, params = {}) => {
    let value = lookup(own, key);
    if (value === undefined) value = lookup(fallback, key);
    if (value === undefined) return key;
    if (typeof value === 'object') {
      if (!('count' in params)) return key;
      value = pluralForm(value, params.count, code);
    }
    return interpolate(value, params);
  };
}

const MARK = '\u0000';

/**
 * Coupe une phrase traduite autour du paramètre `name`, pour pouvoir le mettre en valeur
 * (gras, couleur) sans couper la phrase en morceaux dans les fichiers de langue.
 * `splitAround(t, 'reset.typeToConfirm', 'word')` -> ['Type ', ' to confirm:'].
 */
export function splitAround(t, key, name, params = {}) {
  const [before, after = ''] = t(key, { ...params, [name]: MARK }).split(MARK);
  return [before, after];
}

/** Langue au démarrage : celle choisie par le joueur, sinon celle du système, sinon l'anglais. */
export function detectLanguage({ stored, preferred = [] } = {}, languages = LANGUAGES) {
  if (stored && languages[stored]) return stored;
  for (const tag of preferred) {
    const base = tag.toLowerCase().split('-')[0];
    if (languages[tag]) return tag;
    if (languages[base]) return base;
  }
  return DEFAULT_LANGUAGE;
}
