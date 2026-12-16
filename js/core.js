/* Labregos — lógica do jogo (sem DOM; corre também em Node para testes) */
(function (root) {
  'use strict';

  const COLS = 9, ROWS = 13, N = COLS * ROWS;
  const ENTRY = 4, EXIT = 12 * COLS + 4; // células (índices)
  const TOTAL_WAVES = 15; // ondas do desafio do dia, desafios e jogo livre
  const LIVES = 3;       // se passarem 3 animais, perdes
  // cansaço: cada casa que um animal anda a mais do que o caminho mais curto cansa-o (mais lento e mais frágil)
  const CANSACO_PASSO = .025, CANSACO_MAX = .4;
  function cansaco(g, e) { return e.fly ? 0 : Math.min(CANSACO_MAX, Math.max(0, (e.walked || 0) - (g.basePath || 99)) * CANSACO_PASSO); }
  const LABIRINTO_OSSO = 1, LABIRINTO_MAX = 30, LABIRINTO_PONTOS = 10; // por cada casa a mais de caminho, no fim de cada ataque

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
      bom: 'Bom contra pele grossa (lança pesada que atravessa)', n: 'Caçador', cost: 50, kind: 'lanca', air: false, unlock: 1,
      lv: [{ dmg: 14, rate: 1.2, range: 2.8, t: 'Atira uma lança de cada vez' },
        { c: 55, dmg: 30, rate: 1.4, range: 3.1, fast: 1, t: 'Sobe ao palanque: lança pesada, o dobro do dano' },
        { c: 100, dmg: 48, rate: 1.6, range: 3.4, fast: 1, pierce: 2, t: 'Torre de caça: a lança atravessa 3 animais' }],
      specs: [{ id: 'dupla', n: 'Lança Dupla', d: 'Atira 2 lanças a 2 animais', c: 170 }, { id: 'fogo', n: 'Lança de Fogo', d: 'Lança em chamas: queima 4 s', c: 180 }]
    },
    fogueira: {
      bom: 'Bom contra pele grossa e couraça: o fogo ignora-as. Abranda', n: 'Fogueira', cost: 70, kind: 'aura', air: false, unlock: 1,
      lv: [{ dps: 10, slow: .3, range: 1.5, t: 'Chamas que queimam e abrandam' },
        { c: 60, dps: 22, slow: .4, range: 1.7, t: 'Fogo alto a deitar faíscas: o dobro do calor' },
        { c: 110, dps: 34, slow: .45, range: 1.9, pulse: 50, t: 'Altar de fogo: explode em labaredas a cada 2,5 s' }],
      specs: [{ id: 'grande', n: 'Grande Fogueira', d: 'Maior, mais quente e labaredas fortes', c: 170 }, { id: 'tochas', n: 'Tochas', d: 'Tochas à volta: abranda 70%', c: 150 }]
    },
    fosso: {
      bom: 'Bom contra gigantes e pele grossa: um golpe enorme', n: 'Fosso', cost: 35, kind: 'trap', air: false, unlock: 2,
      lv: [{ dmg: 35, hold: .8, reload: 3, t: 'Armadilha no caminho: fere e prende quem cai' },
        { c: 45, dmg: 70, hold: 1.1, reload: 2.3, t: 'Mais estacas: fere o dobro e prende mais tempo' },
        { c: 80, dmg: 110, hold: 1.4, reload: 1.8, bleed: 15, t: 'Estacas afiadas: fazem sangrar' }],
      specs: [{ id: 'buraco', n: 'Grande Buraco', d: 'Apanha todos os animais à volta', c: 140 }, { id: 'veneno', n: 'Estacas Venenosas', d: 'Veneno forte durante 4 s', c: 130 }]
    },
    bruto: {
      bom: 'Bom contra grupos e pele grossa', n: 'Bruto das Pedras', cost: 90, kind: 'pedra', air: false, unlock: 3,
      lv: [{ dmg: 30, rate: .5, range: 2.2, splash: .9, t: 'Atira uma pedra que esmaga um grupo' },
        { c: 75, dmg: 60, rate: .55, range: 2.4, splash: 1.05, t: 'Pedregulho gigante: o dobro do dano' },
        { c: 130, dmg: 95, rate: .6, range: 2.6, splash: 1.2, frags: 3, t: 'O pedregulho parte-se em 3 lascas ao cair' }],
      specs: [{ id: 'avalanche', n: 'Avalanche', d: 'Atira 3 pedregulhos de uma vez', c: 200 }, { id: 'atordoa', n: 'Pancada', d: 'Onda de choque: atordoa 1,2 s', c: 170 }]
    },
    arqueira: {
      bom: 'Boa contra aves e bandos ligeiros; fraca contra pele grossa', n: 'Arqueira', cost: 80, kind: 'flecha', air: true, airMult: 2, unlock: 4,
      lv: [{ dmg: 14, rate: 1.2, range: 3.4, t: 'Atira uma flecha de cada vez. Acerta nos voadores' },
        { c: 65, dmg: 16, rate: 1.4, range: 3.7, shots: 2, t: 'Rajada: 2 flechas seguidas' },
        { c: 110, dmg: 19, rate: 1.5, range: 4, shots: 3, targets: 2, t: 'Leque: rajadas de 3 flechas a 2 animais' }],
      specs: [{ id: 'rapida', n: 'Flechas Rápidas', d: 'Dispara o dobro das rajadas', c: 180 }, { id: 'certeira', n: 'Flecha Certeira', d: 'Uma flecha enorme que atravessa tudo', c: 180 }]
    },
    redeira: {
      bom: 'Boa contra aves e animais rápidos: abranda e prende', n: 'Redeira', cost: 75, kind: 'rede', air: true, unlock: 6,
      lv: [{ dmg: 6, rate: .7, range: 2.8, net: .5, area: 0, t: 'Atira redes: abranda 50%, também voadores' },
        { c: 55, dmg: 12, rate: .8, range: 3, net: .55, area: .8, t: 'Rede grande: apanha um grupo inteiro' },
        { c: 90, dmg: 20, rate: .9, range: 3.2, net: .6, area: 1, root: .7, t: 'Rede de pedras: prende os animais no sítio' }],
      specs: [{ id: 'pesada', n: 'Rede Pesada', d: 'Prende 1,6 s e fere o triplo', c: 150 }, { id: 'larga', n: 'Rede Larga', d: 'Redes enormes a 2 grupos', c: 150 }]
    },
    xama: {
      bom: 'Dá força às defesas vizinhas', n: 'Xamã', cost: 100, kind: 'buff', unlock: 8,
      lv: [{ buff: .25, t: 'O tambor dá +25% às defesas vizinhas' }, { c: 90, buff: .4, t: 'Tambor de guerra: +40%' }, { c: 130, buff: .6, t: 'Espíritos: +60% às vizinhas' }],
      specs: [{ id: 'ritmo', n: 'Ritmo', d: 'Também +30% cadência', c: 170 }, { id: 'espiritos', n: 'Espíritos', d: 'Chega a 2 casas', c: 180 }]
    },
    estacas: { n: 'Estacas', cost: 10, kind: 'wall', unlock: 1, lv: [{}], specs: [] }
  };
  // vida das defesas: os animais mordem as defesas por onde passam; partidas deixam de funcionar até serem reparadas
  const TOWER_HP = { cacador: 110, fogueira: 140, fosso: 90, bruto: 170, arqueira: 100, redeira: 110, xama: 110, estacas: 150 };
  function maxHpOf(t) { return Math.round(TOWER_HP[t.type] * (1 + .5 * (t.lv || 0)) * (t.spec ? 1.25 : 1) * (t.hpMul || 1)); }
  function hpFrac(t) { return t.hp == null ? 1 : t.hp / maxHpOf(t); }
  function towerEff(t) { return t.broken ? 0 : .4 + .6 * hpFrac(t); } // ferida trabalha mais devagar
  function repairCost(g, t) { const f = 1 - hpFrac(t); return f <= 0 ? 0 : Math.max(1, Math.ceil(t.invested * .45 * f * (g.mods ? g.mods.repair : 1))); }
  function repair(g, t) {
    const c = repairCost(g, t);
    if (!c || g.bones < c) return false;
    g.bones -= c; t.hp = maxHpOf(t); t.broken = false;
    g.events.push({ t: 'repair', c: t.c, r: t.r }); return true;
  }
  function damagedTowers(g) { return g.towers.filter(t => repairCost(g, t) > 0); }
  function repairAllCost(g) { return damagedTowers(g).reduce((a, t) => a + repairCost(g, t), 0); }
  function repairAll(g) { // primeiro as partidas, depois as mais feridas
    const list = damagedTowers(g).sort((a, b) => (b.broken - a.broken) || (hpFrac(a) - hpFrac(b)));
    let n = 0;
    for (const t of list) { const c = repairCost(g, t); if (g.bones >= c) { g.bones -= c; t.hp = maxHpOf(t); t.broken = false; n++; } }
    if (n) g.events.push({ t: 'repair', all: n });
    return n;
  }
  // bónus "tudo recuperado": repara todas as defesas de graça e devolve as vidas todas
  const RESTAURO_CADA = 4;      // no modo infinito, nos níveis 4, 8, 12…
  const RESTAURO_SORTE = .05;   // e 5% de sorte no fim de cada ataque (a partir do 3.º), se houver estragos
  function precisaRestauro(g) { return g.lives < g.maxLives || g.towers.some(t => hpFrac(t) < 1); }
  function restaurar(g, por) {
    let n = 0;
    for (const t of g.towers) if (hpFrac(t) < 1) { t.hp = maxHpOf(t); t.broken = false; n++; g.fx.push({ k: 'evolui', x: t.c, y: t.r, t: 0, life: 1, lv: 0 }); }
    const vidas = g.maxLives - g.lives; g.lives = g.maxLives;
    g.restauros = (g.restauros || 0) + 1;
    g.events.push({ t: 'restauro', por, n, vidas });
  }
  function hurtTower(g, t, dmg) {
    if (t.broken || t.hp == null) return;
    t.hp -= dmg * (g.rules.towerHurt ?? 1) * (g.mods ? g.mods.hurt : 1) * (g.clima === 'seca' ? 1.25 : 1); t.hurtAt = g.time; g.events.push({ t: 'bite' });
    if (t.hp > 0) return;
    t.hp = 0;
    if (t.type === 'estacas') { // as estacas desfazem-se e o caminho abre
      g.grid[t.r * COLS + t.c] = null; g.towers = g.towers.filter(x => x !== t);
      g.fields = computeFields(g.grid); g.events.push({ t: 'smash', x: t.c, y: t.r });
      return;
    }
    t.broken = true; t.burst = null;
    g.fx.push({ k: 'parte', x: t.c, y: t.r, t: 0, life: .8 });
    g.events.push({ t: 'broken', type: t.type, c: t.c, r: t.r });
  }

  /* ---------- melhorias permanentes (compradas com dentes de mamute entre partidas) ---------- */
  const PERM = [
    { id: 'ossos', n: 'Bolsa de ossos', d: '+30 ossos no início de cada partida', max: 5 },
    { id: 'heroi', n: 'Braço forte', d: '+12% de dano do herói', max: 5 },
    { id: 'vida', n: 'Madeira dura', d: 'Defesas e estacas com +10% de vida', max: 5 },
    { id: 'reparo', n: 'Mãos habilidosas', d: 'Reparar custa −10%', max: 5 },
    { id: 'caca', n: 'Caçador de ossos', d: '+5% de ossos por animal', max: 5 },
    { id: 'grito', n: 'Pulmões de mamute', d: 'O Grito recarrega 2 s mais depressa', max: 5 },
    { id: 'carne', n: 'Despensa cheia', d: 'Começas com +1 vida', max: 1, c: [150] }
  ];
  const PERM_COST = [10, 20, 35, 55, 80];
  function permCost(id, lv) { const p = PERM.find(x => x.id === id); return lv >= p.max ? null : (p.c || PERM_COST)[lv]; }
  function newMods() {
    return { dmg: {}, hp: {}, shots: {}, reload: {}, allDmg: 1, hpAll: 1, hurt: 1, repair: 1, kill: 1, heroDmg: 1, heroRate: 1, gritoSec: 0, gritoMul: 1, poderMul: 1, thorns: 0, buff: 0 };
  }
  function applyPerm(g, p) {
    const m = g.mods = newMods(), lv = id => Math.max(0, Math.min(PERM.find(x => x.id === id).max, p[id] | 0));
    g.bones += 30 * lv('ossos');
    m.heroDmg *= 1 + .12 * lv('heroi');
    m.hpAll *= 1 + .1 * lv('vida');
    m.repair *= 1 - .1 * lv('reparo');
    m.kill *= 1 + .05 * lv('caca');
    m.gritoSec = 2 * lv('grito');
    if (lv('carne')) { g.lives += 1; g.maxLives += 1; }
  }
  function hpMulFor(g, type) { return g.mods ? g.mods.hpAll * (g.mods.hp[type] || 1) : 1; }
  function refreshHpMul(g) { // uma carta mudou a vida máxima: ajusta as defesas que já existem
    for (const t of g.towers) { const n = hpMulFor(g, t.type), o = t.hpMul || 1; if (n !== o) { t.hpMul = n; if (!t.broken) t.hp *= n / o; } }
  }
  function gritoMax(g) { return Math.max(5, (g.rules.gritoCd - (g.mods ? g.mods.gritoSec : 0)) * (g.mods ? g.mods.gritoMul : 1)); }
  // dentes de mamute ganhos no fim de uma partida
  function dentesGanhos(g) {
    if (!isFinite(g.total)) return g.wave + 2 * ((g.cfg.level || 1) - 1);
    return Math.round(g.wave * .6 + (g.won ? 5 + 3 * g.stars : 0));
  }

  /* ---------- clima: no modo infinito o tempo muda a cada nível e muda as regras ---------- */
  const CLIMAS = {
    sol: { n: 'Céu limpo', i: '☀️', d: 'Tempo calmo, sem efeitos.' },
    chuva: { n: 'Chuva', i: '🌧️', d: 'A chuva apaga as fogueiras (só 40% da força) e a lama abranda os animais 10%.' },
    neve: { n: 'Neve', i: '❄️', d: 'Animais 20% mais lentos, mas as defesas têm frio e disparam 15% mais devagar. As fogueiras aquecem: +30%.' },
    seca: { n: 'Seca', i: '🌵', d: 'Fogueiras +50%, mas os animais, com sede, vêm 15% mais rápidos e mordem +25%.' },
    trovoada: { n: 'Trovoada', i: '⛈️', d: 'Caem relâmpagos ao calhas: ferem muito os animais, mas também as defesas onde caem.' }
  };
  const CLIMA_ORDER = ['chuva', 'neve', 'seca', 'trovoada'];
  function pickClima(g) {
    if ((g.level || 1) < 2) return 'sol';
    const ops = CLIMA_ORDER.filter(c => c !== g.clima).concat(g.clima !== 'sol' ? ['sol'] : []);
    return ops[Math.floor(g.rr() * ops.length)];
  }
  const fireMul = g => g.clima === 'chuva' ? .4 : g.clima === 'neve' ? 1.3 : g.clima === 'seca' ? 1.5 : 1;
  const climaSpd = g => g.clima === 'chuva' ? .9 : g.clima === 'neve' ? .8 : g.clima === 'seca' ? 1.15 : 1;

  /* ---------- cartas: a cada subida de nível do modo infinito escolhes 1 de 3 ---------- */
  const CARDS = [
    { id: 'carne', n: 'Carne fresca', d: '+1 vida', icon: 'carne', apply: g => { g.lives++; g.maxLives++; } },
    { id: 'saco', n: 'Saco de ossos', d: 'Ganhas ossos já', icon: 'osso', apply: g => { g.bones += 80 + 30 * (g.level || 1); } },
    { id: 'lancas', n: 'Lanças afiadas', d: 'Caçadores com +35% de dano', icon: 'cacador', req: 'cacador', apply: g => { g.mods.dmg.cacador = (g.mods.dmg.cacador || 1) * 1.35; } },
    { id: 'brasas', n: 'Brasas vivas', d: 'Fogueiras queimam +40%', icon: 'fogueira', req: 'fogueira', apply: g => { g.mods.dmg.fogueira = (g.mods.dmg.fogueira || 1) * 1.4; } },
    { id: 'fundo', n: 'Fosso fundo', d: 'Fossos com +40% de dano e mais rápidos', icon: 'fosso', req: 'fosso', apply: g => { g.mods.dmg.fosso = (g.mods.dmg.fosso || 1) * 1.4; g.mods.reload.fosso = (g.mods.reload.fosso || 1) * .75; } },
    { id: 'pedregulho', n: 'Pedregulhos', d: 'Bruto com +35% de dano', icon: 'bruto', req: 'bruto', apply: g => { g.mods.dmg.bruto = (g.mods.dmg.bruto || 1) * 1.35; } },
    { id: 'aljava', n: 'Aljava cheia', d: 'Arqueiras atiram +1 flecha por rajada', icon: 'arqueira', req: 'arqueira', apply: g => { g.mods.shots.arqueira = (g.mods.shots.arqueira || 0) + 1; } },
    { id: 'redes', n: 'Redes de pedra', d: 'Redeiras com +60% de dano', icon: 'redeira', req: 'redeira', apply: g => { g.mods.dmg.redeira = (g.mods.dmg.redeira || 1) * 1.6; } },
    { id: 'tambor', n: 'Tambor grande', d: 'Xamãs dão +15% a mais', icon: 'xama', req: 'xama', apply: g => { g.mods.buff += .15; } },
    { id: 'espinhos', n: 'Estacas com espinhos', d: 'Quem morde uma estaca fica ferido', icon: 'estacas', req: 'estacas', apply: g => { g.mods.thorns += 12; } },
    { id: 'muralha', n: 'Muralha', d: 'Estacas com o dobro da vida', icon: 'estacas', req: 'estacas', apply: g => { g.mods.hp.estacas = (g.mods.hp.estacas || 1) * 2; refreshHpMul(g); } },
    { id: 'couro', n: 'Peles grossas', d: 'Defesas levam −25% de dano', icon: 'torre', apply: g => { g.mods.hurt *= .75; } },
    { id: 'oficina', n: 'Oficina', d: 'Reparar custa −40%', icon: 'torre', apply: g => { g.mods.repair *= .6; } },
    { id: 'heroi', n: 'Herói lendário', d: 'Herói com +40% de dano e +20% de cadência', icon: 'heroi', apply: g => { g.mods.heroDmg *= 1.4; g.mods.heroRate *= 1.2; } },
    { id: 'berro', n: 'Grande berro', d: 'O Grito recarrega 40% mais depressa', icon: 'heroi', apply: g => { g.mods.gritoMul *= .6; } },
    { id: 'poder', n: 'Força dos antigos', d: 'O poder do herói recarrega 40% mais depressa', icon: 'heroi', apply: g => { g.mods.poderMul *= .6; } },
    { id: 'caca', n: 'Boa caça', d: '+15% de ossos por animal', icon: 'osso', apply: g => { g.mods.kill *= 1.15; } },
    { id: 'furia', n: 'Fúria', d: 'Todas as defesas com +10% de dano', icon: 'estrela', apply: g => { g.mods.allDmg *= 1.1; } }
  ];
  function cardChoices(g) {
    const ok = CARDS.filter(c => !c.req || ((!g.cfg.types || g.cfg.types.includes(c.req)) && !g.rules.noTypes.includes(c.req)));
    const out = [];
    while (out.length < 3 && out.length < ok.length) { const c = ok[Math.floor(g.rr() * ok.length)]; if (!out.includes(c.id)) out.push(c.id); }
    return out;
  }
  function applyCard(g, id) {
    if (!g.pendingCards || !g.pendingCards.includes(id)) return false;
    CARDS.find(c => c.id === id).apply(g);
    (g.cards = g.cards || []).push(id); g.pendingCards = null;
    g.events.push({ t: 'card', id }); return true;
  }

  /* ---------- missões diárias: 3 por dia, iguais para todos, somam entre partidas ---------- */
  const MISSOES = [
    { id: 'kills', d: 'Derrota {x} animais', x: [150, 250, 400] },
    { id: 'kill_lobo', d: 'Derrota {x} lobos', x: [60, 100, 160] },
    { id: 'kill_javali', d: 'Derrota {x} javalis', x: [12, 25, 40] },
    { id: 'kill_hiena', d: 'Derrota {x} hienas', x: [15, 30, 50] },
    { id: 'onda', d: 'Chega ao ataque {x} no modo infinito', x: [10, 15, 20], max: true },
    { id: 'nivel', d: 'Chega ao nível {x} no modo infinito', x: [3, 4, 5], max: true },
    { id: 'reparar', d: 'Repara {x} defesas', x: [6, 12, 20] },
    { id: 'melhorar', d: 'Melhora defesas {x} vezes', x: [6, 12, 20] },
    { id: 'perfeitas', d: 'Faz {x} ataques perfeitos', x: [5, 10, 15] },
    { id: 'grito', d: 'Usa o Grito {x} vezes', x: [4, 8, 12] },
    { id: 'build_fogueira', d: 'Constrói {x} fogueiras', x: [4, 7, 10] },
    { id: 'build_estacas', d: 'Põe {x} estacas', x: [20, 35, 50] },
    { id: 'cartas', d: 'Escolhe {x} cartas', x: [2, 3, 5] },
    { id: 'jogos', d: 'Joga {x} partidas', x: [2, 3, 4] },
    { id: 'chefes', d: 'Derrota {x} chefes no modo infinito', x: [1, 2, 3] },
    { id: 'poder', d: 'Usa o poder do herói {x} vezes', x: [3, 6, 10] }
  ];
  const MISSAO_PREMIO = [10, 15, 25];
  function dailyMissions(key) {
    const R = rng(hashStr('missoes-' + key)), out = [];
    while (out.length < 3) {
      const m = MISSOES[Math.floor(R() * MISSOES.length)];
      if (out.some(o => o.id === m.id)) continue;
      const k = Math.floor(R() * 3);
      out.push({ id: m.id, x: m.x[k], max: !!m.max, txt: m.d.replace('{x}', m.x[k]), premio: MISSAO_PREMIO[k] });
    }
    return out;
  }

  const TOWER_ORDER = ['cacador', 'fogueira', 'fosso', 'bruto', 'arqueira', 'redeira', 'xama', 'estacas'];

  /* ---------- animais ---------- */
  const ENEMIES = {
    lobo:   { n: 'Lobo', hp: 28, bite: 5, spd: 1.45, armor: 0, bones: 4, size: .85, gap: .45, from: 1 },
    javali: { n: 'Javali', hp: 90, pele: 3, bite: 9, spd: 1.15, armor: .2, bones: 6, size: .9, gap: .9, from: 2 },
    hiena:  { n: 'Hiena', hp: 42, bite: 6, spd: 1.9, armor: 0, bones: 5, size: .85, gap: .35, from: 3 },
    abutre: { n: 'Abutre', hp: 48, bite: 5, spd: 1.3, armor: 0, bones: 5, size: 1.2, fly: true, gap: 1, from: 4 },
    tigre:  { n: 'Tigre dentes-de-sabre', hp: 75, pele: 3, bite: 10, spd: 1.5, armor: 0, bones: 7, size: 1, jump: true, gap: 1, from: 5 },
    corvo:  { n: 'Corvo', hp: 20, bite: 3, spd: 1.65, armor: 0, bones: 2, size: .8, fly: true, gap: .28, from: 6 },
    urso:   { n: 'Urso das cavernas', hp: 220, pele: 8, bite: 16, spd: .8, armor: .5, bones: 11, size: 1.15, gap: 1.5, from: 7 },
    rinoceronte: { n: 'Rinoceronte-lanudo', hp: 340, pele: 10, bite: 22, spd: .85, armor: .35, bones: 15, size: 1.3, gap: 1.8, charge: true, from: 9 },
    mamute: { n: 'Mamute', hp: 700, pele: 12, bite: 45, spd: .5, armor: .3, bones: 60, size: 1.6, boss: true, gap: 3, from: 5 },
    // chefes do modo infinito, cada um com a sua mecânica (from: 99 = nunca aparecem nas ondas normais)
    rasga: { n: 'Rasga-Tudo', hp: 480, pele: 8, bite: 30, spd: .75, armor: .35, bones: 40, size: 1.55, boss: true, wrecker: true, spr: 'javali', gap: 3, from: 99 },
    maeursa: { n: 'Mãe-Ursa', hp: 950, pele: 10, bite: 30, spd: .55, armor: .45, bones: 50, size: 1.6, boss: true, mother: true, spr: 'urso', gap: 3, from: 99 },
    cria: { n: 'Cria de urso', hp: 70, pele: 2, bite: 6, spd: 1.35, armor: .15, bones: 2, size: .7, spr: 'urso', gap: .4, from: 99 },
    abutrerei: { n: 'Abutre-rei', hp: 560, bite: 20, spd: .6, armor: .1, bones: 45, size: 1.9, boss: true, fly: true, caller: true, spr: 'abutre', gap: 3, from: 99 },
    tigrerei: { n: 'Tigre-rei', hp: 680, pele: 5, bite: 25, spd: 1.2, armor: .2, bones: 45, size: 1.5, boss: true, kingjump: true, spr: 'tigre', gap: 3, from: 99 }
  };
  const ENEMY_ORDER = ['lobo', 'javali', 'hiena', 'tigre', 'urso', 'rinoceronte', 'abutre', 'corvo', 'mamute', 'rasga', 'maeursa', 'abutrerei', 'tigrerei'];
  // no modo infinito vem um chefe a cada 6 ondas, sempre por esta ordem (e depois mais de um)
  const CHEFES = ['rasga', 'maeursa', 'abutrerei', 'tigrerei', 'mamute'];

  /* ---------- desafios ---------- */
  const CHALLENGES = [
    { id: 'semfogo', n: 'Sem fogo', d: 'Vence sem fogueiras', icon: 'fogueira', rules: { noTypes: ['fogueira'] } },
    { id: 'manada', n: 'A manada', d: '3 mamutes no ataque 10', icon: 'mamute', rules: { bossWave: { 10: 3 } } },
    { id: 'sougo', n: 'Só o herói', d: 'Só o teu herói e estacas', icon: 'ugo', rules: { onlyTypes: ['estacas'], ugoMult: 2.5, ugoRange: 4.5, ugoRate: 3, gritoCd: 10 } },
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
      seed: hashStr('mapa-' + key), ...fullAccess()
    };
  }
  function challengeConfig(id) {
    const c = CHALLENGES.find(x => x.id === id);
    if (!c) return null;
    return { mode: 'desafio', code: 'c-' + id, id, title: c.n, ruleNames: [c.d], rules: mergeRules([c.rules]), seed: hashStr('desafio-' + id), ...fullAccess() };
  }
  function freeConfig(seed) {
    seed = seed >>> 0;
    return { mode: 'livre', code: 's-' + seed, title: 'Jogo livre', ruleNames: [], rules: mergeRules([]), seed, ...fullAccess() };
  }
  function fullAccess() {
    return { waves: TOTAL_WAVES, off: 0, types: TOWER_ORDER.slice(), enemies: ENEMY_ORDER.slice(), maxLv: 2, specs: true, start: 280, boss: n => n % 5 === 0 ? (n === TOTAL_WAVES ? 2 : 1) : 0 };
  }

  /* ---------- aventura: níveis ---------- */
  const LEVEL_NAMES = ['O primeiro lobo', 'Javalis no vale', 'O riso das hienas', 'Sombras no céu', 'O primeiro mamute',
    'Nuvem de corvos', 'O urso acordou', 'Noite sem lua', 'Chifres de pedra', 'A grande manada',
    'Inverno sem fim', 'Fome de lobo', 'Os dentes-de-sabre', 'A última fogueira', 'O rei mamute'];
  const LEVELS = LEVEL_NAMES.length;
  const LEVEL_WAVES = [5, 6, 6, 7, 7, 8, 8, 8, 9, 9, 10, 10, 10, 11, 12];
  // o que abre em cada nível (para mostrar ao jogador)
  function levelUnlocks(L) {
    const towers = TOWER_ORDER.filter(t => TOWERS[t].unlock === L);
    const enemies = ENEMY_ORDER.filter(e => ENEMIES[e].from === L);
    const perks = [];
    if (L === 3) perks.push('Nível 3 das defesas (torres!)');
    if (L === 5) perks.push('Especializações');
    if (L === 3) perks.push('Ameaças especiais nos ataques');
    return { towers, enemies, perks };
  }
  // com o passar dos níveis podes ter mais defensores (as estacas não contam)
  function maxTowersAt(L) { return 4 + 2 * L; }
  function levelConfig(L) {
    L = Math.max(1, Math.min(LEVELS, L | 0));
    return {
      mode: 'nivel', code: 'n-' + L, level: L, title: LEVEL_NAMES[L - 1], ruleNames: [],
      rules: mergeRules([{ maxTowers: maxTowersAt(L) }]), seed: hashStr('aventura'), // o mesmo cenário em todos os níveis
      waves: LEVEL_WAVES[L - 1], off: Math.round((L - 1) * 1.6),
      types: TOWER_ORDER.filter(t => TOWERS[t].unlock <= L),
      enemies: ENEMY_ORDER.filter(e => ENEMIES[e].from <= L),
      maxLv: L >= 3 ? 2 : 1, specs: L >= 5,
      bounty: 1 / (1 + .12 * (L - 1)), // nos níveis avançados cada animal vale menos ossos
      hpMul: 1 + .04 * (L - 1), // e é mais resistente
      start: 200 + 50 * (L - 1),
      boss: n => n === LEVEL_WAVES[L - 1] && (L % 5 === 0 || L >= 11) ? (L >= 15 ? 2 : 1) : 0
    };
  }
  /* ---------- ameaças especiais das ondas (modo infinito): obrigam a escolher bem os tipos e as melhorias ---------- */
  const TRACOS = {
    couraca: { n: 'Couraça', d: 'Animais blindados: flechas e golpes pequenos quase não entram. Usa fogo e golpes fortes (Bruto, Fosso, lanças pesadas).', curta: 'Usa fogo e golpes fortes.', from: 3 },
    pressa: { n: 'Pressa', d: 'Animais muito rápidos: abranda-os com Fogueiras e Redeiras e alonga o labirinto.', curta: 'Abranda-os com Fogueiras e Redeiras.', from: 4 },
    gigantes: { n: 'Gigantes', d: 'Poucos animais, mas enormes: precisas de dano forte num só alvo (Caçador e Arqueira melhorados).', curta: 'Precisas de muito dano num só alvo.', from: 5 },
    manada: { n: 'Manada', d: 'Muitos animais mais fracos: o dano em área do Bruto e da Fogueira resolve.', curta: 'Dano em área: Bruto e Fogueira.', from: 3 },
    ceu: { n: 'Céu escuro', d: 'Bandos de aves a voar direto à caverna: só a Arqueira, a Redeira e o herói lhes acertam.', curta: 'Arqueiras, Redeiras e o herói.', from: 6 }
  };
  const TRACO_ORDER = ['couraca', 'pressa', 'gigantes', 'manada', 'ceu'];

  /* ---------- heróis: o Francisco e a Alice defendem a caverna (cada um com o seu jeito) ---------- */
  const HEROIS = {
    hugo: { n: 'Francisco', d: 'Pedradas fortes: +35% de dano', dmg: 1.35, rate: 1, range: 0, poder: { n: 'Pedregulho', d: 'Atira um pedregulho enorme: esmaga e atordoa tudo à volta', cd: 32 } },
    alice: { n: 'Alice', d: 'Pedradas rápidas: atira mais depressa e mais longe', dmg: 1, rate: 1.4, range: .6, poder: { n: 'Chuva de pedras', d: 'Faz chover pedras numa zona larga: acerta também nas aves', cd: 28 } }
  };
  const HEROI_ORDER = ['hugo', 'alice'];

  /* ---------- modo infinito: as ondas nunca acabam e o nível sobe sem parar o jogo ---------- */
  const WAVES_PER_LEVEL = 4;
  // a partir do ataque 16 os animais ficam cada vez mais resistentes (cresce sem parar: o modo infinito tem de acabar)
  const INF_RAMPA = 1.045, INF_RAMPA_DE = 16;
  // no modo infinito, depois do nível 6 só abre mais 1 defesa por nível
  const infMaxTowers = L => maxTowersAt(Math.min(L, 6)) + Math.max(0, L - 6);
  const infLevelOf = n => 1 + Math.floor((Math.max(1, n) - 1) / WAVES_PER_LEVEL);
  function infiniteConfig(seed) {
    const c = {
      mode: 'infinito', code: 'infinito', title: 'Modo infinito', ruleNames: [], rules: mergeRules([]),
      seed: seed == null ? hashStr('infinito') : seed >>> 0, waves: Infinity, off: 0, start: 220, level: 1,
      boss: n => n % 6 === 0 ? { type: CHEFES[(n / 6 - 1) % CHEFES.length], count: 1 + Math.floor((n / 6 - 1) / CHEFES.length) } : 0, tracos: true,
      bounty: 1, hpMul: 1, cards: true, clima: true
    };
    setInfLevel(c, 1);
    return c;
  }
  // abre defesas, animais e melhorias conforme o nível (o mesmo ritmo da antiga aventura)
  function setInfLevel(c, L) {
    c.level = L;
    c.rules.towerHurt = Math.min(2, .8 + .15 * (L - 1)); // as mordidas doem cada vez mais
    c.types = TOWER_ORDER.filter(t => TOWERS[t].unlock <= L);
    c.enemies = ENEMY_ORDER.filter(e => ENEMIES[e].from <= L);
    c.maxLv = L >= 3 ? 2 : 1; c.specs = L >= 5;
    c.rules.maxTowers = infMaxTowers(L);
    c.bounty = 1 / (1 + .15 * (L - 1)); // mais à frente cada animal vale menos ossos
  }
  // força de cada onda no modo infinito: os animais ficam mais resistentes e dão menos ossos
  function infWaveCfg(c, n) {
    const L = infLevelOf(n);
    const first = L > 1 && n === (L - 1) * WAVES_PER_LEVEL + 1; // os animais novos do nível só vêm a partir da 2.ª onda: dá tempo de construir a defesa nova
    return { ...c, enemies: ENEMY_ORDER.filter(e => ENEMIES[e].from < L || (ENEMIES[e].from === L && !first)), nScale: .7, nQuad: .012, hpMul: (1 + .03 * n) * Math.pow(INF_RAMPA, Math.max(0, n - INF_RAMPA_DE)), wander: Math.min(.45, .12 + .012 * n) };
  }
  function ensureWaves(g) {
    if (isFinite(g.total)) return;
    while (g.waves.length < g.wave + 2) { const n = g.waves.length + 1; g.waves.push(makeWave(n, g.rw, infWaveCfg(g.cfg, n))); }
  }

  function mergeRules(list) {
    const r = { noTypes: [], onlyTypes: null, maxTowers: Infinity, enemyMult: {}, boneMult: 1, enemySpeed: 1, towerRate: 1, bossWave: {}, ugoMult: 1, ugoRange: 3.2, ugoRate: 1.2, gritoCd: 25, costMult: {}, towerHurt: .25 };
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
  function makeWave(n, R, cfg) {
    // ameaça especial: a partir do nível 3 do modo infinito, cada vez mais frequente
    let traco = null;
    if (cfg.tracos) {
      const L = infLevelOf(n), ok = TRACO_ORDER.filter(t => TRACOS[t].from <= L);
      if (ok.length && n > 8 && R() < Math.min(.8, .25 + .05 * (L - 3))) traco = ok[Math.floor(R() * ok.length)];
    }
    const cMul = traco === 'manada' ? 1.7 : traco === 'gigantes' ? .45 : 1;
    const ns = 1 + (n - 1) * (cfg.nScale || 1) + (n - 1) * (n - 1) * (cfg.nQuad || 0); // no modo infinito: começa devagar e acelera
    const rules = cfg.rules, k = ns + cfg.off; // k = força da onda
    const groups = [];
    const m = t => rules.enemyMult[t] || 1;
    const ok = t => cfg.enemies.includes(t);
    // nos níveis da aventura as primeiras ondas são mais leves e vão crescendo
    const ramp = cfg.off ? Math.min(1, .7 + .3 * (n - 1) / Math.max(1, cfg.waves - 2)) : 1;
    const pack = (type, count) => {
      if (!ok(type)) return;
      count = Math.round(count * m(type) * cMul * (type === 'lobo' ? Math.max(ramp, .7) : ramp));
      while (count > 0) {
        const big = type === 'lobo' || type === 'hiena' || type === 'corvo';
        const c = big ? Math.min(count, 3 + Math.floor(R() * 4)) : Math.min(count, 1 + Math.floor(R() * 2));
        groups.push({ type, count: c }); count -= c;
      }
    };
    pack('lobo', 5 + k * 1.1);
    if (k >= 2) pack('javali', Math.floor(k / 2));
    if (k >= 3) pack('hiena', Math.floor((k - 1) / 2) + 1);
    if (k >= 4) pack('abutre', Math.floor((k - 1) / 3));
    if (k >= 5) pack('tigre', Math.floor((k - 2) / 3) + (k >= 12 ? 1 : 0));
    if (k >= 6) pack('corvo', 3 + Math.floor(k / 2));
    if (k >= 7) pack('urso', Math.floor((k - 3) / 4));
    if (k >= 9) pack('rinoceronte', Math.floor((k - 5) / 5));
    if (traco === 'ceu') { pack('abutre', 3 + k / 3); pack('corvo', 5 + k / 2); }
    for (let i = groups.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [groups[i], groups[j]] = [groups[j], groups[i]]; }
    const boss = rules.bossWave[n] != null ? rules.bossWave[n] : cfg.boss(n);
    if (boss) groups.push(typeof boss === 'object' ? boss : { type: 'mamute', count: boss });
    const kh = ns + cfg.off * 1.25, sc = (1 + 0.1 * (kh - 1) + 0.01 * (kh - 1) * (kh - 1)) * (cfg.hpMul || 1) * (traco === 'gigantes' ? 2.4 : traco === 'manada' ? .7 : 1);
    const arm = traco === 'couraca' ? .4 : 0, spdMul = traco === 'pressa' ? 1.4 : 1;
    const spawns = []; const preview = {};
    let t = 0;
    for (const g of groups) {
      const wp = WANDER.includes(g.type) ? (cfg.wander != null ? cfg.wander : .12) : 0; // alguns andam por caminhos ao calhas
      for (let q = 0; q < g.count; q++) { spawns.push({ t, type: g.type, hpMul: sc, x: R(), arm, spdMul, wander: R() < wp }); t += ENEMIES[g.type].gap; }
      preview[g.type] = (preview[g.type] || 0) + g.count;
      t += 1.4;
    }
    return { n, spawns, preview, traco };
  }

  const WANDER = ['lobo', 'javali', 'hiena', 'urso', 'rinoceronte'];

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
      bones: cfg.start || 250, lives: LIVES, maxLives: LIVES, total: cfg.waves || TOTAL_WAVES, wave: 0, score: 0, kills: 0, perfect: 0, time: 0, phase: 1,
      state: 'build', active: [], results: [], waves: [], fields: null,
      ugo: { cd: 0, gritoCd: 0, poderCd: 8 }, over: false, won: false, nextId: 1, lastStart: -99,
      traps: new Array(N).fill(null), rr: rng(cfg.seed ^ 0x5bd1e995), heroi: HEROIS[cfg.heroi] ? cfg.heroi : 'hugo', clima: 'sol', raioT: 6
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
    const RW2 = cfg.mode === 'nivel' ? rng(hashStr('ondas-' + cfg.level)) : RW; // ondas próprias de cada nível
    if (isFinite(g.total)) for (let n = 1; n <= g.total; n++) g.waves.push(makeWave(n, RW2, cfg));
    else { g.rw = RW2; g.level = 1; ensureWaves(g); }
    g.fields = computeFields(grid);
    g.basePath = g.fields.d[ENTRY];
    applyPerm(g, cfg.perm || {});
    if (cfg.carry) loadCarry(g, cfg.carry);
    return g;
  }

  /* ---------- passar de nível sem recomeçar o cenário ---------- */
  // guarda as defesas e os ossos para o nível seguinte
  function makeCarry(g) {
    return {
      bones: g.bones,
      towers: g.towers.map(t => ({ type: t.type, c: t.c, r: t.r, lv: t.lv, spec: t.spec, target: t.target, invested: t.invested }))
    };
  }
  function levelBonus(L) { return 60 + 15 * L; }
  function loadCarry(g, carry) {
    for (const o of carry.towers || []) {
      const i = o.r * COLS + o.c, d = TOWERS[o.type];
      if (!d || g.grid[i] || g.traps[i] || i === ENTRY || i === EXIT) continue;
      const t = { id: g.nextId++, type: o.type, c: o.c, r: o.r, lv: Math.min(o.lv || 0, d.lv.length - 1), spec: o.spec || null, cd: 0,
        invested: o.invested || d.cost, phase: 0, target: o.target || 'primeiro', buff: 0, rateBuff: 0, aim: 0 };
      t.hpMul = hpMulFor(g, o.type); t.hp = maxHpOf(t); // passar de nível repara tudo
      if (d.kind === 'trap') g.traps[i] = t; else g.grid[i] = t;
      g.towers.push(t);
      if (computeFields(g.grid).d[ENTRY] === Infinity) { g.grid[i] = null; g.towers.pop(); } // nunca fechar o caminho
    }
    g.bones = (carry.bones || 0) + levelBonus(g.cfg.level || 1);
    g.fields = computeFields(g.grid);
  }

  function costOf(g, type) { return Math.round(TOWERS[type].cost * (g.rules.costMult[type] || 1)); }
  function towerCount(g) { return g.towers.filter(t => t.type !== 'estacas').length; }
  function allowed(g, type) {
    const r = g.rules;
    if (g.cfg.types && !g.cfg.types.includes(type)) return 'Abre no nível ' + TOWERS[type].unlock;
    if (r.noTypes.includes(type)) return 'Não é permitido neste desafio';
    if (r.onlyTypes && !r.onlyTypes.includes(type)) return 'Não é permitido neste desafio';
    if (type !== 'estacas' && towerCount(g) >= r.maxTowers) return 'Máximo de ' + r.maxTowers + ' defesas' + (g.cfg.level ? ' neste nível' : '');
    return null;
  }

  function cellOf(x, y) { return Math.round(y) * COLS + Math.round(x); }

  function canPlace(g, c, r, type) {
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return { ok: false, why: '' };
    const i = r * COLS + c;
    if (i === ENTRY || i === EXIT) return { ok: false, why: 'A entrada e a caverna têm de ficar livres' };
    if (g.grid[i] || g.traps[i]) return { ok: false, why: 'Esta casa está ocupada' };
    const na = allowed(g, type); if (na) return { ok: false, why: na };
    if (g.bones < costOf(g, type)) return { ok: false, why: 'Faltam ossos' };
    if (TOWERS[type].kind === 'trap') return { ok: true }; // o fosso não bloqueia o caminho
    for (const e of g.enemies) {
      if (e.fly) continue;
      if (cellOf(e.x, e.y) === i || e.tc + e.tr * COLS === i) return { ok: false, why: 'Há um animal nessa casa' };
    }
    g.grid[i] = { type: 'estacas' };
    const f = computeFields(g.grid);
    g.grid[i] = null;
    if (f.d[ENTRY] === Infinity) return { ok: false, why: 'Assim fechas o caminho: deixa sempre uma passagem' };
    for (const e of g.enemies) {
      if (e.fly || e.type === 'mamute' || e.type === 'tigrerei') continue;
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
    t.hpMul = hpMulFor(g, type); t.hp = maxHpOf(t);
    if (TOWERS[type].kind === 'trap') g.traps[r * COLS + c] = t; else g.grid[r * COLS + c] = t;
    g.towers.push(t); g.bones -= cost;
    g.fields = computeFields(g.grid);
    g.events.push({ t: 'build', type });
    return { ok: true, tower: t };
  }

  // custo do próximo nível; null se já está no máximo (ou se o nível ainda não abriu)
  function upgradeCost(g, t) {
    const d = TOWERS[t.type];
    if (t.lv < d.lv.length - 1 && t.lv < g.cfg.maxLv) return d.lv[t.lv + 1].c;
    return null;
  }
  function lockedNext(g, t) { // o próximo nível existe mas ainda está fechado
    const d = TOWERS[t.type];
    if (t.lv < d.lv.length - 1 && t.lv >= g.cfg.maxLv) return 'Nível ' + (t.lv + 2) + ' abre no nível 3';
    if (t.lv === d.lv.length - 1 && d.specs.length && !t.spec && !g.cfg.specs) return 'Especializações abrem no nível 5';
    return null;
  }
  function upgrade(g, t) {
    const c = upgradeCost(g, t);
    if (c == null || g.bones < c) return false;
    const m0 = maxHpOf(t); g.bones -= c; t.invested += c; t.lv++; if (!t.broken) t.hp += maxHpOf(t) - m0; g.events.push({ t: 'upgrade', c: t.c, r: t.r, txt: 'Nível ' + (t.lv + 1) + '!' }); g.fx.push({ k: 'evolui', x: t.c, y: t.r, t: 0, life: .9, lv: t.lv }); return true;
  }
  function specialize(g, t, id) {
    const d = TOWERS[t.type];
    if (t.spec || t.lv !== d.lv.length - 1 || !g.cfg.specs) return false;
    const s = d.specs.find(x => x.id === id);
    if (!s || g.bones < s.c) return false;
    const m0 = maxHpOf(t); g.bones -= s.c; t.invested += s.c; t.spec = id; if (!t.broken) t.hp += maxHpOf(t) - m0; g.events.push({ t: 'upgrade', c: t.c, r: t.r, txt: s.n + '!' }); g.fx.push({ k: 'evolui', x: t.c, y: t.r, t: 0, life: 1.1, lv: 3 }); return true;
  }
  function sellValue(g, t) { return t.phase === g.phase && g.state === 'build' ? t.invested : Math.floor(t.invested * 0.7 * (t.broken ? .3 : .5 + .5 * hpFrac(t))); }
  function sell(g, t) {
    g.bones += sellValue(g, t);
    if (g.traps[t.r * COLS + t.c] === t) g.traps[t.r * COLS + t.c] = null; else g.grid[t.r * COLS + t.c] = null;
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
      case 'fogo': s.burn = 20; break;
      case 'grande': s.range += .6; s.dps *= 1.5; s.pulse *= 1.6; break;
      case 'tochas': s.slow = .7; break;
      case 'buraco': s.radius = 1; break;
      case 'veneno': s.bleed = 35; s.bleedT = 4; break;
      case 'pesada': s.root = 1.6; s.dmg *= 3; break;
      case 'larga': s.area = 1.6; s.targets = 2; break;
      case 'avalanche': s.targets = 3; s.splash = 1.3; s.frags = 0; break;
      case 'atordoa': s.stun = 1.2; break;
      case 'rapida': s.rate *= 2; break;
      case 'certeira': s.dmg *= 5; s.shots = 1; s.targets = 1; s.pierce = 3; s.fast = 1; s.range += .8; break;
    }
    const M = g.mods;
    if (M) { // cartas e melhorias permanentes (e a tribo variada)
      const dm = (M.dmg[t.type] || 1) * M.allDmg * (1 + (g.vari || 0));
      if (s.dmg) s.dmg *= dm; if (s.dps) s.dps *= dm; if (s.pulse) s.pulse *= dm; if (s.bleed) s.bleed *= dm;
      if (M.shots[t.type] && s.shots) s.shots += M.shots[t.type];
      if (M.reload[t.type] && s.reload) s.reload *= M.reload[t.type];
      if (s.buff != null) s.buff += M.buff;
    }
    if (d.kind !== 'buff' && d.kind !== 'wall') {
      const b = t.buff || 0;
      if (s.dmg) s.dmg *= 1 + b;
      if (s.dps) s.dps *= 1 + b;
      if (s.pulse) s.pulse *= 1 + b;
      if (s.range) s.range *= 1 + b * .4;
      if (s.bleed) s.bleed *= 1 + b;
      if (s.rate) s.rate *= (1 + (t.rateBuff || 0)) * g.rules.towerRate;
      if (s.reload) s.reload /= (1 + (t.rateBuff || 0)) * g.rules.towerRate;
    }
    if (g.clima && g.clima !== 'sol') {
      if (t.type === 'fogueira') { const fm = fireMul(g); if (s.dps) s.dps *= fm; if (s.pulse) s.pulse *= fm; }
      if (g.clima === 'neve' && s.rate) s.rate *= .85;
      if (g.clima === 'neve' && s.reload) s.reload /= .85;
    }
    const ef = towerEff(t);
    if (ef < 1) {
      if (s.rate) s.rate *= ef; if (s.dps) s.dps *= ef; if (s.pulse) s.pulse *= ef; if (s.reload) s.reload /= Math.max(ef, .05); if (s.buff) s.buff *= ef;
    }
    if (d.kind === 'buff') { s.reach = t.spec === 'espiritos' ? 2 : 1; s.rateBuff = t.spec === 'ritmo' ? .3 : 0; }
    return s;
  }

  // tribo variada: cada tipo diferente de defesa (a funcionar) dá +6% de dano a todas, até +36%
  function variedade(g) { const n = new Set(g.towers.filter(t => t.type !== 'estacas' && !t.broken).map(t => t.type)).size; return Math.min(.36, .06 * Math.max(0, n - 1)); }
  function applyBuffs(g) {
    g.vari = variedade(g);
    for (const t of g.towers) { t.buff = 0; t.rateBuff = 0; }
    for (const x of g.towers) {
      if (x.type !== 'xama' || x.broken) continue;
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
    if (g.over || g.wave >= g.total) return false;
    if (g.state === 'build') return true;
    const last = g.active[g.active.length - 1];
    return last && last.idx >= last.w.spawns.length;
  }
  function startWave(g) {
    if (!canCallNext(g)) return false;
    const early = g.state === 'wave';
    g.wave++;
    if (!isFinite(g.total)) {
      const L = infLevelOf(g.wave);
      if (L > g.level) { // sobe de nível sem parar: abre coisas novas, dá ossos e devolve uma vida
        g.level = L; setInfLevel(g.cfg, L);
        const bonus = levelBonus(L); g.bones += bonus;
        const life = g.lives < g.maxLives; if (life) g.lives++;
        if (L % RESTAURO_CADA === 0 && precisaRestauro(g)) restaurar(g, 'nivel');
        if (g.cfg.cards) g.pendingCards = cardChoices(g);
        if (g.cfg.clima) { const c = pickClima(g); if (c !== g.clima) { g.clima = c; g.raioT = 4; g.events.push({ t: 'clima', c }); } }
        g.events.push({ t: 'level', L, bonus, life, unlocks: levelUnlocks(L), cards: g.pendingCards || null });
      }
      ensureWaves(g);
    }
    g.active.push({ w: g.waves[g.wave - 1], t: 0, idx: 0, lost: 0, n: g.wave });
    if (early) { g.bones += 15; g.events.push({ t: 'bonus', v: 15 }); }
    g.state = 'wave';
    g.events.push({ t: 'wave', n: g.wave });
    return true;
  }

  function spawn(g, s, aw) {
    const E = ENEMIES[s.type];
    const hp = E.hp * s.hpMul;
    const e = { id: g.nextId++, type: s.type, hp, maxhp: hp, spd: E.spd * (s.spdMul || 1), armor: Math.min(.85, E.armor + (s.arm ? .25 : 0)), pele: (E.pele || 0) + (s.arm ? 8 : 0), armored: !!s.arm, fly: !!E.fly, wave: aw.n, wander: !!s.wander, bite: E.bite * Math.sqrt(s.hpMul) * (s.arm ? 1.25 : 1), biteCd: .6,
      x: 4, y: -.5, tc: 4, tr: 0, jump: E.jump ? 1 : 0, slow: 0, stun: 0, burn: 0, burnDps: 0, dir: 1, dist: 99, hit: 0 };
    if (e.fly) { e.x = .5 + s.x * 7; e.y = -1; e.tx = 4; e.ty = 13.1; }
    e.hpMul = s.hpMul; e.boss = !!E.boss;
    if (E.mother) e.calls = 2; if (E.caller) { e.calls = 4; e.callT = 4; }
    g.enemies.push(e);
    if (E.boss) g.events.push({ t: 'chefe', type: s.type });
  }
  // crias da Mãe-Ursa e corvos do Abutre-rei: nascem onde está o chefe e contam para a mesma onda
  function spawnFrom(g, p, type, k) {
    const E = ENEMIES[type], hp = E.hp * p.hpMul;
    const e = { id: g.nextId++, type, hp, maxhp: hp, spd: E.spd, armor: E.armor, pele: E.pele || 0, fly: !!E.fly, wave: p.wave, bite: E.bite * Math.sqrt(p.hpMul), biteCd: .8, hpMul: p.hpMul,
      x: p.x + Math.cos(k * 2.1) * .3, y: p.y + Math.sin(k * 2.1) * .3, tc: p.tc, tr: p.tr, jump: 0, slow: 0, stun: .3, burn: 0, burnDps: 0, dir: p.dir, dist: p.dist, hit: 0 };
    if (e.fly) { e.tx = 4; e.ty = 13.1; }
    g.enemies.push(e);
  }

  function fieldFor(g, e) {
    const f = g.fields;
    if (e.type === 'mamute' || e.type === 'tigrerei') return f.dm;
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
      else if (isWall(j) && (e.type === 'mamute' || e.type === 'tigrerei')) v = g.fields.dm[j] + 2;
      else continue;
      const straight = (j - cur) === e.lastStep ? -0.01 : 0;
      if (v + straight < bv) { bv = v + straight; best = j; }
    }
    // errante: muitas vezes vira para uma casa ao calhas (sem voltar para trás), desde que dali ainda chegue à caverna
    if (e.wander && best >= 0 && g.rr() < .45) {
      const opts = NB[cur].filter(j => g.grid[j] === null && F[j] < Infinity && j !== e.prev);
      if (opts.length) best = opts[Math.floor(g.rr() * opts.length)];
    }
    if (best < 0) return;
    e.prev = cur;
    e.lastStep = best - cur;
    if (isWall(best) && e.type === 'tigre') { e.jump = 0; e.jumping = 1; }
    if (isWall(best) && e.type === 'tigrerei') e.jumping = 1;
    e.tc = best % COLS; e.tr = (best / COLS) | 0;
  }

  function damage(g, e, dmg, phys) {
    if (e.hp <= 0) return;
    if (phys) { // couro: tira uma parte do golpe e a pele grossa ainda desconta um valor fixo a cada golpe (as flechas pequenas quase não entram)
      const d0 = dmg, d1 = d0 * (1 - e.armor); dmg = Math.max(d0 * .1, d1 - (e.pele || 0));
      if (e.pele && dmg < d1 * .5 && g.time - (e.tinkAt || -9) > .8) { e.tinkAt = g.time; g.events.push({ t: 'tink', x: e.x, y: e.y }); }
    }
    dmg *= 1 + cansaco(g, e); e.hp -= dmg; e.hit = .12;
    if (ENEMIES[e.type].mother && e.calls > 0 && e.hp > 0 && e.hp < e.maxhp * e.calls / 3) { // ferida: chama 3 crias
      e.calls--; for (let k = 0; k < 3; k++) spawnFrom(g, e, 'cria', k);
      g.events.push({ t: 'chama', x: e.x, y: e.y, type: e.type });
    }
    if (e.hp <= 0) {
      if (e.boss) g.events.push({ t: 'chefeMorto', type: e.type, x: e.x, y: e.y });
      const E = ENEMIES[e.type];
      const b = Math.max(1, Math.round(E.bones * g.rules.boneMult * (g.cfg.bounty || 1) * g.mods.kill));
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

  /* poder ativo do herói: aponta-se a um sítio do mapa */
  function poderMax(g) { return HEROIS[g.heroi].poder.cd * (g.mods ? g.mods.poderMul : 1); }
  function poderForca(g) { return (1 + .3 * ((g.level || g.cfg.level || 1) - 1)) * g.rules.ugoMult * (g.mods ? g.mods.heroDmg : 1); }
  function poder(g, x, y) {
    if (g.over || g.ugo.poderCd > 0) return false;
    x = Math.max(0, Math.min(COLS - 1, x)); y = Math.max(0, Math.min(ROWS - 1, y));
    g.ugo.poderCd = poderMax(g);
    const F = poderForca(g);
    if (g.heroi === 'alice') { // 14 pedras a cair do céu ao longo de 1,4 s
      for (let k = 0; k < 14; k++) {
        const a = g.rr() * 6.283, r = Math.sqrt(g.rr()) * 1.7, tx = x + Math.cos(a) * r, ty = y + Math.sin(a) * r * .8;
        g.projs.push({ k: 'pedra', chuva: true, x: tx + .6, y: ty - 4, sx: tx + .6, sy: ty - 4, e: null, tx, ty, spd: 9, dmg: 34 * F, splash: .6, air: true, frags: 0, lv: 0, size: .3, delay: k * .1 });
      }
    } else { // pedregulho enorme
      g.projs.push({ k: 'pedra', big: true, x: 3.4, y: 12.8, sx: 3.4, sy: 12.8, e: null, tx: x, ty: y, spd: 11, dmg: 170 * F, splash: 1.35, stun: 1.6, frags: 4, lv: 2, size: 1.05 });
    }
    g.events.push({ t: 'poder', heroi: g.heroi, x, y });
    return true;
  }
  function grito(g) {
    if (g.ugo.gritoCd > 0 || g.over) return false;
    g.ugo.gritoCd = gritoMax(g);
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
    for (const e of g.enemies) {
      e.slow = 0; if (e.hit > 0) e.hit -= dt;
      if (e.netT > 0) { e.netT -= dt; e.slow = e.netSlow; }
    }
    // fogueiras (aura)
    for (const t of g.towers) {
      if (t.type !== 'fogueira' || t.broken) continue;
      const s = stats(g, t);
      for (const e of g.enemies) {
        if (e.fly || e.hp <= 0) continue;
        if (Math.hypot(e.x - t.c, e.y - t.r) <= s.range) { damage(g, e, s.dps * dt, false); e.slow = Math.max(e.slow, s.slow); }
      }
    }
    // movimento
    for (const e of g.enemies) {
      if (e.hp <= 0) continue;
      if (e.burn > 0) { e.burn -= dt; damage(g, e, e.burnDps * dt, false); if (e.burn <= 0) e.burnDps = 0; }
      if (e.stun > 0) { e.stun -= dt; continue; }
      // morde a defesa mais perto por onde passa (atordoados, presos ou a arder muito não mordem)
      e.biteCd -= dt;
      if (e.biteCd <= 0 && e.y > 0) {
        let bt = null;
        if (e.fly) { // as aves descem sobre qualquer defesa por baixo (as barreiras não as travam)
          let bd = .9;
          for (const t of g.towers) {
            if (t.broken || t.type === 'estacas') continue;
            const dd = Math.hypot(t.c - e.x, t.r - e.y); if (dd < bd) { bd = dd; bt = t; }
          }
        } else if (ENEMIES[e.type].wrecker) { // Rasga-Tudo: chega a tudo à volta, também por cima das barreiras
          let bd = 1.6;
          for (const t of g.towers) {
            if (t.broken) continue;
            const dd = Math.hypot(t.c - e.x, t.r - e.y) + (t.type === 'estacas' ? .8 : 0); if (dd < bd) { bd = dd; bt = t; }
          }
        } else { // em terra só chegam ao que está mesmo ao lado (ou por baixo, no fosso): uma barreira protege as defesas de trás
          const cx = Math.round(e.x), cy = Math.round(e.y);
          if (cx >= 0 && cx < COLS && cy >= 0 && cy < ROWS) {
            const ci = cy * COLS + cx; let wall = null;
            const tp = g.traps[ci]; if (tp && !tp.broken) bt = tp;
            for (const j of NB[ci]) {
              const t = g.grid[j];
              if (!t || t.obstacle || t.broken || !TOWERS[t.type]) continue;
              if (t.type === 'estacas') { if (!wall || t.hp < wall.hp) wall = t; }
              else if (!bt || hpFrac(t) < hpFrac(bt)) bt = t;
            }
            if (!bt) bt = wall;
          }
        }
        if (bt) { e.biteCd = 1.1; e.biting = .2; e.bx = bt.c; e.by = bt.r; hurtTower(g, bt, e.bite * (bt.type === 'estacas' ? .6 : 1)); if (bt.type === 'estacas' && g.mods.thorns) damage(g, e, g.mods.thorns * (1 + .25 * ((g.level || 1) - 1)), false); }
        else e.biteCd = .15;
      }
      if (e.biting > 0) e.biting -= dt;
      e.charging = ENEMIES[e.type].charge && e.hp < e.maxhp / 2;
      let step = e.spd * g.rules.enemySpeed * climaSpd(g) * (e.charging ? 1.6 : 1 - e.slow) * (1 - cansaco(g, e)) * dt;
      if (e.fly) {
        if (e.calls > 0 && (e.callT -= dt) <= 0 && e.y > 1) { e.calls--; e.callT = 4.5; for (let k = 0; k < 3; k++) spawnFrom(g, e, 'corvo', k); g.events.push({ t: 'chama', x: e.x, y: e.y, type: e.type }); }
        const dx = e.tx - e.x, dy = e.ty - e.y, L = Math.hypot(dx, dy);
        if (L <= step) { e.x = e.tx; e.y = e.ty; e.arrived = true; }
        else { e.x += dx / L * step; e.y += dy / L * step; e.dir = dx < -.01 ? -1 : 1; }
      } else {
        while (step > 0 && !e.arrived) {
          const dx = e.tc - e.x, dy = e.tr - e.y, L = Math.hypot(dx, dy);
          if (L <= step) {
            e.x = e.tc; e.y = e.tr; step -= L; e.walked = (e.walked || 0) + 1;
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
        g.lives = Math.max(0, g.lives - (e.boss ? 2 : 1));
        const aw = g.active.find(a => a.n === e.wave); if (aw) aw.lost += 1; else { const r = g.results.find(x => x.n === e.wave); if (r) r.lost += 1; }
        g.events.push({ t: 'steal', type: e.type, lives: g.lives });
      }
    }
    // ataques
    const fire = (t, s, d, e) => {
      let dmg = s.dmg;
      if (e.fly && d.airMult) dmg *= d.airMult;
      const p = { k: d.kind, x: t.c, y: t.r - .35, sx: t.c, sy: t.r - .35, e, tx: e.x, ty: e.y, spd: d.kind === 'pedra' ? 5 : d.kind === 'rede' ? 6 : s.fast ? 13 : 9,
        dmg, splash: s.splash, burn: s.burn, stun: s.stun, frags: s.frags || 0, lv: t.lv, spec: t.spec, air: !!d.air,
        net: s.net, area: s.area, root: s.root };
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
      if (d.kind === 'buff' || d.kind === 'wall' || t.broken) continue;
      const s = stats(g, t);
      if (d.kind === 'trap') { // fosso: dispara quando um animal passa por cima
        t.cd -= dt; if (t.cd > 0) continue;
        const R = s.radius || .45;
        const vic = g.enemies.filter(e => !e.fly && e.hp > 0 && Math.abs(e.x - t.c) <= R && Math.abs(e.y - t.r) <= R);
        if (!vic.length) continue;
        for (const e of (s.radius ? vic : vic.slice(0, 1))) {
          damage(g, e, s.dmg, true);
          e.stun = Math.max(e.stun, e.boss ? s.hold / 2 : s.hold);
          if (s.bleed) { e.burn = Math.max(e.burn, s.bleedT || 3); e.burnDps = Math.max(e.burnDps, s.bleed); }
        }
        t.cd = s.reload; t.fireT = .35;
        g.fx.push({ k: 'snap', x: t.c, y: t.r, t: 0, life: .5, r: R });
        g.events.push({ t: 'shot', k: 'trap' });
        continue;
      }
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
    // trovoada: relâmpagos ao calhas (mais vezes perto dos animais)
    if (g.clima === 'trovoada' && g.state === 'wave') {
      g.raioT -= dt;
      if (g.raioT <= 0) {
        g.raioT = 4 + g.rr() * 4;
        const alvo = g.enemies.length && g.rr() < .65 ? g.enemies[Math.floor(g.rr() * g.enemies.length)] : null;
        const x = alvo ? alvo.x : Math.floor(g.rr() * COLS), y = alvo ? alvo.y : 1 + Math.floor(g.rr() * (ROWS - 2));
        for (const e of g.enemies) if (e.hp > 0 && Math.hypot(e.x - x, e.y - y) <= .95) damage(g, e, 70 + 25 * (g.level || 1), false);
        for (const t of g.towers) if (Math.hypot(t.c - x, t.r - y) <= .75) hurtTower(g, t, 45 + 10 * (g.level || 1));
        g.fx.push({ k: 'raio', x, y, t: 0, life: .5 });
        g.events.push({ t: 'raio', x, y });
      }
    }
    // o herói (Francisco ou Alice) atira pedras
    const H = HEROIS[g.heroi];
    g.ugo.cd -= dt; if (g.ugo.gritoCd > 0) g.ugo.gritoCd -= dt; if (g.ugo.poderCd > 0) g.ugo.poderCd -= dt;
    if (g.ugo.cd <= 0) {
      let best = null, bd = g.rules.ugoRange + H.range;
      for (const e of g.enemies) { if (e.hp <= 0) continue; const dd = Math.hypot(e.x - 4, e.y - 12.9); if (dd < bd) { bd = dd; best = e; } }
      if (best) {
        g.ugo.cd = 1 / (g.rules.ugoRate * H.rate * g.mods.heroRate);
        g.projs.push({ k: 'pedrinha', x: 3.4, y: 12.8, sx: 3.4, sy: 12.8, e: best, tx: best.x, ty: best.y, spd: 9, dmg: 16 * g.rules.ugoMult * H.dmg * g.mods.heroDmg });
      }
    }
    // projéteis
    const land = p => { // pedra a cair
      for (const e of g.enemies) if ((!e.fly || p.air) && e.hp > 0 && Math.hypot(e.x - p.tx, e.y - p.ty) <= p.splash) {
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
      if (p.delay > 0) { p.delay -= dt; continue; }
      const st = p.spd * dt;
      if (p.straight) { // lança/flecha que atravessa
        p.x += p.vx * st; p.y += p.vy * st; p.left -= st; p.ang = Math.atan2(p.vy, p.vx);
        for (const e of g.enemies) {
          if (e.hp <= 0 || (e.fly && !p.air) || p.hits.includes(e.id)) continue;
          if (Math.hypot(e.x - p.x, e.y - p.y) < .42) {
            p.hits.push(e.id); damage(g, e, p.dmg, true);
            if (p.burn) { e.burn = 4; e.burnDps = Math.max(e.burnDps, p.burn); }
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
        else if (p.k === 'rede') { // a rede cai: abranda (e prende) quem estiver por baixo
          const hit = p.area ? g.enemies.filter(e => e.hp > 0 && (!e.fly || p.air) && Math.hypot(e.x - p.tx, e.y - p.ty) <= p.area) : (p.e && p.e.hp > 0 ? [p.e] : []);
          for (const e of hit) {
            damage(g, e, p.dmg, false);
            e.netT = 2.2; e.netSlow = Math.max(e.netT > 0 ? e.netSlow || 0 : 0, p.net);
            if (p.root) e.stun = Math.max(e.stun, e.boss ? p.root / 2 : p.root);
          }
          g.fx.push({ k: 'redefx', x: p.tx, y: p.ty, r: p.area || .45, t: 0, life: .5 });
        }
        else if (p.e && p.e.hp > 0) {
          damage(g, p.e, p.dmg, true);
          if (p.burn) { p.e.burn = 4; p.e.burnDps = Math.max(p.e.burnDps, p.burn); }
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
        const bonus = Math.round((30 + 5 * aw.n) * g.rules.boneMult * (g.cfg.bounty || 1));
        const interest = Math.min(25, Math.floor(g.bones * .05));
        // onda perfeita: nenhum pedaço de carne roubado; em série vale mais
        let perfect = 0;
        if (aw.lost === 0) { g.perfect = (g.perfect || 0) + 1; perfect = Math.round(Math.min(30, 5 + 5 * g.perfect) * g.rules.boneMult); g.score += 50 * g.perfect; }
        else g.perfect = 0;
        const extra = Math.max(0, pathLength(g) - (g.basePath || 0));
        const lab = Math.min(LABIRINTO_MAX, Math.round(extra * LABIRINTO_OSSO * g.rules.boneMult));
        g.bones += bonus + interest + perfect + lab; g.score += 100 + extra * LABIRINTO_PONTOS;
        g.results.push({ n: aw.n, lost: aw.lost });
        g.events.push({ t: 'waveDone', n: aw.n, bonus: bonus + interest, perfect, streak: g.perfect, lab, extra });
        if (!g.sorte) g.sorte = rng((g.cfg.seed || 1) ^ 0x2c1b3c6d);
        const sorte = g.sorte(); // tira sempre um número, para o desafio do dia ser igual para todos
        if (aw.n >= 3 && g.lives > 0 && sorte < RESTAURO_SORTE && precisaRestauro(g)) restaurar(g, 'sorte');
      }
    }
    g.active = g.active.filter(a => !a.done);
    if (g.lives <= 0) { finish(g, false); return; }
    if (!g.active.length && g.state === 'wave') {
      if (g.wave >= g.total) { finish(g, true); return; }
      g.state = 'build'; g.phase++;
    }
  }

  function finish(g, won) {
    g.over = true; g.won = won;
    if (won) g.score += 1000 + g.lives * 500;
    g.results.sort((a, b) => a.n - b.n);
    g.stars = won ? g.lives : 0;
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
    if (TOWERS[type] && TOWERS[type].kind === 'trap') return { ok: p.ok, why: p.why }; // o fosso não muda o caminho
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
    const last = isFinite(g.total) ? g.total : g.wave;
    for (let n = Math.max(1, last - 29); n <= last; n++) {
      const r = g.results.find(x => x.n === n);
      out.push(!r ? 'x' : r.lost === 0 ? 'g' : r.lost === 1 ? 'y' : 'r');
    }
    return out;
  }

  root.UgoCore = {
    COLS, ROWS, N, ENTRY, EXIT, TOTAL_WAVES, LIVES, LEVELS, LEVEL_NAMES, levelConfig, levelUnlocks, maxTowersAt, towerCount, lockedNext, makeCarry, levelBonus, TOWERS, TOWER_ORDER, ENEMIES, ENEMY_ORDER, CHALLENGES, DAILY_RULES,
    TRACOS, TRACO_ORDER, CHEFES, CLIMAS, CLIMA_ORDER, HEROIS, HEROI_ORDER, WAVES_PER_LEVEL, infLevelOf, infiniteConfig, rng, hashStr, dayKey, dayNumber, dailyConfig, challengeConfig, freeConfig, newGame, canPlace, place, upgrade, upgradeCost,
    PERM, permCost, CARDS, cardChoices, applyCard, gritoMax, dentesGanhos, MISSOES, dailyMissions,
    poder, poderMax, variedade,
    specialize, sell, sellValue, maxHpOf, hpFrac, towerEff, repairCost, repair, repairAll, restaurar, RESTAURO_CADA, RESTAURO_SORTE, cansaco, repairAllCost, damagedTowers, TOWER_HP, stats, costOf, allowed, startWave, canCallNext, update, grito, currentPath, pathLength, previewPath, remainingCount, resultSquares, applyBuffs, computeFields
  };
})(typeof window !== 'undefined' ? window : globalThis);
