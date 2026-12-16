// Testes da lógica e simulação de equilíbrio: node test/sim.js
require('../js/core.js');
const U = globalThis.UgoCore;
const assert = require('assert');

// 1. determinismo
const a = U.newGame(U.dailyConfig('20261214')), b = U.newGame(U.dailyConfig('20261214'));
assert.deepStrictEqual(a.grid.map(x => x && x.type), b.grid.map(x => x && x.type));
assert.deepStrictEqual(a.waves[9].spawns, b.waves[9].spawns);
console.log('ok  mesma semente = mesmo mapa e ondas');
{ const g = U.newGame(U.infiniteConfig()); for (let n = 1; n <= 30; n++) { U.startWave(g); g.state = 'build'; } assert(g.waves.slice(0, 30).every(w => w.spawns.length > 0), 'nenhuma onda vazia'); console.log('ok  modo infinito: nenhuma onda vazia'); }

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

// 3. barreiras: as defesas atrás das estacas não levam dentadas, só a barreira
{
  const g = U.newGame(U.infiniteConfig(5)); g.bones = 99999; g.rules.maxTowers = 99;
  for (let i = 0; i < U.N; i++) if (g.grid[i]?.obstacle) g.grid[i] = null;
  g.fields = U.computeFields(g.grid);
  // caminho direito pela coluna 4: estacas nas colunas 3 e 5, caçadores atrás (colunas 2 e 6)
  for (let r = 1; r < 13; r++) { for (let c = 0; c < U.COLS; c++) if (c !== 4 && c !== 3 && c !== 5 && c !== 2 && c !== 6) U.place(g, c, r, 'estacas'); }
  for (let r = 2; r < 12; r++) { U.place(g, 3, r, 'estacas'); U.place(g, 5, r, 'estacas'); }
  for (let r = 3; r < 11; r += 2) { U.place(g, 2, r, 'cacador'); U.place(g, 6, r, 'cacador'); }
  let k = 0;
  while (g.wave < 6 && k++ < 2e5) { if (g.state === 'build') U.startWave(g); U.update(g, 1 / 30); g.lives = 3; }
  const hunters = g.towers.filter(t => t.type === 'cacador'), walls = g.towers.filter(t => t.type === 'estacas' && (t.c === 3 || t.c === 5));
  assert(hunters.length === 8 && hunters.every(t => t.hp === U.maxHpOf(t)), 'defesas atrás da barreira não se magoam');
  assert(walls.some(t => t.hp < U.maxHpOf(t)) || walls.length < 20, 'a barreira leva as dentadas');
  console.log('ok  barreira protege: caçadores intactos, estacas mordidas', walls.filter(t => t.hp < U.maxHpOf(t)).length, 'de', walls.length);
}

// 4. bots
function play(cfg, bot) {
  const g = U.newGame(cfg);
  let guard = 0;
  while (!g.over && guard++ < 300000) {
    if (g.state === 'build') { bot(g); U.startWave(g); }
    U.update(g, 1 / 30);
    if (g.pendingCards) U.applyCard(g, g.pendingCards[0]);
    if (bot.mid && g.state === 'wave' && guard % 30 === 0) bot.mid(g);
    if (g.state === 'wave' && g.enemies.some(e => e.y > 10)) U.grito(g);
  }
  return g;
}
const tryPlace = (g, c, r, t) => U.place(g, c, r, t).ok;
const can = (g, t) => !U.allowed(g, t);

// bot ingénuo: só caçadores à beira do caminho, sem labirinto nem melhorias
function naive(g) {
  const path = U.currentPath(g).slice(1, -2);
  for (const [pc, pr] of path) for (const [dc, dr] of [[1, 0], [-1, 0]]) {
    if (g.bones < 60) return;
    tryPlace(g, pc + dc, pr, 'cacador');
  }
}

// bot esperto: labirinto em serpentina, defesas onde cobrem mais caminho, melhorias
const MAZE = [];
for (const [r, gapLeft] of [[2, false], [5, true], [8, false], [11, true]]) {
  const cols = gapLeft ? [2, 3, 4, 5, 6, 7, 8] : [0, 1, 2, 3, 4, 5, 6];
  for (const c of cols) MAZE.push([c, r]);
}
function coverage(g, c, r, range) {
  let n = 0;
  for (const [pc, pr] of U.currentPath(g)) if (Math.hypot(pc - c, pr - r) <= range) n++;
  return n;
}
function bestSpot(g, type) {
  const d = U.TOWERS[type], range = (d.lv[0].range || 1.5);
  const onPath = new Set(U.currentPath(g).map(([c, r]) => r * U.COLS + c));
  let best = null, bv = -1;
  for (let r = 1; r < U.ROWS - 1; r++) for (let c = 0; c < U.COLS; c++) {
    const i = r * U.COLS + c;
    if (g.grid[i] || g.traps[i]) continue;
    if (type === 'fosso') { if (!onPath.has(i)) continue; const v = r + Math.random() * .1; if (v > bv) { bv = v; best = [c, r]; } continue; }
    if (onPath.has(i)) continue;
    const airCov = d.air ? Array.from({ length: 10 }, (_, k) => [4, 3 + k]).filter(([x, y]) => Math.hypot(x - c, y - r) <= range).length * 2 : 0;
    let v = airCov + (type === 'xama' ? g.towers.filter(t => t.type !== 'estacas' && t.type !== 'xama' && Math.max(Math.abs(t.c - c), Math.abs(t.r - r)) <= 1).length : coverage(g, c, r, range));
    if (v > bv && U.canPlace(g, c, r, type).ok) { bv = v; best = [c, r]; }
  }
  return best;
}
const ORDER = ['cacador', 'cacador', 'fogueira', 'fosso', 'bruto', 'arqueira', 'cacador', 'redeira', 'fogueira', 'xama', 'bruto', 'arqueira', 'fosso', 'cacador', 'redeira', 'xama', 'bruto', 'arqueira', 'fogueira', 'cacador'];
function mazeRow(g, k) {
  for (const [c, r] of MAZE.slice(k * 7, k * 7 + 7)) if (!g.grid[r * U.COLS + c] && !g.traps[r * U.COLS + c]) tryPlace(g, c, r, 'estacas');
}
// repara as defesas partidas logo, e as feridas quando sobram ossos
smart.mid = g => { for (const t of g.towers) if (t.broken || U.hpFrac(t) < .4) U.repair(g, t); };
function smart(g) {
  U.repairAll(g);
  if (g._rows == null) { g._rows = 0; g._k = 0; }
  if (g._lv !== g.cfg.level) { g._lv = g.cfg.level; g._k = 0; } // no modo infinito abrem defesas novas: volta a percorrer a lista
  // labirinto: uma fila de estacas de cada vez, enquanto houver ossos para defesas
  for (let guard = 0; guard < 60; guard++) {
    const nT = g.towers.filter(t => t.type !== 'estacas').length;
    if (g._rows < 4 && g._rows <= nT / 3 && g.bones >= 70) { mazeRow(g, g._rows); g._rows++; continue; }
    const towers = g.towers.filter(t => t.type !== 'estacas');
    let up = null, uc = Infinity;
    for (const t of towers) { const c = U.upgradeCost(g, t); if (c != null && c < uc) { uc = c; up = t; } }
    const wantMore = towers.length < 3 + g.wave * 1.2 + (g.cfg.off || 0) * .3;
    const OR = g._order || ORDER;
    let next = null; while (g._k < OR.length && !can(g, OR[g._k])) g._k++;
    if (g._k < OR.length) next = OR[g._k];
    // voadores na próxima onda e nada que lhes acerte? primeiro uma arqueira ou redeira
    const nw = g.waves[g.wave];
    const air = towers.filter(t => U.TOWERS[t.type].air).length;
    if (nw && (nw.preview.abutre || nw.preview.corvo) && air < 1 + g.wave / 3) {
      const a = ['arqueira', 'redeira'].find(t => can(g, t));
      if (a) { if (g.bones >= U.costOf(g, a)) { const s = bestSpot(g, a); if (s && tryPlace(g, s[0], s[1], a)) continue; } else if (air === 0) break; }
    }
    if (next && (wantMore || !up) && g.bones >= U.costOf(g, next)) {
      const s = bestSpot(g, next); g._k++;
      if (s) tryPlace(g, s[0], s[1], next);
      continue;
    }
    if (up && g.bones >= uc) { U.upgrade(g, up); continue; }
    if (g.cfg.specs) {
      const t = towers.find(t => !t.spec && U.upgradeCost(g, t) == null && U.TOWERS[t.type].specs.length && g.bones >= U.TOWERS[t.type].specs[t.id % 2].c);
      if (t) { U.specialize(g, t, U.TOWERS[t.type].specs[t.id % 2].id); continue; }
    }
    break;
  }
}

// só arqueiras (caçadores enquanto não abrem): para ver se um tipo sozinho chega
function archer(g) { g._order = Array(60).fill(can(g, 'arqueira') ? 'arqueira' : 'cacador'); smart(g); }
archer.mid = smart.mid;
if (process.env.DBG) { module.exports = { play, smart, naive, archer }; return; }
const res = x => x.won ? `★${x.stars}` : `✗${x.wave}`;
console.log('nível      ' + Array.from({ length: U.LEVELS }, (_, i) => String(i + 1).padStart(3)).join(' '));
// aventura contínua: as defesas e os ossos passam de nível para nível (até 3 tentativas por nível)
for (const [name, bot] of [['ingénuo', naive], ['esperto', smart]]) {
  const out = []; let carry = null;
  for (let L = 1; L <= U.LEVELS; L++) {
    let g, tries = 0;
    do { g = play(Object.assign(U.levelConfig(L), { carry }), bot); tries++; } while (!g.won && tries < 3);
    out.push((res(g) + (g.won && tries > 1 ? "'" : '')).padStart(3));
    if (!g.won) break;
    carry = U.makeCarry(g);
  }
  console.log(name.padEnd(10), out.join(' '));
}
const days = ['20261214', '20261215', '20261216', '20261217', '20261218'];
console.log('dia        ', days.map(d => res(play(U.dailyConfig(d), smart))).join('  '), ' livre', [11, 22, 33].map(s => res(play(U.freeConfig(s), smart))).join(' '));
for (const ch of U.CHALLENGES) console.log('desafio', ch.id.padEnd(8), res(play(U.challengeConfig(ch.id), smart)));
// modo infinito: até que onda chega cada bot
for (const [name, bot] of [['ingénuo', naive], ['esperto', smart], ['arqueiras', archer]]) {
  const g = play(U.infiniteConfig(), bot);
  console.log('infinito', name.padEnd(8), 'onda', g.wave, 'nível', g.cfg.level, 'pontos', g.score, 'dentes', U.dentesGanhos(g), 'cartas', (g.cards || []).join(','));
}
// com todas as melhorias permanentes compradas
{
  const perm = {}; for (const p of U.PERM) perm[p.id] = p.max;
  const g = play(Object.assign(U.infiniteConfig(), { perm }), smart);
  console.log('infinito esperto + melhorias máximas: onda', g.wave, 'nível', g.cfg.level);
}

// bónus "tudo recuperado": no nível de prémio repara tudo e devolve as vidas
{
  const g = U.newGame(U.infiniteConfig(7));
  U.place(g, 3, 5, 'cacador');
  while (g.level < 2) { U.startWave(g); g.state = 'build'; g.active = []; }
  const t = g.towers[0]; t.hp = 0; t.broken = true; g.lives = 1; g.events.length = 0;
  while (g.level < U.RESTAURO_CADA) { U.startWave(g); g.state = 'build'; g.active = []; }
  const ev = g.events.find(e => e.t === 'restauro');
  assert(ev && ev.por === 'nivel', 'restauro no nível de prémio');
  assert(!t.broken && U.hpFrac(t) === 1 && g.lives === g.maxLives, 'tudo recuperado');
  console.log('ok  nível de prémio: tudo recuperado');
}

// cansaço: só depois de andar mais do que o caminho mais curto
{
  const g = U.newGame(U.infiniteConfig(7)), e = { walked: g.basePath, fly: false };
  assert(U.cansaco(g, e) === 0, 'sem cansaço no caminho curto');
  e.walked = g.basePath + 10; assert(Math.abs(U.cansaco(g, e) - .25) < 1e-9, '10 casas a mais = 25%');
  e.walked = g.basePath + 100; assert(U.cansaco(g, e) === .4, 'máximo 40%');
  assert(U.cansaco(g, { walked: 999, fly: true }) === 0, 'aves não se cansam');
  console.log('ok  cansaço dos animais');
}
