import { describe, it, expect } from 'vitest';
import { DEFAULT_LANGUAGE, LANGUAGES } from '../i18n';

// Garde-fou pour les traducteurs : chaque langue a toutes les clés de l'anglais, les mêmes
// paramètres {…} et des formes de pluriel valides. Un oubli fait échouer la CI.

const flatten = (node, prefix = '') =>
  Object.entries(node).flatMap(([k, v]) => {
    const key = prefix ? `${prefix}.${k}` : k;
    const isPlural = v && typeof v === 'object' && 'other' in v;
    return v && typeof v === 'object' && !isPlural ? flatten(v, key) : [[key, v]];
  });

const params = (value) => [...new Set(JSON.stringify(value).match(/\{\w+\}/g) ?? [])].sort();

const reference = Object.fromEntries(flatten(LANGUAGES[DEFAULT_LANGUAGE].messages));

describe.each(Object.values(LANGUAGES))('langue $code ($name)', ({ messages }) => {
  const entries = Object.fromEntries(flatten(messages));

  it('a un nom affichable dans _meta.name', () => {
    expect(typeof messages._meta?.name).toBe('string');
  });

  it('contient exactement les clés de l’anglais', () => {
    expect(Object.keys(entries).sort()).toEqual(Object.keys(reference).sort());
  });

  it('garde les mêmes paramètres {…} que l’anglais', () => {
    for (const [key, value] of Object.entries(reference)) {
      expect([key, params(entries[key])]).toEqual([key, params(value)]);
    }
  });

  it('n’a que des textes non vides ou des groupes de pluriel avec « other »', () => {
    for (const [key, value] of Object.entries(entries)) {
      if (typeof value === 'object') expect([key, typeof value.other]).toEqual([key, 'string']);
      else expect([key, typeof value === 'string' && value.length > 0]).toEqual([key, true]);
    }
  });
});

describe('clés utilisées dans le code', () => {
  // Toute clé écrite en dur dans un appel t('…') doit exister en anglais : une faute de frappe
  // afficherait la clé au joueur. Pour les clés construites (t(`skills.${id}.name`)), on vérifie
  // que la partie fixe existe.
  const sources = import.meta.glob(['../../**/*.{js,jsx}', '!../../**/__tests__/**'], {
    eager: true,
    query: '?raw',
    import: 'default',
  });
  const english = LANGUAGES[DEFAULT_LANGUAGE].messages;
  const used = new Set();
  const prefixes = new Set();
  for (const code of Object.values(sources)) {
    for (const [, key] of code.matchAll(/\bt\(\s*'([\w.-]+)'/g)) used.add(key);
    for (const [, key] of code.matchAll(/\bt\(\s*`([\w.-]+)\.\$\{/g)) prefixes.add(key);
  }

  it('trouve bien des clés à vérifier', () => {
    expect(used.size).toBeGreaterThan(50);
    expect(prefixes.size).toBeGreaterThan(3);
  });

  it.each([...used].sort())('« %s » existe en anglais', (key) => {
    const value = key.split('.').reduce((node, part) => node?.[part], english);
    expect(value).toBeDefined();
  });

  it.each([...prefixes].sort())('le préfixe « %s » existe en anglais', (prefix) => {
    const value = prefix.split('.').reduce((node, part) => node?.[part], english);
    expect(value).toBeDefined();
  });
});
