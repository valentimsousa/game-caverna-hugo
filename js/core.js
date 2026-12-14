/* Caverna do Ugo — lógica do jogo (sem DOM; corre também em Node para testes) */
(function (root) {
  'use strict';

  const COLS = 9, ROWS = 13, N = COLS * ROWS;
  const ENTRY = 4, EXIT = 12 * COLS + 4; // células (índices)
  const TOTAL_WAVES = 20;

  /* ---------- aleatório com semente ---------- */
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hashStr(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  /* ---------- defesas ---------- */
  const TOWERS = {
    cacador: {
      n: 'Caçador', cost: 50, kind: 'lanca', air: false,
      lv: [{ dmg: 14, rate: 1.2, range: 2.8, t: 'Atira uma lança de cada vez' }, { c: 45, dmg: 21, rate: 1.3, range: 3, fast: 1, t: 'Lança pesada: mais dano e mais rápida' }, { c: 70, dmg: 26, rate: 1.4, range: 3.2, fast: 1, pierce: 2, t: 'A lança atravessa e acerta em mais 2 animais' }],
      specs: [{ id: 'dupla', n: 'Lança Dupla', d: 'Atira 2 lanças a 2 animais', c: 120 }, { id: 'fogo', n: 'Lança de Fogo', d: 'Lança em chamas: queima 3 s', c: 140 }]
    },
    fogueira: {
      n: 'Fogueira', cost: 70, kind: 'aura', air: false,
      lv: [{ dps: 10, slow: .3, range: 1.5, t: 'Chamas que queimam e abrandam' }, { c: 55, dps: 15, slow: .35, range: 1.6, t: 'Fogo maior, a deitar faíscas' }, { c: 80, dps: 18, slow: .4, range: 1.8, pulse: 30, t: 'Labareda: explode em fogo a cada 2,5 s' }],
      specs: [{ id: 'grande', n: 'Grande Fogueira', d: 'Maior, mais quente e labaredas fortes', c: 150 }, { id: 'tochas', n: 'Tochas', d: 'Tochas à volta: abranda 65%', c: 130 }]
    },
    bruto: {
      n: 'Bruto das Pedras', cost: 90, kind: 'pedra', air: false,
      lv: [{ dmg: 30, rate: .5, range: 2.2, splash: .9, t: 'Atira uma pedra que esmaga um grupo' }, { c: 70, dmg: 45, rate: .55, range: 2.3, splash: 1, t: 'Pedregulho maior e mais pesado' }, { c: 100, dmg: 55, rate: .6, range: 2.4, splash: 1.1, frags: 3, t: 'O pedregulho parte-se em 3 lascas ao cair' }],
      specs: [{ id: 'avalanche', n: 'Avalanche', d: 'Atira 3 pedregulhos de uma vez', c: 170 }, { id: 'atordoa', n: 'Pancada', d: 'Onda de choque: atordoa 1 s', c: 150 }]
    },
    arqueira: {
      n: 'Arqueira', cost: 80, kind: 'flecha', air: true, airMult: 2,
      lv: [{ dmg: 14, rate: 1.2, range: 3.4, t: 'Atira uma flecha de cada vez' }, { c: 60, dmg: 11, rate: 1.3, range: 3.6, shots: 2, t: 'Rajada: 2 flechas seguidas' }, { c: 85, dmg: 12, rate: 1.4, range: 3.9, shots: 2, targets: 3, t: 'Leque: rajadas para 3 animais ao mesmo tempo' }],
      specs: [{ id: 'rapida', n: 'Flechas Rápidas', d: 'Dispara o dobro das rajadas', c: 150 }, { id: 'certeira', n: 'Flecha Certeira', d: 'Uma flecha enorme que atravessa tudo', c: 160 }]
    },
    xama: {
      n: 'Xamã', cost: 100, kind: 'buff',
      lv: [{ buff: .25, t: 'O tambor dá +25% às defesas vizinhas' }, { c: 80, buff: .35, t: 'Tambor mais forte: +35%' }, { c: 110, buff: .5, t: 'Espíritos: +50% às vizinhas' }],
      specs: [{ id: 'ritmo', n: 'Ritmo', d: 'Também +25% cadência', c: 160 }, { id: 'espiritos', n: 'Espíritos', d: 'Chega a 2 casas', c: 170 }]
    },
    estacas: { n: 'Estacas', cost: 10, kind: 'wall', lv: [{}], specs: [] }
  };
  const TOWER_ORDER = ['cacador', 'fogueira', 'bruto', 'arqueira', 'xama', 'estacas'];

  /* ---------- animais ---------- */
  const ENEMIES = {
    lobo:   { n: 'Lobo', hp: 28, spd: 1.45, armor: 0, bones: 4, meat: 1, size: .85, gap: .45 },
    javali: { n: 'Javali', hp: 90, spd: 1.15, armor: .2, bones: 5, meat: 1, size: .9, gap: .9 },
    tigre:  { n: 'Tigre dentes-de-sabre', hp: 75, spd: 1.5, armor: 0, bones: 6, meat: 1, size: 1, jump: true, gap: 1 },
    urso:   { n: 'Urso das cavernas', hp: 220, spd: .8, armor: .5, bones: 10, meat: 2, size: 1.15, gap: 1.5 },
    abutre: { n: 'Abutre', hp: 48, spd: 1.3, armor: 0, bones: 5, meat: 1, size: 1.2, fly: true, gap: 1 },
    mamute: { n: 'Mamute', hp: 700, spd: .5, armor: .3, bones: 60, meat: 5, size: 1.6, boss: true, gap: 3 }
  };
  const ENEMY_ORDER = ['lobo', 'javali', 'tigre', 'urso', 'abutre', 'mamute'];

  /* ---------- desafios ---------- */
  const CHALLENGES = [
    { id: 'semfogo', n: 'Sem fogo', d: 'Vence sem fogueiras', icon: 'fogueira', rules: { noTypes: ['fogueira'] } },
    { id: 'manada', n: 'A manada', d: '3 mamutes na onda 10', icon: 'mamute', rules: { bossWave: { 10: 3 } } },
    { id: 'sougo', n: 'Só o Ugo', d: 'Só o Ugo e estacas', icon: 'ugo', rules: { onlyTypes: ['estacas'], ugoMult: 4, ugoRange: 4.5, ugoRate: 3, gritoCd: 10 } },
    { id: 'gelo', n: 'Era do gelo', d: 'Animais e defesas mais lentos', icon: 'urso', rules: { enemySpeed: .75, towerRate: .75 }, unlockDays: 3 }
  ];
  const DAILY_RULES = [
    { n: 'Lobos a dobrar', r: { enemyMult: { lobo: 2 } } },
    { n: 'Só 8 defesas', r: { maxTowers: 8 } },
    { n: 'Sem fogueiras', r: { noTypes: ['fogueira'] } },
    { n: 'Ossos a dobrar', r: { boneMult: 2 } },
    { n: 'Animais apressados', r: { enemySpeed: 1.2 } },
    { n: 'Sem xamã', r: { noTypes: ['xama'] } },
    { n: 'Céu de abutres', r: { enemyMult: { abutre: 2 } } },
    { n: 'Ursos famintos', r: { enemyMult: { urso: 2 } } },
    { n: 'Sem pedregulhos', r: { noTypes: ['bruto'] } },
    { n: 'Estacas caras', r: { costMult: { estacas: 3 } } }
  ];
  const DAILY_TITLES = ['A noite mais longa', 'Inverno à porta', 'A grande caçada', 'Lua cheia', 'Fome no vale',
    'O rio secou', 'Tempestade', 'A neve chegou', 'O vale acordou', 'Trovões ao longe', 'A última fogueira', 'Cheiro a carne'];
  const DAILY_EPOCH = Date.UTC(2026, 11, 14); // desafio #1

  function dayKey(d) { // data local -> 'AAAAMMDD'
    return d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
  }
  function dayNumber(key) {
    const t = Date.UTC(+key.slice(0, 4), +key.slice(4, 6) - 1, +key.slice(6, 8));
    return Math.round((t - DAILY_EPOCH) / 864e5) + 1;
  }
  function dailyConfig(key) {
    const R = rng(hashStr('dia-' + key));
    const i = Math.floor(R() * DAILY_RULES.length);
    let j = Math.floor(R() * DAILY_RULES.length);
    const conflict = (a, b) => JSON.stringify(Object.keys(a.r)) === JSON.stringify(Object.keys(b.r));
    while (j === i || conflict(DAILY_RULES[i], DAILY_RULES[j])) j = (j + 1) % DAILY_RULES.length;
    const rules = [DAILY_RULES[i], DAILY_RULES[j]];
    return {
      mode: 'dia', code: 'd-' + key, key, num: dayNumber(key),
      title: DAILY_TITLES[Math.floor(R() * DAILY_TITLES.length)],
      ruleNames: rules.map(r => r.n), rules: mergeRules(rules.map(r => r.r)),
      seed: hashStr('mapa-' + key)
    };
  }
  function challengeConfig(id) {
    const c = CHALLENGES.find(x => x.id === id);
    if (!c) return null;
    return { mode: 'desafio', code: 'c-' + id, id, title: c.n, ruleNames: [c.d], rules: mergeRules([c.rules]), seed: hashStr('desafio-' + id) };
  }
  function freeConfig(seed) {
    seed = seed >>> 0;
    return { mode: 'livre', code: 's-' + seed, title: 'Jogo livre', ruleNames: [], rules: mergeRules([]), seed };
  }
  function mergeRules(list) {
    const r = { noTypes: [], onlyTypes: null, maxTowers: Infinity, enemyMult: {}, boneMult: 1, enemySpeed: 1, towerRate: 1, bossWave: {}, ugoMult: 1, ugoRange: 2.8, ugoRate: 1, gritoCd: 25, costMult: {} };
    for (const x of list) {
      if (x.noTypes) r.noTypes = r.noTypes.concat(x.noTypes);
      if (x.onlyTypes) r.onlyTypes = x.onlyTypes;
      if (x.maxTowers) r.maxTowers = Math.min(r.maxTowers, x.maxTowers);
      if (x.enemyMult) Object.assign(r.enemyMult, x.enemyMult);
      if (x.boneMult) r.boneMult *= x.boneMult;
      if (x.enemySpeed) r.enemySpeed *= x.enemySpeed;
      if (x.towerRate) r.towerRate *= x.towerRate;
      if (x.bossWave) Object.assign(r.bossWave, x.bossWave);
      if (x.ugoMult) r.ugoMult = x.ugoMult;
      if (x.gritoCd) r.gritoCd = x.gritoCd;
      if (x.ugoRange) r.ugoRange = x.ugoRange;
      if (x.ugoRate) r.ugoRate = x.ugoRate;
      if (x.costMult) Object.assign(r.costMult, x.costMult);
    }
    return r;
  }

  /* ---------- ondas ---------- */
  function makeWave(n, R, rules) {
    const groups = [];
    const m = t => rules.enemyMult[t] || 1;
    const pack = (type, count) => {
      while (count > 0) {
        const k = type === 'lobo' ? Math.min(count, 4 + Math.floor(R() * 3)) : Math.min(count, 1 + Math.floor(R() * 2));
        groups.push({ type, count: k }); count -= k;
      }
    };
    pack('lobo', Math.round((5 + n * 1.1) * m('lobo')));
    if (n >= 2) pack('javali', Math.round(Math.floor(n / 2) * m('javali')));
    if (n >= 3) pack('tigre', Math.round((Math.floor((n - 1) / 3) + (n >= 12 ? 1 : 0)) * m('tigre')));
    if (n >= 4) pack('abutre', Math.round(Math.floor((n - 1) / 3) * m('abutre')));
    if (n >= 6) pack('urso', Math.round(Math.floor((n - 3) / 4) * m('urso')));
    for (let i = groups.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [groups[i], groups[j]] = [groups[j], groups[i]]; }
    let boss = rules.bossWave[n] != null ? rules.bossWave[n] : (n % 5 === 0 ? (n === 20 ? 2 : 1) : 0);
    if (boss) groups.push({ type: 'mamute', count: boss });
    const sc = 1 + 0.1 * (n - 1) + 0.01 * (n - 1) * (n - 1);
    const spawns = []; const preview = {};
    let t = 0;
    for (const g of groups) {
      for (let k = 0; k < g.count; k++) { spawns.push({ t, type: g.type, hpMul: sc, x: R() }); t += ENEMIES[g.type].gap; }
      preview[g.type] = (preview[g.type] || 0) + g.count;
      t += 1.4;
    }
    return { n, spawns, preview };
  }

  /* ---------- grelha e caminhos ---------- */
  const NB = [];
  for (let i = 0; i < N; i++) {
    const c = i % COLS, r = (i / COLS) | 0, a = [];
    if (r > 0) a.push(i - COLS); if (c < COLS - 1) a.push(i + 1); if (r < ROWS - 1) a.push(i + COLS); if (c > 0) a.push(i - 1);
    NB.push(a);
  }

  function computeFields(grid) {
    const pass = i => grid[i] === null;
    const isWall = i => grid[i] && grid[i].type === 'estacas';
    // normal (BFS desde a saída)
    const d = new Array(N).fill(Infinity); d[EXIT] = 0; const q = [EXIT];
    for (let h = 0; h < q.length; h++) { const i = q[h]; for (const j of NB[i]) if (pass(j) && d[j] === Infinity) { d[j] = d[i] + 1; q.push(j); } }
    // tigre: d0 (já saltou) e d1 (ainda pode saltar uma estaca)
    const d0 = d.slice();
    for (let i = 0; i < N; i++) if (isWall(i)) { let b = Infinity; for (const j of NB[i]) if (pass(j)) b = Math.min(b, d[j] + 1); d0[i] = b; }
    const d1 = new Array(N).fill(Infinity);
    for (let i = 0; i < N; i++) if (pass(i)) d1[i] = d[i];
    for (let changed = true, it = 0; changed && it < 200; it++) {
      changed = false;
      for (let i = 0; i < N; i++) {
        if (!pass(i)) continue;
        for (const j of NB[i]) {
          const v = pass(j) ? d1[j] + 1 : isWall(j) ? d0[j] + 1 : Infinity;
          if (v < d1[i]) { d1[i] = v; changed = true; }
        }
      }
    }
    // mamute: passa por estacas (custo 3, parte-as)
    const dm = new Array(N).fill(Infinity); dm[EXIT] = 0;
    const done = new Array(N).fill(false);
    const enter = i => pass(i) ? 1 : isWall(i) ? 3 : Infinity;
    for (;;) {
      let b = -1;
      for (let i = 0; i < N; i++) if (!done[i] && dm[i] < Infinity && (b < 0 || dm[i] < dm[b])) b = i;
      if (b < 0) break; done[b] = true;
      const w = enter(b);
      for (const j of NB[b]) if (enter(j) < Infinity && dm[b] + w < dm[j]) dm[j] = dm[b] + w;
    }
    return { d, d0, d1, dm };
  }

  /* ---------- jogo ---------- */
  function newGame(cfg) {
    const R = rng(cfg.seed);
    const RW = rng(cfg.seed ^ 0x9e3779b9);
    const grid = new Array(N).fill(null);
    const g = {
      cfg, rules: cfg.rules, grid, towers: [], enemies: [], projs: [], fx: [], events: [],
      bones: 250, meat: 20, wave: 0, score: 0, kills: 0, perfect: 0, time: 0, phase: 1,
      state: 'build', active: [], results: [], waves: [], fields: null,
      ugo: { cd: 0, gritoCd: 0 }, over: false, won: false, nextId: 1, lastStart: -99
    };
    // obstáculos
    const types = ['rocha', 'rocha', 'feto', 'cranio'];
    const k = 7 + Math.floor(R() * 4);
    let placed = 0, tries = 0;
    while (placed < k && tries++ < 400) {
      const c = Math.floor(R() * COLS), r = 1 + Math.floor(R() * (ROWS - 2));
      const i = r * COLS + c;
      if (grid[i] || i === ENTRY || i === EXIT || i === ENTRY + COLS || i === EXIT - COLS) continue;
      grid[i] = { type: types[Math.floor(R() * types.length)], obstacle: true };
      const f = computeFields(grid);
      if (f.d[ENTRY] === Infinity) { grid[i] = null; continue; }
      placed++;
    }
    for (let n = 1; n <= TOTAL_WAVES; n++) g.waves.push(makeWave(n, RW, cfg.rules));
    g.fields = computeFields(grid);
    return g;
  }

  function costOf(g, type) { return Math.round(TOWERS[type].cost * (g.rules.costMult[type] || 1)); }
  function towerCount(g) { return g.towers.filter(t => t.type !== 'estacas').length; }
  function allowed(g, type) {
    const r = g.rules;
    if (r.noTypes.includes(type)) return 'Não é permitido neste desafio';
    if (r.onlyTypes && !r.onlyTypes.includes(type)) return 'Não é permitido neste desafio';
    if (type !== 'estacas' && towerCount(g) >= r.maxTowers) return 'Limite de ' + r.maxTowers + ' defesas';
    return null;
  }

  function cellOf(x, y) { return Math.round(y) * COLS + Math.round(x); }

  function canPlace(g, c, r, type) {
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return { ok: false, why: '' };
    const i = r * COLS + c;
    if (i === ENTRY || i === EXIT) return { ok: false, why: 'A entrada e a caverna têm de ficar livres' };
    if (g.grid[i]) return { ok: false, why: 'Esta casa está ocupada' };
    const na = allowed(g, type); if (na) return { ok: false, why: na };
    if (g.bones < costOf(g, type)) return { ok: false, why: 'Faltam ossos' };
    for (const e of g.enemies) {
      if (e.fly) continue;
      if (cellOf(e.x, e.y) === i || e.tc + e.tr * COLS === i) return { ok: false, why: 'Há um animal nessa casa' };
    }
    g.grid[i] = { type: 'estacas' };
    const f = computeFields(g.grid);
    g.grid[i] = null;
    if (f.d[ENTRY] === Infinity) return { ok: false, why: 'Assim fechas o caminho: deixa sempre uma passagem' };
    for (const e of g.enemies) {
      if (e.fly || e.type === 'mamute') continue;
      const ti = e.tr * COLS + e.tc;
      if (ti >= 0 && ti < N && f.d[ti] === Infinity && !(e.type === 'tigre' && f.d0[ti] < Infinity)) return { ok: false, why: 'Assim prendes um animal: deixa-lhe saída' };
    }
    return { ok: true };
  }

  function place(g, c, r, type) {
    const p = canPlace(g, c, r, type);
    if (!p.ok) return p;
    const cost = costOf(g, type);
    const t = { id: g.nextId++, type, c, r, lv: 0, spec: null, cd: 0, invested: cost, phase: g.phase, target: 'primeiro', buff: 0, rateBuff: 0, aim: 0 };
    g.grid[r * COLS + c] = t; g.towers.push(t); g.bones -= cost;
    g.fields = computeFields(g.grid);
    g.events.push({ t: 'build', type });
    return { ok: true, tower: t };
  }

  function upgradeCost(t) {
    const d = TOWERS[t.type];
    if (t.lv < d.lv.length - 1) return d.lv[t.lv + 1].c;
    return null;
  }
  function upgrade(g, t) {
    const c = upgradeCost(t);
    if (c == null || g.bones < c) return false;
    g.bones -= c; t.invested += c; t.lv++; g.events.push({ t: 'upgrade', c: t.c, r: t.r, txt: 'Nível ' + (t.lv + 1) + '!' }); g.fx.push({ k: 'evolui', x: t.c, y: t.r, t: 0, life: .9, lv: t.lv }); return true;
  }
  function specialize(g, t, id) {
    const d = TOWERS[t.type];
    if (t.spec || t.lv !== d.lv.length - 1) return false;
    const s = d.specs.find(x => x.id === id);
    if (!s || g.bones < s.c) return false;
    g.bones -= s.c; t.invested += s.c; t.spec = id; g.events.push({ t: 'upgrade', c: t.c, r: t.r, txt: s.n + '!' }); g.fx.push({ k: 'evolui', x: t.c, y: t.r, t: 0, life: 1.1, lv: 3 }); return true;
  }
  function sellValue(g, t) { return t.phase === g.phase && g.state === 'build' ? t.invested : Math.floor(t.invested * 0.7); }
  function sell(g, t) {
    g.bones += sellValue(g, t);
    g.grid[t.r * COLS + t.c] = null;
    g.towers = g.towers.filter(x => x !== t);
    g.fields = computeFields(g.grid);
    g.events.push({ t: 'sell' });
  }

  /* stats efetivos de uma defesa (com nível, especialização e bónus do xamã) */
  function stats(g, t) {
    const d = TOWERS[t.type];
    const s = Object.assign({}, d.lv[t.lv]);
    delete s.c; delete s.t;
    s.targets = s.targets || 1; s.shots = s.shots || 1;
    switch (t.spec) {
      case 'dupla': s.targets = 2; break;
      case 'fogo': s.burn = 8; break;
      case 'grande': s.range += .6; s.dps *= 1.5; s.pulse *= 1.6; break;
      case 'tochas': s.slow = .65; break;
      case 'avalanche': s.targets = 3; s.splash = 1.3; s.frags = 0; break;
      case 'atordoa': s.stun = 1; break;
      case 'rapida': s.rate *= 2; break;
      case 'certeira': s.dmg *= 5; s.shots = 1; s.targets = 1; s.pierce = 3; s.fast = 1; s.range += .8; break;
    }
    if (d.kind !== 'buff' && d.kind !== 'wall') {
      const b = t.buff || 0;
      if (s.dmg) s.dmg *= 1 + b;
      if (s.dps) s.dps *= 1 + b;
      if (s.pulse) s.pulse *= 1 + b;
      s.range *= 1 + b * .4;
      if (s.rate) s.rate *= (1 + (t.rateBuff || 0)) * g.rules.towerRate;
    }
    if (d.kind === 'buff') { s.reach = t.spec === 'espiritos' ? 2 : 1; s.rateBuff = t.spec === 'ritmo' ? .25 : 0; }
    return s;
  }

  function applyBuffs(g) {
    for (const t of g.towers) { t.buff = 0; t.rateBuff = 0; }
    for (const x of g.towers) {
      if (x.type !== 'xama') continue;
      const s = stats(g, x);
      for (const t of g.towers) {
        if (t === x || t.type === 'xama' || t.type === 'estacas') continue;
        if (Math.max(Math.abs(t.c - x.c), Math.abs(t.r - x.r)) <= s.reach) {
          t.buff = Math.max(t.buff, s.buff); t.rateBuff = Math.max(t.rateBuff, s.rateBuff);
        }
      }
    }
  }

  /* ---------- ondas: começar ---------- */
  function canCallNext(g) {
    if (g.over || g.wave >= TOTAL_WAVES) return false;
    if (g.state === 'build') return true;
    const last = g.active[g.active.length - 1];
    return last && last.idx >= last.w.spawns.length;
  }
  function startWave(g) {
    if (!canCallNext(g)) return false;
    const early = g.state === 'wave';
    g.wave++;
    g.active.push({ w: g.waves[g.wave - 1], t: 0, idx: 0, lost: 0, n: g.wave });
    if (early) { g.bones += 15; g.events.push({ t: 'bonus', v: 15 }); }
    g.state = 'wave';
    g.events.push({ t: 'wave', n: g.wave });
    return true;
  }

  function spawn(g, s, aw) {
    const E = ENEMIES[s.type];
    const hp = E.hp * s.hpMul;
    const e = { id: g.nextId++, type: s.type, hp, maxhp: hp, spd: E.spd, armor: E.armor, fly: !!E.fly, wave: aw.n,
      x: 4, y: -1, tc: 4, tr: 0, jump: E.jump ? 1 : 0, slow: 0, stun: 0, burn: 0, burnDps: 0, dir: 1, dist: 99, hit: 0 };
    if (e.fly) { e.x = .5 + s.x * 7; e.y = -1; e.tx = 4; e.ty = 13.1; }
    g.enemies.push(e);
  }

  function fieldFor(g, e) {
    const f = g.fields;
    if (e.type === 'mamute') return f.dm;
    if (e.type === 'tigre') return e.jump ? f.d1 : f.d0;
    return f.d;
  }

  function chooseNext(g, e) {
    const cur = e.tr * COLS + e.tc;
    if (cur === EXIT) { e.tc = 4; e.tr = 13.2; return; }
    const F = fieldFor(g, e);
    const isWall = i => g.grid[i] && g.grid[i].type === 'estacas';
    let best = -1, bv = Infinity;
    for (const j of NB[cur]) {
      let v;
      if (g.grid[j] === null) v = F[j];
      else if (isWall(j) && e.type === 'tigre' && e.jump) v = g.fields.d0[j];
      else if (isWall(j) && e.type === 'mamute') v = g.fields.dm[j] + 2;
      else continue;
      const straight = (j - cur) === e.lastStep ? -0.01 : 0;
      if (v + straight < bv) { bv = v + straight; best = j; }
    }
    if (best < 0) return;
    e.lastStep = best - cur;
    if (isWall(best) && e.type === 'tigre') { e.jump = 0; e.jumping = 1; }
    e.tc = best % COLS; e.tr = (best / COLS) | 0;
  }

  function damage(g, e, dmg, phys) {
    if (e.hp <= 0) return;
    if (phys) dmg *= 1 - e.armor;
    e.hp -= dmg; e.hit = .12;
    if (e.hp <= 0) {
      const E = ENEMIES[e.type];
      const b = Math.round(E.bones * g.rules.boneMult);
      g.bones += b; g.kills++; g.score += E.bones * 10;
      g.events.push({ t: 'kill', type: e.type, x: e.x, y: e.y, bones: b });
    }
  }

  function remaining(g, e) {
    if (e.fly) return Math.hypot(e.tx - e.x, e.ty - e.y);
    const ti = e.tr * COLS + e.tc;
    const F = fieldFor(g, e);
    const base = e.tr >= 13 ? 0 : (F[ti] === undefined || F[ti] === Infinity ? 50 : F[ti]);
    return base + Math.hypot(e.tc - e.x, e.tr - e.y);
  }

  function pickTargets(g, t, s, n) {
    const air = TOWERS[t.type].air;
    const list = [];
    for (const e of g.enemies) {
      if (e.hp <= 0 || (e.fly && !air) || e.y < -.5) continue;
      const dd = Math.hypot(e.x - t.c, e.y - t.r);
      if (dd <= s.range) list.push({ e, dd });
    }
    const key = {
      primeiro: o => o.e.dist,
      ultimo: o => -o.e.dist,
      forte: o => -o.e.hp,
      perto: o => o.dd
    }[t.target] || (o => o.e.dist);
    list.sort((a, b) => key(a) - key(b));
    return list.slice(0, n).map(o => o.e);
  }

  function grito(g) {
    if (g.ugo.gritoCd > 0 || g.over) return false;
    g.ugo.gritoCd = g.rules.gritoCd;
    for (const e of g.enemies) {
      if (e.y > 8.5) { e.stun = Math.max(e.stun, 2); damage(g, e, 20 * g.rules.ugoMult, false); }
    }
    g.fx.push({ k: 'grito', t: 0, life: .9 });
    g.events.push({ t: 'grito' });
    return true;
  }

  function update(g, dt) {
    if (g.over) return;
    g.time += dt;
    applyBuffs(g);
    // ondas a sair
    for (const aw of g.active) {
      aw.t += dt;
      while (aw.idx < aw.w.spawns.length && aw.w.spawns[aw.idx].t <= aw.t) { spawn(g, aw.w.spawns[aw.idx], aw); aw.idx++; }
    }
    // estados
    for (const e of g.enemies) { e.slow = 0; if (e.hit > 0) e.hit -= dt; }
    // fogueiras (aura)
    for (const t of g.towers) {
      if (t.type !== 'fogueira') continue;
      const s = stats(g, t);
      for (const e of g.enemies) {
        if (e.fly || e.hp <= 0) continue;
        if (Math.hypot(e.x - t.c, e.y - t.r) <= s.range) { damage(g, e, s.dps * dt, false); e.slow = Math.max(e.slow, s.slow); }
      }
    }
    // movimento
    for (const e of g.enemies) {
      if (e.hp <= 0) continue;
      if (e.burn > 0) { e.burn -= dt; damage(g, e, e.burnDps * dt, false); }
      if (e.stun > 0) { e.stun -= dt; continue; }
      let step = e.spd * g.rules.enemySpeed * (1 - e.slow) * dt;
      if (e.fly) {
        const dx = e.tx - e.x, dy = e.ty - e.y, L = Math.hypot(dx, dy);
        if (L <= step) { e.x = e.tx; e.y = e.ty; e.arrived = true; }
        else { e.x += dx / L * step; e.y += dy / L * step; e.dir = dx < -.01 ? -1 : 1; }
      } else {
        while (step > 0 && !e.arrived) {
          const dx = e.tc - e.x, dy = e.tr - e.y, L = Math.hypot(dx, dy);
          if (L <= step) {
            e.x = e.tc; e.y = e.tr; step -= L;
            if (e.tr >= 13) { e.arrived = true; break; }
            const ci = e.tr * COLS + e.tc;
            if (e.type === 'mamute' && g.grid[ci] && g.grid[ci].type === 'estacas') {
              const w = g.grid[ci]; g.grid[ci] = null; g.towers = g.towers.filter(x => x !== w);
              g.fields = computeFields(g.grid); g.events.push({ t: 'smash', x: e.x, y: e.y });
            }
            e.jumping = 0;
            chooseNext(g, e);
            if (e.tc === e.x && e.tr === e.y) break; // preso
          } else {
            e.x += dx / L * step; e.y += dy / L * step;
            if (Math.abs(dx) > .01) e.dir = dx < 0 ? -1 : 1;
            step = 0;
          }
        }
      }
      e.dist = remaining(g, e);
      if (e.arrived) {
        const E = ENEMIES[e.type];
        e.hp = 0; e.stole = true;
        g.meat = Math.max(0, g.meat - E.meat);
        const aw = g.active.find(a => a.n === e.wave); if (aw) aw.lost += E.meat; else { const r = g.results.find(x => x.n === e.wave); if (r) r.lost += E.meat; }
        g.events.push({ t: 'steal', meat: E.meat });
      }
    }
    // ataques
    const fire = (t, s, d, e) => {
      let dmg = s.dmg;
      if (e.fly && d.airMult) dmg *= d.airMult;
      const p = { k: d.kind, x: t.c, y: t.r - .35, sx: t.c, sy: t.r - .35, e, tx: e.x, ty: e.y, spd: d.kind === 'pedra' ? 5 : s.fast ? 13 : 9,
        dmg, splash: s.splash, burn: s.burn, stun: s.stun, frags: s.frags || 0, lv: t.lv, spec: t.spec, air: !!d.air };
      if (s.pierce) {
        const dx = e.x - p.x, dy = e.y - p.y, L = Math.hypot(dx, dy) || 1;
        Object.assign(p, { straight: true, vx: dx / L, vy: dy / L, left: s.range + 1.5, hits: [], pierce: s.pierce, e: null });
      }
      g.projs.push(p);
      t.aim = Math.atan2(e.y - t.r, e.x - t.c); t.fireT = .18;
    };
    for (const t of g.towers) {
      const d = TOWERS[t.type];
      if (t.fireT > 0) t.fireT -= dt;
      if (d.kind === 'buff' || d.kind === 'wall') continue;
      const s = stats(g, t);
      if (d.kind === 'aura') { // labaredas da fogueira
        if (!s.pulse) continue;
        t.cd -= dt; if (t.cd > 0) continue;
        const R = s.range + .3, near = g.enemies.filter(e => !e.fly && e.hp > 0 && Math.hypot(e.x - t.c, e.y - t.r) <= R);
        if (!near.length) continue;
        t.cd = 2.5 / g.rules.towerRate; t.fireT = .3;
        for (const e of near) damage(g, e, s.pulse, false);
        g.fx.push({ k: 'labareda', x: t.c, y: t.r, r: R, t: 0, life: .55, big: t.spec === 'grande' });
        g.events.push({ t: 'shot', k: 'fogo' });
        continue;
      }
      if (t.burst && t.burst.n > 0) {
        t.burst.cd -= dt;
        if (t.burst.cd <= 0) {
          t.burst.n--; t.burst.cd = .13;
          let tg = t.burst.tg.filter(e => e.hp > 0 && Math.hypot(e.x - t.c, e.y - t.r) <= s.range);
          if (!tg.length) tg = pickTargets(g, t, s, s.targets);
          for (const e of tg) fire(t, s, d, e);
          if (tg.length) g.events.push({ t: 'shot', k: d.kind });
        }
      }
      t.cd -= dt;
      if (t.cd > 0) continue;
      const tg = pickTargets(g, t, s, s.targets);
      if (!tg.length) continue;
      t.cd = 1 / s.rate;
      for (const e of tg) fire(t, s, d, e);
      if (s.shots > 1) t.burst = { n: s.shots - 1, cd: .13, tg };
      g.events.push({ t: 'shot', k: d.kind });
    }
    // Ugo atira pedras
    g.ugo.cd -= dt; if (g.ugo.gritoCd > 0) g.ugo.gritoCd -= dt;
    if (g.ugo.cd <= 0) {
      let best = null, bd = g.rules.ugoRange;
      for (const e of g.enemies) { if (e.hp <= 0) continue; const dd = Math.hypot(e.x - 4, e.y - 12.9); if (dd < bd) { bd = dd; best = e; } }
      if (best) {
        g.ugo.cd = 1 / g.rules.ugoRate;
        g.projs.push({ k: 'pedrinha', x: 3.4, y: 12.8, sx: 3.4, sy: 12.8, e: best, tx: best.x, ty: best.y, spd: 8, dmg: 8 * g.rules.ugoMult });
      }
    }
    // projéteis
    const land = p => { // pedra a cair
      for (const e of g.enemies) if (!e.fly && e.hp > 0 && Math.hypot(e.x - p.tx, e.y - p.ty) <= p.splash) {
        damage(g, e, p.dmg, true); if (p.stun) e.stun = Math.max(e.stun, p.stun);
      }
      g.fx.push({ k: p.stun ? 'onda' : 'pum', x: p.tx, y: p.ty, r: p.splash, t: 0, life: p.stun ? .6 : .4 });
      for (let k = 0; k < p.frags; k++) {
        const a = k * 2.094 + g.time * 3, rr = .9 + (k % 2) * .3;
        g.projs.push({ k: 'pedra', lasca: true, x: p.tx, y: p.ty, sx: p.tx, sy: p.ty, e: null, tx: p.tx + Math.cos(a) * rr, ty: p.ty + Math.sin(a) * rr,
          spd: 4, dmg: p.dmg * .4, splash: .55, frags: 0, lv: 0 });
      }
    };
    for (const p of g.projs) {
      const st = p.spd * dt;
      if (p.straight) { // lança/flecha que atravessa
        p.x += p.vx * st; p.y += p.vy * st; p.left -= st; p.ang = Math.atan2(p.vy, p.vx);
        for (const e of g.enemies) {
          if (e.hp <= 0 || (e.fly && !p.air) || p.hits.includes(e.id)) continue;
          if (Math.hypot(e.x - p.x, e.y - p.y) < .42) {
            p.hits.push(e.id); damage(g, e, p.dmg, true);
            if (p.burn) { e.burn = 3; e.burnDps = p.burn; }
            if (p.hits.length > p.pierce) { p.done = true; break; }
          }
        }
        if (p.left <= 0 || p.y < -1.5 || p.y > 14 || p.x < -1.5 || p.x > 10.5) p.done = true;
        continue;
      }
      if (p.e && p.e.hp > 0) { p.tx = p.e.x; p.ty = p.e.y; }
      const dx = p.tx - p.x, dy = p.ty - p.y, L = Math.hypot(dx, dy);
      p.ang = Math.atan2(dy, dx);
      if (L <= st || L < .15) {
        p.done = true;
        if (p.k === 'pedra') land(p);
        else if (p.e && p.e.hp > 0) {
          damage(g, p.e, p.dmg, true);
          if (p.burn) { p.e.burn = 3; p.e.burnDps = p.burn; }
        }
      } else { p.x += dx / L * st; p.y += dy / L * st; }
    }
    g.projs = g.projs.filter(p => !p.done);
    g.enemies = g.enemies.filter(e => e.hp > 0);
    for (const f of g.fx) f.t += dt;
    g.fx = g.fx.filter(f => f.t < f.life);
    // fim de ondas
    for (const aw of g.active) {
      if (aw.idx >= aw.w.spawns.length && !g.enemies.some(e => e.wave === aw.n)) {
        aw.done = true;
        const bonus = Math.round((30 + 5 * aw.n) * g.rules.boneMult);
        const interest = Math.min(25, Math.floor(g.bones * .05));
        // onda perfeita: nenhum pedaço de carne roubado; em série vale mais
        let perfect = 0;
        if (aw.lost === 0) { g.perfect = (g.perfect || 0) + 1; perfect = Math.round(Math.min(30, 5 + 5 * g.perfect) * g.rules.boneMult); g.score += 50 * g.perfect; }
        else g.perfect = 0;
        g.bones += bonus + interest + perfect; g.score += 100;
        g.results.push({ n: aw.n, lost: aw.lost });
        g.events.push({ t: 'waveDone', n: aw.n, bonus: bonus + interest, perfect, streak: g.perfect });
      }
    }
    g.active = g.active.filter(a => !a.done);
    if (g.meat <= 0) { finish(g, false); return; }
    if (!g.active.length && g.state === 'wave') {
      if (g.wave >= TOTAL_WAVES) { finish(g, true); return; }
      g.state = 'build'; g.phase++;
    }
  }

  function finish(g, won) {
    g.over = true; g.won = won;
    if (won) g.score += 1000 + g.meat * 100;
    g.results.sort((a, b) => a.n - b.n);
    g.stars = won ? (g.meat >= 18 ? 3 : g.meat >= 10 ? 2 : 1) : 0;
    g.events.push({ t: won ? 'win' : 'lose' });
  }

  /* caminho atual (para desenhar), da entrada até à caverna */
  function pathOf(grid, F) {
    const pts = [[4, -1]];
    let i = ENTRY, guard = 0;
    if (F[i] === Infinity) return pts;
    while (i !== EXIT && guard++ < N) {
      pts.push([i % COLS, (i / COLS) | 0]);
      let best = -1;
      for (const j of NB[i]) if (grid[j] === null && F[j] === F[i] - 1) { best = j; break; }
      if (best < 0) break; i = best;
    }
    pts.push([4, 12], [4, 13.2]);
    return pts;
  }
  function currentPath(g) { return pathOf(g.grid, g.fields.d); }
  function pathLength(g) { return g.fields.d[ENTRY]; }
  /* como fica o caminho se puseres algo nesta casa (sem gastar nada) */
  function previewPath(g, c, r, type) {
    const p = canPlace(g, c, r, type);
    const i = r * COLS + c;
    if (!p.ok && (p.why === '' || g.grid[i] || /caminho|animal|entrada/.test(p.why))) return { ok: false, why: p.why };
    g.grid[i] = { type: 'estacas' };
    const f = computeFields(g.grid);
    const pts = pathOf(g.grid, f.d);
    g.grid[i] = null;
    return { ok: p.ok, why: p.why, pts, len: f.d[ENTRY], delta: f.d[ENTRY] - g.fields.d[ENTRY] };
  }
  /* animais que ainda faltam na(s) onda(s) em curso */
  function remainingCount(g) {
    let n = g.enemies.length;
    for (const aw of g.active) n += aw.w.spawns.length - aw.idx;
    return n;
  }

  function resultSquares(g) {
    const out = [];
    for (let n = 1; n <= TOTAL_WAVES; n++) {
      const r = g.results.find(x => x.n === n);
      out.push(!r ? 'x' : r.lost === 0 ? 'g' : r.lost <= 2 ? 'y' : 'r');
    }
    return out;
  }

  root.UgoCore = {
    COLS, ROWS, N, ENTRY, EXIT, TOTAL_WAVES, TOWERS, TOWER_ORDER, ENEMIES, ENEMY_ORDER, CHALLENGES, DAILY_RULES,
    rng, hashStr, dayKey, dayNumber, dailyConfig, challengeConfig, freeConfig, newGame, canPlace, place, upgrade, upgradeCost,
    specialize, sell, sellValue, stats, costOf, allowed, startWave, canCallNext, update, grito, currentPath, pathLength, previewPath, remainingCount, resultSquares, applyBuffs, computeFields
  };
})(typeof window !== 'undefined' ? window : globalThis);
