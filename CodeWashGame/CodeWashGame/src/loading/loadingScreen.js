// Écran de chargement avec pourcentage (mission Performance, DEBT-27).
//
// L'écran est écrit directement dans index.html : il s'affiche dès que la page arrive, avant même
// le téléchargement du code JavaScript. Ce module prend le relais une fois le code chargé :
//   1. le code est chargé            -> BUNDLE_SHARE % ;
//   2. React affiche le menu (caché sous l'écran de chargement) ;
//   3. chaque image du menu, l'image de fond du thème et la police chargées font avancer le reste ;
//   4. à 100 %, l'écran s'efface en fondu et le menu apparaît, complet.
// Une image qui échoue compte comme terminée, et au-delà de `timeoutMs` le jeu démarre quand même :
// l'écran de chargement ne doit jamais bloquer le joueur.
//
// Le pourcentage est la part des éléments du démarrage déjà prêts. Guide : docs/PERFORMANCE.md.

export const BUNDLE_SHARE = 20;
export const DEFAULT_TIMEOUT_MS = 10000;
export const FADE_MS = 300;

/** Pourcentage affiché quand `done` éléments sur `total` sont prêts (le code compte pour BUNDLE_SHARE). */
export function percent(done, total) {
  if (total <= 0) return 100;
  const ratio = Math.min(done, total) / total;
  return Math.round(BUNDLE_SHARE + (100 - BUNDLE_SHARE) * ratio);
}

/** Met à jour la barre, le texte et l'attribut d'accessibilité de l'écran de chargement. */
export function render(screen, value) {
  const label = screen.querySelector('[data-loading-percent]');
  const bar = screen.querySelector('[data-loading-bar]');
  if (label) label.textContent = `${value} %`;
  if (bar) bar.style.transform = `scaleX(${value / 100})`;
  screen.setAttribute('aria-valuenow', String(value));
}

/** Extrait les adresses des `url(...)` d'une valeur CSS `background-image`. */
export function cssUrls(backgroundImage) {
  return [...(backgroundImage || '').matchAll(/url\(\s*(['"]?)(.*?)\1\s*\)/g)].map(
    ([, , url]) => url,
  );
}

/** Promesse résolue quand l'image du DOM est chargée ou en erreur. */
export function waitForImage(img) {
  if (img.complete) return Promise.resolve();
  return new Promise((resolve) => {
    img.addEventListener('load', resolve, { once: true });
    img.addEventListener('error', resolve, { once: true });
  });
}

/** Promesse résolue quand l'image `src` est chargée ou en erreur. */
export function preloadImage(src, createImage = () => new Image()) {
  return new Promise((resolve) => {
    const img = createImage();
    img.onload = resolve;
    img.onerror = resolve;
    img.src = src;
  });
}

/** Promesse résolue quand `root` contient un premier élément rendu par React. */
export function waitForContent(root, timeoutMs) {
  if (root.firstElementChild) return Promise.resolve();
  return new Promise((resolve) => {
    const observer = new MutationObserver(() => {
      if (!root.firstElementChild) return;
      observer.disconnect();
      clearTimeout(timer);
      resolve();
    });
    const timer = setTimeout(() => {
      observer.disconnect();
      resolve();
    }, timeoutMs);
    observer.observe(root, { childList: true });
  });
}

/** Tout ce que le menu doit avoir chargé avant d'être montré : images, fond du thème, polices. */
export function startupTasks(root, { win = window, createImage } = {}) {
  const images = [...root.querySelectorAll('img')].filter(
    (img) => img.getAttribute('src') && img.getAttribute('loading') !== 'lazy',
  );
  const container = root.firstElementChild;
  const backgrounds = container ? cssUrls(win.getComputedStyle(container).backgroundImage) : [];
  const fonts = win.document.fonts ? [win.document.fonts.ready] : [];
  return [
    ...images.map(waitForImage),
    ...backgrounds.map((src) => preloadImage(src, createImage)),
    ...fonts,
  ];
}

/** Efface l'écran de chargement en fondu, puis le retire de la page. */
export function hide(screen) {
  screen.classList.add('is-done');
  setTimeout(() => screen.remove(), FADE_MS);
}

/**
 * Suit le démarrage du jeu et pilote l'écran de chargement.
 * Renvoie une promesse résolue quand l'écran commence à s'effacer.
 */
export async function startLoadingScreen({
  screen,
  root,
  win = window,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  createImage,
} = {}) {
  if (!screen || !root) return;
  render(screen, BUNDLE_SHARE);

  let timer;
  const deadline = new Promise((resolve) => {
    timer = setTimeout(resolve, timeoutMs);
  });

  const tracked = (async () => {
    await waitForContent(root, timeoutMs);
    const tasks = startupTasks(root, { win, createImage });
    let done = 0;
    await Promise.all(
      tasks.map((task) =>
        Promise.resolve(task).then(() => {
          done += 1;
          render(screen, percent(done, tasks.length));
        }),
      ),
    );
  })();

  await Promise.race([tracked, deadline]);
  clearTimeout(timer);
  render(screen, 100);
  hide(screen);
}
