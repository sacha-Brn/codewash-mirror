import { describe, it, expect, vi } from 'vitest';

// Point d'entrée : on vérifie le câblage, sans monter le vrai jeu.
const render = vi.fn();
vi.mock('react-dom/client', () => ({ default: { createRoot: vi.fn(() => ({ render })) } }));
vi.mock('../App.jsx', () => ({ default: () => null }));
vi.mock('../bugReport/logCollector', () => ({
  appLogCollector: {},
  installLogCollector: vi.fn(),
}));
vi.mock('../loading/loadingScreen', () => ({ startLoadingScreen: vi.fn() }));

describe('main.jsx', () => {
  it('monte le jeu dans #root et confie l’écran de chargement au module dédié', async () => {
    document.body.innerHTML = '<div data-loading-screen></div><div id="root"></div>';
    await import('../main.jsx');

    const ReactDOM = (await import('react-dom/client')).default;
    const { startLoadingScreen } = await import('../loading/loadingScreen');
    const { installLogCollector } = await import('../bugReport/logCollector');
    const root = document.getElementById('root');

    expect(installLogCollector).toHaveBeenCalledTimes(1);
    expect(ReactDOM.createRoot).toHaveBeenCalledWith(root);
    expect(render).toHaveBeenCalledTimes(1);
    expect(startLoadingScreen).toHaveBeenCalledWith({
      screen: document.querySelector('[data-loading-screen]'),
      root,
    });
  });
});
