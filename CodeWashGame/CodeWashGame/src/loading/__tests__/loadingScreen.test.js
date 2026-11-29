import { describe, it, expect, vi } from 'vitest';
import {
  BUNDLE_SHARE,
  DEFAULT_TIMEOUT_MS,
  FADE_MS,
  cssUrls,
  hide,
  percent,
  preloadImage,
  render,
  startLoadingScreen,
  startupTasks,
  waitForContent,
  waitForImage,
} from '../loadingScreen';

const makeScreen = () => {
  const screen = document.createElement('div');
  screen.innerHTML = '<div data-loading-bar></div><span data-loading-percent>0 %</span>';
  document.body.appendChild(screen);
  return screen;
};

const pendingImage = () => {
  const img = document.createElement('img');
  img.setAttribute('src', 'assets/a.png');
  Object.defineProperty(img, 'complete', { value: false });
  return img;
};

// Fausse fenêtre : fond CSS et polices maîtrisés par le test.
const fakeWin = (backgroundImage = 'none', fonts = undefined) => ({
  getComputedStyle: () => ({ backgroundImage }),
  document: { fonts },
});

// Fausse image : se charge (ou échoue) dès qu'on lui donne une adresse.
const instantImage =
  (event = 'onload') =>
  () => {
    const img = {};
    Object.defineProperty(img, 'src', {
      set(value) {
        img.loaded = value;
        img[event]();
      },
    });
    return img;
  };

describe('percent', () => {
  it('commence à la part du code et finit à 100', () => {
    expect(percent(0, 4)).toBe(BUNDLE_SHARE);
    expect(percent(2, 4)).toBe(60);
    expect(percent(4, 4)).toBe(100);
  });

  it('ne dépasse jamais 100 et vaut 100 quand il n’y a rien à charger', () => {
    expect(percent(9, 4)).toBe(100);
    expect(percent(0, 0)).toBe(100);
  });
});

describe('render', () => {
  it('met à jour le texte, la barre et la valeur accessible', () => {
    const screen = makeScreen();
    render(screen, 45);
    expect(screen.querySelector('[data-loading-percent]').textContent).toBe('45 %');
    expect(screen.querySelector('[data-loading-bar]').style.transform).toBe('scaleX(0.45)');
    expect(screen.getAttribute('aria-valuenow')).toBe('45');
  });

  it('accepte un écran sans barre ni texte', () => {
    const screen = document.createElement('div');
    render(screen, 10);
    expect(screen.getAttribute('aria-valuenow')).toBe('10');
  });
});

describe('cssUrls', () => {
  it('extrait les adresses avec ou sans guillemets', () => {
    expect(cssUrls(`url("a.png"), url('b.jpg'), url(c.gif)`)).toEqual(['a.png', 'b.jpg', 'c.gif']);
  });

  it('renvoie une liste vide sans image de fond', () => {
    expect(cssUrls('none')).toEqual([]);
    expect(cssUrls('')).toEqual([]);
    expect(cssUrls(undefined)).toEqual([]);
  });
});

describe('waitForImage', () => {
  it('est immédiat pour une image déjà chargée', async () => {
    const img = document.createElement('img');
    Object.defineProperty(img, 'complete', { value: true });
    await expect(waitForImage(img)).resolves.toBeUndefined();
  });

  it('attend le chargement', async () => {
    const img = pendingImage();
    const waiting = waitForImage(img);
    img.dispatchEvent(new Event('load'));
    await expect(waiting).resolves.toBeDefined();
  });

  it('considère une image en erreur comme terminée', async () => {
    const img = pendingImage();
    const waiting = waitForImage(img);
    img.dispatchEvent(new Event('error'));
    await expect(waiting).resolves.toBeDefined();
  });
});

describe('preloadImage', () => {
  it('se résout au chargement', async () => {
    await expect(preloadImage('a.png', instantImage('onload'))).resolves.toBeUndefined();
  });

  it('se résout aussi en cas d’erreur', async () => {
    await expect(preloadImage('a.png', instantImage('onerror'))).resolves.toBeUndefined();
  });

  it('utilise une vraie image par défaut', () => {
    const spy = vi.spyOn(window, 'Image');
    preloadImage('assets/fond.png');
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.results[0].value.getAttribute('src')).toBe('assets/fond.png');
  });
});

describe('waitForContent', () => {
  it('est immédiat si React a déjà rendu', async () => {
    const root = document.createElement('div');
    root.appendChild(document.createElement('main'));
    await expect(waitForContent(root, 1000)).resolves.toBeUndefined();
  });

  it('attend le premier élément, pas un simple texte', async () => {
    const root = document.createElement('div');
    let resolved = false;
    const waiting = waitForContent(root, 1000).then(() => (resolved = true));
    root.appendChild(document.createTextNode('…'));
    await new Promise((r) => setTimeout(r, 0));
    expect(resolved).toBe(false);
    root.appendChild(document.createElement('main'));
    await waiting;
    expect(resolved).toBe(true);
  });

  it('abandonne après le délai maximum', async () => {
    vi.useFakeTimers();
    const root = document.createElement('div');
    const waiting = waitForContent(root, 500);
    vi.advanceTimersByTime(500);
    await expect(waiting).resolves.toBeUndefined();
  });
});

describe('startupTasks', () => {
  it('suit les images, le fond du thème et les polices', () => {
    const root = document.createElement('div');
    root.innerHTML = `<main>
      <img src="assets/a.png"><img src="assets/b.png">
      <img><img src="assets/lazy.png" loading="lazy">
    </main>`;
    const fonts = { ready: Promise.resolve() };
    const tasks = startupTasks(root, {
      win: fakeWin(`url("assets/themes/fond.png")`, fonts),
      createImage: instantImage(),
    });
    // 2 images (sans src et lazy ignorées) + 1 fond + 1 promesse de polices
    expect(tasks).toHaveLength(4);
    expect(tasks[3]).toBe(fonts.ready);
  });

  it('fonctionne sans conteneur, sans police et avec la vraie fenêtre', () => {
    const root = document.createElement('div');
    expect(startupTasks(root, { win: fakeWin() })).toEqual([]);
    expect(Array.isArray(startupTasks(root))).toBe(true);
  });
});

describe('hide', () => {
  it('lance le fondu puis retire l’écran', () => {
    vi.useFakeTimers();
    const screen = makeScreen();
    hide(screen);
    expect(screen.classList.contains('is-done')).toBe(true);
    expect(document.body.contains(screen)).toBe(true);
    vi.advanceTimersByTime(FADE_MS);
    expect(document.body.contains(screen)).toBe(false);
  });
});

describe('startLoadingScreen', () => {
  it('ne fait rien sans écran ou sans racine', async () => {
    await expect(startLoadingScreen()).resolves.toBeUndefined();
    await expect(startLoadingScreen({ screen: makeScreen() })).resolves.toBeUndefined();
  });

  it('avance avec chaque élément chargé, puis disparaît à 100 %', async () => {
    const screen = makeScreen();
    const root = document.createElement('div');
    const img = pendingImage();
    const main = document.createElement('main');
    main.appendChild(img);
    root.appendChild(main);
    const seen = [];
    new MutationObserver(() => seen.push(screen.getAttribute('aria-valuenow'))).observe(screen, {
      attributes: true,
    });

    const started = startLoadingScreen({
      screen,
      root,
      win: fakeWin(`url(assets/fond.png)`),
      createImage: instantImage(),
    });
    await new Promise((r) => setTimeout(r, 0));
    img.dispatchEvent(new Event('load'));
    await started;
    await new Promise((r) => setTimeout(r, 0));

    expect([...new Set(seen)]).toEqual(['20', '60', '100']);
    expect(screen.classList.contains('is-done')).toBe(true);
  });

  it('démarre le jeu quand même si un élément ne se charge jamais', async () => {
    vi.useFakeTimers();
    const screen = makeScreen();
    const root = document.createElement('div');
    root.appendChild(document.createElement('main')).appendChild(pendingImage());
    const started = startLoadingScreen({ screen, root, win: fakeWin(), timeoutMs: 2000 });
    await vi.advanceTimersByTimeAsync(2000);
    await started;
    expect(screen.getAttribute('aria-valuenow')).toBe('100');
    expect(screen.classList.contains('is-done')).toBe(true);
  });

  it('a un délai maximum par défaut raisonnable', () => {
    expect(DEFAULT_TIMEOUT_MS).toBeLessThanOrEqual(10000);
  });
});
