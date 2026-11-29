#!/usr/bin/env node
// Mesure du démarrage et de la fluidité du menu principal (mission Performance, DEBT-27).
//
// Pilote un vrai Chrome headless via le protocole DevTools (CDP), sans dépendance npm.
// Usage (depuis CodeWashGame/CodeWashGame, après `npm run build`) :
//   npm run preview -- --port 4173 &
//   npm run perf:measure -- [url] [essais]
// (Node 22 ; avec Node 20, lancer `node --experimental-websocket scripts/perf/measure-startup.mjs`)
//
// Variables : CHROME (chemin du binaire), CPU_SLOWDOWN (défaut 4 : ordinateur d'école lent),
// NET_MBPS (débit simulé en Mbit/s, 0 = sans limite, défaut 0).
//
// Outil de mesure : il n'est pas livré au joueur et n'est pas couvert par les tests unitaires
// (il lui faut un vrai navigateur). Résultats et méthode : docs/PERFORMANCE.md.

import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

if (typeof WebSocket === 'undefined') {
  console.error(
    'Node 22 requis (WebSocket intégré). Avec Node 20 : node --experimental-websocket …',
  );
  process.exit(1);
}

const URL_TO_TEST = process.argv[2] || 'http://localhost:4173/';
const RUNS = Number(process.argv[3] || 5);
const CHROME = process.env.CHROME || 'google-chrome';
const CPU_SLOWDOWN = Number(process.env.CPU_SLOWDOWN || 4);
const NET_MBPS = Number(process.env.NET_MBPS || 0);
const PORT = 9333;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function connect() {
  for (let i = 0; i < 50; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' });
      const { webSocketDebuggerUrl } = await res.json();
      const ws = new WebSocket(webSocketDebuggerUrl);
      await new Promise((ok, ko) => {
        ws.onopen = ok;
        ws.onerror = ko;
      });
      return ws;
    } catch {
      await sleep(200);
    }
  }
  throw new Error('Chrome ne répond pas sur le port de débogage');
}

function client(ws) {
  let id = 0;
  const pending = new Map();
  const listeners = [];
  ws.onmessage = ({ data }) => {
    const msg = JSON.parse(data);
    if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id)(msg);
      pending.delete(msg.id);
    } else if (msg.method) listeners.forEach((l) => l(msg));
  };
  return {
    send: (method, params = {}) =>
      new Promise((ok) => {
        const n = ++id;
        pending.set(n, (msg) => ok(msg.result || { exceptionDetails: msg.error }));
        ws.send(JSON.stringify({ id: n, method, params }));
      }),
    on: (l) => listeners.push(l),
  };
}

// Injecté avant le chargement de la page : note l'instant où quelque chose s'affiche à l'écran
// (écran de chargement ou, à défaut, premier élément rendu par React).
// Le hasard est fixé (graine 42) : les mêmes monstres et les mêmes auras sont affichés à chaque
// essai et dans chaque version, sinon on comparerait des menus différents.
const FIRST_SCREEN = `(() => {
  let seed = 42;
  Math.random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
})();
window.__firstScreen = null;
(function check() {
  const el = document.querySelector('[data-loading-screen]') || document.getElementById('root')?.firstElementChild;
  if (el && el.getBoundingClientRect().width > 0) window.__firstScreen = performance.now();
  else requestAnimationFrame(check);
})();`;

// Exécuté dans la page : attend que le menu soit affiché et que toutes ses images soient chargées.
const WAIT_READY = `new Promise((resolve) => {
  const t0 = performance.now();
  const check = () => {
    const root = document.getElementById('root');
    const imgs = [...document.images];
    // Le menu est visible et cliquable dès que l'écran de chargement commence son fondu.
    const loading = document.querySelector('[data-loading-screen]:not(.is-done)');
    const ready = root && root.querySelector('img') && !loading && imgs.every((i) => i.complete);
    if (ready || performance.now() - t0 > 60000) {
      resolve({
        fcp: window.__firstScreen,
        ready: performance.now(),
        images: imgs.length,
      });
    } else requestAnimationFrame(check);
  };
  check();
})`;

// Exécuté dans la page : images par seconde et pire image pendant 5 s sur le menu.
const MEASURE_FPS = `new Promise((resolve) => {
  const frames = [];
  let last = performance.now();
  const start = last;
  const tick = (now) => {
    frames.push(now - last);
    last = now;
    if (now - start < 5000) requestAnimationFrame(tick);
    else {
      const sorted = [...frames].sort((a, b) => a - b);
      resolve({
        fps: frames.length / ((now - start) / 1000),
        p95: sorted[Math.floor(sorted.length * 0.95)],
        jank: frames.filter((f) => f > 50).length,
      });
    }
  };
  requestAnimationFrame(tick);
})`;

// Exécuté dans la page : 3 clics sur la flèche droite du carrousel. Mesure le délai entre le clic
// et l'image suivante, et la régularité des images pendant l'animation des cartes.
const MEASURE_CAROUSEL = `new Promise((resolve) => {
  const button = document.querySelector('svg.animate-chevron-right')?.closest('button');
  if (!button) return resolve({ clickToFrame: null, navP95: null, navJank: null });
  const frames = [];
  const delays = [];
  let last = performance.now();
  let running = true;
  const tick = (now) => {
    frames.push(now - last);
    last = now;
    if (running) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  let clicks = 0;
  const clickOnce = () => {
    const t = performance.now();
    button.click();
    requestAnimationFrame(() => setTimeout(() => delays.push(performance.now() - t)));
    if (++clicks < 3) setTimeout(clickOnce, 800);
    else
      setTimeout(() => {
        running = false;
        const sorted = [...frames].sort((a, b) => a - b);
        resolve({
          clickToFrame: delays.reduce((a, b) => a + b, 0) / delays.length,
          navP95: sorted[Math.floor(sorted.length * 0.95)],
          navJank: frames.filter((f) => f > 50).length,
        });
      }, 800);
  };
  setTimeout(clickOnce, 200);
})`;

async function runOnce(cdp) {
  let bytes = 0;
  let requests = 0;
  cdp.on((m) => {
    if (m.method === 'Network.loadingFinished') {
      bytes += m.params.encodedDataLength;
      requests++;
    }
  });
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Network.clearBrowserCache');
  if (NET_MBPS > 0) {
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 20,
      downloadThroughput: (NET_MBPS * 1024 * 1024) / 8,
      uploadThroughput: (NET_MBPS * 1024 * 1024) / 8,
    });
  }
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU_SLOWDOWN });
  await cdp.send('Runtime.enable');
  await cdp.send('Page.enable');
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: FIRST_SCREEN });
  const domReady = new Promise((ok) =>
    cdp.on((m) => m.method === 'Page.domContentEventFired' && ok()),
  );
  await cdp.send('Page.navigate', { url: URL_TO_TEST });
  await domReady;
  const ready = await cdp.send('Runtime.evaluate', {
    expression: WAIT_READY,
    awaitPromise: true,
    returnByValue: true,
  });
  if (ready.exceptionDetails || !ready.result.value) {
    throw new Error(
      `Mesure impossible : ${JSON.stringify(ready.exceptionDetails || ready.result)}`,
    );
  }
  const atReady = { bytes, requests };
  await cdp.send('Performance.enable');
  const metrics = async () =>
    Object.fromEntries(
      (await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]),
    );
  const i0 = await metrics();
  const fps = await cdp.send('Runtime.evaluate', {
    expression: MEASURE_FPS,
    awaitPromise: true,
    returnByValue: true,
  });
  const bytesAfter5s = bytes;
  const i1 = await metrics();
  const m0 = await metrics();
  const nav = await cdp.send('Runtime.evaluate', {
    expression: MEASURE_CAROUSEL,
    awaitPromise: true,
    returnByValue: true,
  });
  const m1 = await metrics();
  const delta = (k) => (m1[k] - m0[k]) * 1000;
  return {
    ...ready.result.value,
    ...fps.result.value,
    ...nav.result.value,
    navStyle: delta('RecalcStyleDuration'),
    navLayout: delta('LayoutDuration'),
    navScript: delta('ScriptDuration'),
    navTask: delta('TaskDuration'),
    idleStyle: (i1.RecalcStyleDuration - i0.RecalcStyleDuration) * 1000,
    idleTask: (i1.TaskDuration - i0.TaskDuration) * 1000,
    ...atReady,
    bytesAfter5s,
  };
}

const median = (xs) => {
  const ok = xs.filter((x) => typeof x === 'number');
  return ok.length ? [...ok].sort((a, b) => a - b)[Math.floor(ok.length / 2)] : NaN;
};

const results = [];
for (let i = 0; i < RUNS; i++) {
  const profile = mkdtempSync(join(tmpdir(), 'perf-chrome-'));
  const chrome = spawn(
    CHROME,
    [
      '--headless=new',
      `--remote-debugging-port=${PORT}`,
      `--user-data-dir=${profile}`,
      '--no-first-run',
      '--autoplay-policy=no-user-gesture-required',
      '--window-size=1280,720',
      'about:blank',
    ],
    { stdio: 'ignore' },
  );
  try {
    const ws = await connect();
    results.push(await runOnce(client(ws)));
    ws.close();
  } finally {
    chrome.kill();
    await sleep(300);
    rmSync(profile, { recursive: true, force: true });
  }
}

if (process.env.RAW) console.log(JSON.stringify(results));
const mb = (b) => (b / 1024 / 1024).toFixed(1);
const row = (label, key, fmt) =>
  console.log(`${label.padEnd(36)} ${fmt(median(results.map((r) => r[key])))}`);
console.log(
  `URL ${URL_TO_TEST} · ${RUNS} essais · CPU ÷${CPU_SLOWDOWN} · réseau ${NET_MBPS || '∞'} Mbit/s (médianes)`,
);
row('Premier écran affiché', 'fcp', (v) => `${Math.round(v)} ms`);
row('Menu prêt (images chargées)', 'ready', (v) => `${Math.round(v)} ms`);
row('Images dans la page', 'images', (v) => `${v}`);
row("Téléchargé jusqu'au menu prêt", 'bytes', (v) => `${mb(v)} Mo`);
row("Requêtes jusqu'au menu prêt", 'requests', (v) => `${v}`);
row('Téléchargé après 5 s de menu', 'bytesAfter5s', (v) => `${mb(v)} Mo`);
row('Images par seconde sur le menu', 'fps', (v) => `${v.toFixed(1)}`);
row('Image la plus lente (95e centile)', 'p95', (v) => `${v.toFixed(1)} ms`);
row('Saccades (> 50 ms) en 5 s', 'jank', (v) => `${v}`);
row('Menu au repos : calcul des styles (5 s)', 'idleStyle', (v) => `${v.toFixed(0)} ms`);
row('Menu au repos : thread principal (5 s)', 'idleTask', (v) => `${v.toFixed(0)} ms`);
row('Carrousel : clic → image suivante', 'clickToFrame', (v) => `${v.toFixed(1)} ms`);
row('Carrousel : image 95e centile', 'navP95', (v) => `${v.toFixed(1)} ms`);
row('Carrousel : saccades (> 50 ms)', 'navJank', (v) => `${v}`);
row('Carrousel : calcul des styles (3 clics)', 'navStyle', (v) => `${v.toFixed(0)} ms`);
row('Carrousel : mise en page (3 clics)', 'navLayout', (v) => `${v.toFixed(0)} ms`);
row('Carrousel : JavaScript (3 clics)', 'navScript', (v) => `${v.toFixed(0)} ms`);
row('Carrousel : thread principal occupé', 'navTask', (v) => `${v.toFixed(0)} ms`);
