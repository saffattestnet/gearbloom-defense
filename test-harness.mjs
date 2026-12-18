import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('./game/index.html', import.meta.url), 'utf8');
const match = html.match(/<script>([\s\S]*)<\/script>/);
if (!match) throw new Error('script not found');

const listeners = new Map();
function addListener(name, fn) {
  if (!listeners.has(name)) listeners.set(name, []);
  listeners.get(name).push(fn);
}
const gradient = { addColorStop() {} };
const ctx = new Proxy({}, {
  get(target, prop) {
    if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return () => gradient;
    if (prop === 'measureText') return text => ({ width: String(text).length * 7 });
    if (!(prop in target)) target[prop] = () => {};
    return target[prop];
  },
  set(target, prop, value) { target[prop] = value; return true; }
});
const canvas = {
  width: 0, height: 0, style: {},
  getContext: () => ctx,
  addEventListener: addListener,
  focus() {}
};
const storage = new Map();
const sandbox = {
  console, Math, JSON, Object, Array, Set, Map, Number, String, Boolean, Promise,
  performance: { now: () => 0 },
  localStorage: {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, String(value))
  },
  document: {
    getElementById: () => canvas,
    addEventListener: addListener,
    hidden: false
  },
  window: {
    innerWidth: 1920, innerHeight: 1080, devicePixelRatio: 1,
    addEventListener: addListener,
    AudioContext: undefined, webkitAudioContext: undefined
  },
  requestAnimationFrame: () => 1,
  setTimeout: () => 1,
  clearTimeout: () => {}
};
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(match[1] + '\n;globalThis.__test = { state, resetGame, startWave, plantTower, upgradeSelected, rotateSeason, update, draw, TOWERS, ENEMIES, waveComposition, towerStats, resize, get view() { return view; } };', sandbox, { filename: 'index-script.js' });

const t = sandbox.__test;
const assert = (condition, message) => { if (!condition) throw new Error(message); };

t.draw();
assert(t.state.mode === 'title', 'starts at title');
t.resetGame('playing');
assert(t.state.gears === 150 && t.state.core === 20, 'initial resources');

// A sensible opening: two slingers and a frostcap.
t.state.selectedBuild = 0; assert(t.plantTower(1, 0), 'plant slinger 1');
t.state.selectedBuild = 0; assert(t.plantTower(3, 3), 'plant slinger 2');
t.state.selectedBuild = 2; assert(t.plantTower(6, 3), 'plant frostcap');
assert(t.state.towers.length === 3, 'three towers planted');
assert(t.startWave(), 'wave starts');

let frames = 0;
while (t.state.waveActive && frames < 20000) {
  t.update(1 / 30);
  if (frames % 30 === 0) t.draw();
  frames++;
}
console.log('wave1', { frames, seconds: +(frames / 30).toFixed(1), core: t.state.core, gears: t.state.gears, kills: t.state.kills, leaked: t.state.leaked, score: Math.floor(t.state.score) });
assert(!t.state.waveActive, 'wave 1 completes');
assert(t.state.kills > 0, 'towers kill enemies');

// Full-game balance probe with a deterministic, reasonable build order.
t.resetGame('playing');
const buildPlan = [
  [0,1,0],[0,3,3],[3,6,3],[1,4,4],[2,7,4],[0,9,5],
  [3,10,4],[1,6,1],[2,4,1],[0,10,7],[3,7,7],[1,1,4],
  [2,9,1],[0,6,7]
];
let planIndex = 0;
let simSeconds = 0;
let rotateTimer = 0;
while (t.state.mode === 'playing' && simSeconds < 3600) {
  if (!t.state.waveActive) {
    let acted = true;
    while (acted) {
      acted = false;
      if (planIndex < buildPlan.length) {
        const [type, x, y] = buildPlan[planIndex];
        if (t.state.gears >= t.TOWERS[type].cost) {
          t.state.selectedBuild = type;
          if (t.plantTower(x, y)) { planIndex++; acted = true; continue; }
          planIndex++;
        }
      }
      const upgradeable = [...t.state.towers]
        .filter(tower => tower.level < 3)
        .sort((a, b) => a.level - b.level || b.kills - a.kills)[0];
      if (upgradeable) {
        const cost = Math.round(t.TOWERS[upgradeable.type].cost * (upgradeable.level === 1 ? 0.85 : 1.45));
        // Keep a small reserve early; spend freely late.
        if (t.state.gears >= cost + (t.state.wave < 5 ? 35 : 0)) {
          t.state.selectedTower = upgradeable;
          const before = upgradeable.level;
          t.upgradeSelected();
          if (upgradeable.level > before) acted = true;
        }
      }
    }
    if (!t.startWave()) break;
  }
  t.update(0.05);
  simSeconds += 0.05;
  rotateTimer += 0.05;
  if (rotateTimer >= 6 && t.state.enemies.length) {
    rotateTimer = 0;
    t.rotateSeason(true);
  }
  if (Math.round(simSeconds * 20) % 600 === 0) t.draw();
}
console.log('full-game', {
  mode: t.state.mode, wave: t.state.wave, core: t.state.core, gears: t.state.gears,
  kills: t.state.kills, leaked: t.state.leaked, towers: t.state.towers.length,
  levels: t.state.towers.map(tower => tower.level).join(','), score: Math.floor(t.state.score),
  simMinutes: +(simSeconds / 60).toFixed(1)
});
t.draw();
for (const [w,h] of [[1920,1080],[1366,768],[2560,1440],[3440,1440],[1024,640]]) {
  sandbox.window.innerWidth = w; sandbox.window.innerHeight = h;
  t.resize(); t.state.mode = 'title'; t.draw();
  t.state.mode = 'playing'; t.draw();
  t.state.mode = 'help'; t.draw();
  console.log('viewport', w+'x'+h, {panel:t.view.panelW, cell:+t.view.cell.toFixed(1), board:Math.round(t.view.boardW)+'x'+Math.round(t.view.boardH)});
}
console.log('OK');
