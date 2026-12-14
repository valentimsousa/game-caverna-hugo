// Testes da lógica e simulação de equilíbrio: node test/sim.js
require('../js/core.js');
const U = globalThis.UgoCore;
const assert = require('assert');

// 1. determinismo
const a = U.newGame(U.dailyConfig('20261214')), b = U.newGame(U.dailyConfig('20261214'));
assert.deepStrictEqual(a.grid.map(x => x && x.type), b.grid.map(x => x && x.type));
assert.deepStrictEqual(a.waves[9].spawns, b.waves[9].spawns);
console.log('ok  mesma semente = mesmo mapa e ondas');

// 2. não deixa fechar o caminho
{
  const g = U.newGame(U.freeConfig(1)); g.bones = 9999;
  for (let r = 0; r < U.ROWS; r++) for (let c = 0; c < U.COLS; c++) if (g.grid[r * U.COLS + c]?.obstacle) g.grid[r * U.COLS + c] = null;
  g.fields = U.computeFields(g.grid);
  for (let c = 0; c < 8; c++) assert(U.place(g, c, 6, 'estacas').ok);
  const p = U.canPlace(g, 8, 6, 'estacas');
  assert(!p.ok && /caminho/.test(p.why));
  console.log('ok  recusa fechar o caminho:', p.why);
}

// 3. bots
function play(cfg, bot) {
  const g = U.newGame(cfg);
  let guard = 0;
  while (!g.over && guard++ < 200000) {
    if (g.state === 'build') { bot(g); U.startWave(g); }
    U.update(g, 1 / 30);
    if (g.state === 'wave' && g.meat < 20) U.grito(g);
  }
  return g;
}
const tryPlace = (g, c, r, t) => U.place(g, c, r, t).ok;

// bot ingénuo: põe caçadores à beira do caminho, sem labirinto
function naive(g) {
  const path = U.currentPath(g).slice(1, -2);
  for (const [pc, pr] of path) for (const [dc, dr] of [[1, 0], [-1, 0]]) {
    if (g.bones < 60) return;
    tryPlace(g, pc + dc, pr, 'cacador');
  }
}
// bot com labirinto em serpentina + xamã + upgrades
const plan = [];
for (const [r, gapLeft] of [[2, false], [5, true], [8, false], [11, true]]) {
  const cols = gapLeft ? [2, 3, 4, 5, 6, 7, 8] : [0, 1, 2, 3, 4, 5, 6];
  for (const c of cols) plan.push([c, r]);
}
const towerSpots = [[2, 2, 'cacador'], [4, 2, 'cacador'], [3, 5, 'fogueira'], [1, 8, 'arqueira'], [5, 5, 'bruto'], [3, 2, 'xama'], [4, 8, 'fogueira'], [6, 8, 'cacador'], [5, 11, 'bruto'], [8, 5, 'arqueira'], [4, 11, 'xama'], [3, 11, 'arqueira'], [6, 2, 'cacador'], [2, 5, 'cacador'], [2, 8, 'bruto'], [6, 11, 'arqueira']];
function smart(g) {
  const spot = ([c, r, t]) => {
    const i = r * U.COLS + c, cur = g.grid[i];
    if (cur && cur.obstacle) return true;
    if (cur && cur.type === t) return true;
    if (g.bones < U.costOf(g, t)) return false;
    if (cur && cur.type === 'estacas') U.sell(g, cur);
    return tryPlace(g, c, r, t) || true;
  };
  for (const s of towerSpots.slice(0, 2)) if (!spot(s)) return;
  for (const [c, r] of plan) { if (g.bones < 10) return; if (!g.grid[r * U.COLS + c]) tryPlace(g, c, r, 'estacas'); }
  for (const s of towerSpots.slice(2)) if (!spot(s)) break;
  for (const t of g.towers) {
    if (t.type === 'estacas') continue;
    const c = U.upgradeCost(t);
    if (c != null && g.bones >= c + 20) U.upgrade(g, t);
    else if (c == null && !t.spec && U.TOWERS[t.type].specs.length && g.bones >= U.TOWERS[t.type].specs[0].c + 20) U.specialize(g, t, U.TOWERS[t.type].specs[t.id % 2].id);
  }
}

if (process.env.DBG) { module.exports = { play, smart, naive }; return; }
const days = ['20261214', '20261215', '20261216', '20261217', '20261218'];
for (const [name, bot] of [['ingénuo', naive], ['labirinto', smart]]) {
  const res = [];
  for (const d of days) { const g = play(U.dailyConfig(d), bot); res.push(g.won ? `venceu(${g.meat})` : `onda ${g.wave}`); }
  for (const s of [11, 22, 33]) { const g = play(U.freeConfig(s), bot); res.push(g.won ? `venceu(${g.meat})` : `onda ${g.wave}`); }
  console.log(name.padEnd(10), res.join('  '));
}
for (const ch of U.CHALLENGES) { const g = play(U.challengeConfig(ch.id), smart); console.log('desafio', ch.id.padEnd(8), g.won ? `venceu(${g.meat})` : `onda ${g.wave}`); }
