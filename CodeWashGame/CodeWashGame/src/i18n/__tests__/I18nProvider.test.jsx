import { describe, it, expect, vi } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { I18nProvider } from '../I18nProvider';
import { useTranslation } from '../useTranslation';
import { STORAGE_KEY, buildLanguages } from '../i18n';

const languages = buildLanguages({
  './en.json': { _meta: { name: 'English' }, hello: 'Hello' },
  './fr.json': { _meta: { name: 'Français' }, hello: 'Bonjour' },
});

let api;
const remember = (value) => {
  api = value;
};
const Shown = ({ onValue }) => {
  const value = useTranslation();
  onValue(value);
  return <p>{value.t('hello')}</p>;
};
const Probe = () => <Shown onValue={remember} />;

const memoryStorage = (initial = {}) => {
  const data = { ...initial };
  return {
    getItem: vi.fn((k) => (k in data ? data[k] : null)),
    setItem: vi.fn((k, v) => {
      data[k] = v;
    }),
  };
};

describe('I18nProvider', () => {
  it('sans fournisseur, le jeu parle anglais', () => {
    render(<Probe />);
    expect(api.language).toBe('en');
    expect(api.t('language.button')).toBe('Language');
    expect(() => api.setLanguage('fr')).not.toThrow();
  });

  it('démarre dans la langue enregistrée et met à jour <html lang>', () => {
    render(
      <I18nProvider
        storage={memoryStorage({ [STORAGE_KEY]: 'fr' })}
        preferred={[]}
        languages={languages}
      >
        <Probe />
      </I18nProvider>,
    );
    expect(screen.getByText('Bonjour')).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('fr');
    expect(api.languages.map((l) => l.code)).toEqual(['en', 'fr']);
  });

  it('change de langue et mémorise le choix', () => {
    const storage = memoryStorage();
    render(
      <I18nProvider storage={storage} preferred={['en-US']} languages={languages}>
        <Probe />
      </I18nProvider>,
    );
    expect(screen.getByText('Hello')).toBeInTheDocument();
    act(() => api.setLanguage('fr'));
    expect(screen.getByText('Bonjour')).toBeInTheDocument();
    expect(storage.setItem).toHaveBeenCalledWith(STORAGE_KEY, 'fr');
  });

  it('ignore une langue inconnue', () => {
    const storage = memoryStorage();
    render(
      <I18nProvider storage={storage} preferred={[]} languages={languages}>
        <Probe />
      </I18nProvider>,
    );
    act(() => api.setLanguage('xx'));
    expect(api.language).toBe('en');
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it('fonctionne même si le stockage est inaccessible', () => {
    const broken = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('full');
      },
    };
    render(
      <I18nProvider storage={broken} preferred={['fr-FR']} languages={languages}>
        <Probe />
      </I18nProvider>,
    );
    expect(api.language).toBe('fr');
    act(() => api.setLanguage('en'));
    expect(screen.getByText('Hello')).toBeInTheDocument();
  });

  it('utilise par défaut le localStorage, la langue du navigateur et les vraies langues', () => {
    localStorage.setItem(STORAGE_KEY, 'fr');
    render(
      <I18nProvider>
        <Probe />
      </I18nProvider>,
    );
    expect(api.language).toBe('fr');
    expect(api.t('language.button')).toBe('Langue');
  });

  it('parle anglais si le navigateur ne donne aucune langue', () => {
    vi.spyOn(window.navigator, 'languages', 'get').mockReturnValue(undefined);
    render(
      <I18nProvider>
        <Probe />
      </I18nProvider>,
    );
    expect(api.language).toBe('en');
  });
});
