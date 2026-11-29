import { describe, it, expect } from 'vitest';
import {
  DEFAULT_LANGUAGE,
  LANGUAGES,
  buildLanguages,
  createTranslator,
  detectLanguage,
  interpolate,
  languageList,
  lookup,
  pluralForm,
  splitAround,
} from '../i18n';

const languages = buildLanguages({
  './locales/en.json': {
    default: {
      _meta: { name: 'English' },
      menu: { title: 'Achievements', level: 'Level {level}' },
      badges: { one: '{count} badge', other: '{count} badges' },
      onlyEnglish: 'Only in English',
    },
  },
  './locales/fr.json': {
    _meta: { name: 'Français' },
    menu: { title: 'Succès', level: 'Niveau {level}' },
    badges: { one: '{count} badge', other: '{count} badges' },
  },
  './locales/pt-BR.json': { default: { menu: { title: 'Conquistas' } } },
});

describe('buildLanguages', () => {
  it('lit le code dans le nom du fichier et le nom dans _meta, avec ou sans export default', () => {
    expect(languages.en.name).toBe('English');
    expect(languages.fr.name).toBe('Français');
    expect(languages.fr.messages.menu.title).toBe('Succès');
  });

  it('prend le code comme nom quand _meta manque', () => {
    expect(languages['pt-BR'].name).toBe('pt-BR');
  });

  it('découvre les vrais fichiers de langue du jeu, dont l’anglais de référence', () => {
    expect(LANGUAGES[DEFAULT_LANGUAGE].name).toBe('English');
    expect(LANGUAGES.fr.name).toBe('Français');
  });
});

describe('languageList', () => {
  it('trie les langues par nom', () => {
    expect(languageList(languages).map((l) => l.code)).toEqual(['en', 'fr', 'pt-BR']);
    expect(languageList().length).toBeGreaterThanOrEqual(2);
  });
});

describe('lookup et interpolate', () => {
  it('suit les clés à points et renvoie undefined si un maillon manque', () => {
    expect(lookup(languages.en.messages, 'menu.title')).toBe('Achievements');
    expect(lookup(languages.en.messages, 'menu.nope.deeper')).toBeUndefined();
    expect(lookup(undefined, 'menu.title')).toBeUndefined();
  });

  it('remplace les paramètres et laisse visibles ceux qui manquent', () => {
    expect(interpolate('Level {level} / {max}', { level: 3 })).toBe('Level 3 / {max}');
    expect(interpolate('No params')).toBe('No params');
  });
});

describe('pluralForm', () => {
  it('suit les règles de chaque langue (0 est singulier en français)', () => {
    const forms = { one: 'one', other: 'other' };
    expect(pluralForm(forms, 0, 'en')).toBe('other');
    expect(pluralForm(forms, 0, 'fr')).toBe('one');
    expect(pluralForm(forms, 2, 'fr')).toBe('other');
  });

  it('se rabat sur « other » si la forme demandée manque', () => {
    expect(pluralForm({ other: 'x' }, 1, 'en')).toBe('x');
  });
});

describe('createTranslator', () => {
  const fr = createTranslator('fr', languages);

  it('traduit avec paramètres', () => {
    expect(fr('menu.title')).toBe('Succès');
    expect(fr('menu.level', { level: 7 })).toBe('Niveau 7');
  });

  it('gère le pluriel avec count', () => {
    expect(fr('badges', { count: 1 })).toBe('1 badge');
    expect(fr('badges', { count: 4 })).toBe('4 badges');
  });

  it('se rabat sur l’anglais, puis sur la clé', () => {
    expect(fr('onlyEnglish')).toBe('Only in English');
    expect(fr('missing.key')).toBe('missing.key');
  });

  it('renvoie la clé pour un groupe de pluriel utilisé sans count', () => {
    expect(fr('badges')).toBe('badges');
  });

  it('fonctionne pour une langue inconnue (anglais) et avec les vraies langues par défaut', () => {
    expect(createTranslator('xx', languages)('menu.title')).toBe('Achievements');
    expect(createTranslator('fr')('language.button')).toBe('Langue');
  });
});

describe('detectLanguage', () => {
  it('garde la langue choisie par le joueur', () => {
    expect(detectLanguage({ stored: 'fr', preferred: ['en-US'] }, languages)).toBe('fr');
  });

  it('ignore une langue enregistrée qui n’existe plus', () => {
    expect(detectLanguage({ stored: 'xx', preferred: [] }, languages)).toBe('en');
  });

  it('suit la langue du système, code complet ou code de base', () => {
    expect(detectLanguage({ preferred: ['de-DE', 'fr-CA'] }, languages)).toBe('fr');
    expect(detectLanguage({ preferred: ['pt-BR'] }, languages)).toBe('pt-BR');
  });

  it('parle anglais par défaut', () => {
    expect(detectLanguage({}, languages)).toBe('en');
    expect(detectLanguage()).toBe(DEFAULT_LANGUAGE);
  });
});

describe('splitAround', () => {
  const t = createTranslator('fr', languages);

  it('coupe la phrase autour du paramètre à mettre en valeur', () => {
    expect(splitAround(t, 'menu.level', 'level')).toEqual(['Niveau ', '']);
  });

  it('garde les autres paramètres et renvoie la clé entière si le paramètre manque', () => {
    const fake = (key, params) => `${params.a} [${params.b}] fin`;
    expect(splitAround(fake, 'k', 'b', { a: 'début' })).toEqual(['début [', '] fin']);
    expect(splitAround(t, 'menu.title', 'level')).toEqual(['Succès', '']);
  });
});
