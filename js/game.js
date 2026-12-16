/* Labregos — interface, desenho e ciclo do jogo */
(function () {
  'use strict';
  const U = window.UgoCore;
  const $ = s => document.querySelector(s);
  const COLS = U.COLS, ROWS = U.ROWS, CAVE = 1.7; // linhas extra para a caverna

  /* ---------- sprites ---------- */
  document.body.insertAdjacentHTML('afterbegin', window.UGO_SPRITES);
  const DEFS = window.UGO_SPRITES.slice(window.UGO_SPRITES.indexOf('<defs>') + 6, window.UGO_SPRITES.lastIndexOf('</defs>'));
  const IMG = {};
  const SPRITE_IDS = ['ugo', 'alice', 'cacador', 'fogueira', 'bruto', 'arqueira', 'xama', 'estacas', 'fosso', 'redeira', 'lobo', 'javali', 'hiena', 'tigre', 'urso', 'rinoceronte', 'abutre', 'corvo', 'mamute',
    'osso', 'carne', 'rocha', 'feto', 'cranio', 'lanca', 'lanca-fogo', 'pedrinha', 'flecha', 'chama', 'estrela', 'rede', 'palanque', 'torre', 'penas', 'coroa'];
  function svgImage(markup, w, h, vb) {
    const s = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vb}"><defs>${DEFS}</defs>${markup}</svg>`;
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
    return img;
  }
  for (const id of SPRITE_IDS) IMG[id] = svgImage(`<use href="#${id}" width="100" height="100"/>`, 240, 240, '-10 -10 120 120');
  const ICON = (id, vb = '0 0 100 100') => `<svg viewBox="${vb}" overflow="visible" aria-hidden="true"><use href="#${id}"/></svg>`;
  const SMALL = new Set(['lanca', 'lanca-fogo', 'pedrinha', 'flecha', 'chama', 'estrela', 'cadeado', 'rede', 'penas', 'coroa']);
  const icon = id => { if (U.ENEMIES[id] && U.ENEMIES[id].spr) id = U.ENEMIES[id].spr; return ICON(id, SMALL.has(id) ? '0 0 40 40' : '0 0 100 100'); };

  // caverna (faixa de baixo); o herói escolhido é desenhado à parte, animado
  const HERO_SPR = { hugo: 'ugo', alice: 'alice' };
  const caveCache = {};
  const caveImg = heroi => caveCache[heroi] || (caveCache[heroi] = (() => {
    const outro = HERO_SPR[heroi === 'alice' ? 'hugo' : 'alice'];
    let s = `<defs><pattern id="rp" width="60" height="30" patternUnits="userSpaceOnUse"><rect width="60" height="30" fill="#8a7f70"/><path d="M0 10Q15 6 30 10T60 10M0 22Q15 18 30 22T60 22" fill="none" stroke="#756b5e" stroke-width="2"/></pattern>
      <radialGradient id="bc"><stop offset="0" stop-color="#ff8a2a" stop-opacity=".75"/><stop offset=".6" stop-color="#6a2a10" stop-opacity=".6"/><stop offset="1" stop-color="#1e1410" stop-opacity="0"/></radialGradient></defs>`;
    s += `<rect width="360" height="68" fill="url(#rp)"/>`;
    s += `<path d="M0 8L16 2L32 9L52 1L74 8L96 2L120 10L140 3L156 8L204 8L222 2L244 9L266 2L288 9L310 1L330 8L346 2L360 7V0H0Z" fill="#e4c084"/>`;
    s += `<path d="M0 8L16 2L32 9L52 1L74 8L96 2L120 10L140 3L156 8M204 8L222 2L244 9L266 2L288 9L310 1L330 8L346 2L360 7" fill="none" stroke="#2a1a12" stroke-width="2.5" stroke-linejoin="round"/>`;
    s += `<g fill="#a8432a" opacity=".55"><ellipse cx="24" cy="50" rx="6" ry="7"/><ellipse cx="18" cy="39" rx="2" ry="4.5"/><ellipse cx="22.5" cy="36" rx="2" ry="5"/><ellipse cx="27" cy="36.5" rx="2" ry="5"/><ellipse cx="31" cy="40" rx="1.8" ry="4"/></g>`;
    s += `<path d="M44 56C47 48 58 45 66 48C70 46 75 48 76 52L77 58M72 58V64M50 57L49 64M56 58L57 64" fill="none" stroke="#a8432a" stroke-opacity=".6" stroke-width="2.4" stroke-linecap="round"/>`;
    s += `<path d="M140 68C138 34 156 10 180 10C204 10 222 34 220 68Z" fill="#1e1410" stroke="#2a1a12" stroke-width="2.5"/>`;
    s += `<ellipse cx="180" cy="54" rx="36" ry="30" fill="url(#bc)"/><use href="#fogueira" x="165" y="36" width="30" height="30"/>`;
    void outro; // o Francisco e a Alice são desenhados à parte, animados (drawHeroes)
    s += `<g stroke="#2a1a12" stroke-linecap="round"><path d="M228 66L236 24M276 66L268 24" stroke-width="6"/><path d="M228 66L236 24M276 66L268 24" stroke="#9a6a3a" stroke-width="3"/><path d="M230 28H274" stroke-width="6"/><path d="M230 28H274" stroke="#9a6a3a" stroke-width="3"/></g>`;
    s += `<use href="#carne" x="232" y="28" width="22" height="22"/><use href="#carne" x="250" y="30" width="20" height="20"/>`;
    return svgImage(s, 720, 136, '0 0 360 68');
  })());

  /* ---------- guardar ---------- */
  const KEY = 'caverna-do-ugo.v1';
  let save = { best: {}, stars: {}, lastDay: null, streak: 0, days: [], mute: false, helped: false, recent: [], levels: {} };
  try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { }
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { } };
  save.dentes = save.dentes | 0; save.perm = save.perm || {};
  // segredo deste telemóvel: prova que o nome é teu no top 10 partilhado (nunca sai daqui em texto, só no envio)
  if (!save.token) { try { save.token = Array.from(crypto.getRandomValues(new Uint8Array(20)), b => b.toString(16).padStart(2, '0')).join(''); persist(); } catch (e) { } }

  /* ---------- som ---------- */
  let AC = null;
  function tone(freq, dur, type = 'square', vol = .05, slide = 0) {
    if (save.mute) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      const o = AC.createOscillator(), gn = AC.createGain(), t = AC.currentTime;
      o.type = type; o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
      gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(gn).connect(AC.destination); o.start(t); o.stop(t + dur);
    } catch (e) { }
  }
  // ruído filtrado (vento, pó, cascos)
  function noise(dur, vol = .05, freq = 800, delay = 0, q = 1) {
    if (save.mute) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      const n = Math.floor(AC.sampleRate * dur), buf = AC.createBuffer(1, n, AC.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const src = AC.createBufferSource(), f = AC.createBiquadFilter(), gn = AC.createGain(), t = AC.currentTime + delay;
      src.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
      gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(.0001, t + dur);
      src.connect(f).connect(gn).connect(AC.destination); src.start(t); src.stop(t + dur);
    } catch (e) { }
  }
  const later = (ms, fn) => setTimeout(fn, ms);
  let lastShot = 0;
  let lastMorde = 0;
  const SFX = {
    shot: () => { const n = performance.now(); if (n - lastShot > 70) { lastShot = n; tone(520, .05, 'triangle', .025, -200); } },
    kill: () => tone(300, .12, 'square', .03, 300),
    steal: () => tone(140, .3, 'sawtooth', .06, -60),
    build: () => tone(180, .08, 'triangle', .07, -40),
    partir: () => { noise(.35, .09, 500, 0, .8); tone(220, .25, 'sawtooth', .05, -160); },
    morde: () => { const n = performance.now(); if (n - lastMorde > 160) { lastMorde = n; noise(.05, .03, 2400, 0, 3); } },
    reparar: () => { [0, 110, 220].forEach((d, k) => later(d, () => { noise(.04, .06, 3000, 0, 4); tone(700 + k * 120, .05, 'square', .03); })); },
    upgrade: () => { tone(400, .1, 'triangle', .05, 200); setTimeout(() => tone(600, .12, 'triangle', .05, 200), 90); },
    wave: () => { tone(110, .18, 'triangle', .09); setTimeout(() => tone(110, .18, 'triangle', .09), 200); },
    grito: () => tone(220, .5, 'sawtooth', .07, -120),
    win: () => [392, 494, 587, 784].forEach((f, i) => setTimeout(() => tone(f, .2, 'triangle', .06), i * 140)),
    lose: () => [300, 240, 180].forEach((f, i) => setTimeout(() => tone(f, .3, 'sawtooth', .05), i * 200)),
    erro: () => tone(120, .12, 'square', .04),
    // rugido de chefe: grave, com ruído
    chefe: () => { tone(70, .9, 'sawtooth', .09, -30); noise(.8, .08, 300, 0, .7); later(150, () => tone(55, .8, 'sawtooth', .07, -20)); },
    poder: h => { noise(.4, .08, 900, 0, .6); if (h === 'alice') [0, 150, 300, 450, 600].forEach(d => later(d, () => noise(.06, .06, 2500, 0, 3))); else later(350, () => { tone(60, .5, 'sine', .14, -20); noise(.3, .1, 150, 0, .7); }); },
    trovao: () => { noise(1.2, .12, 160, 0, .5); noise(.15, .08, 2500, 0, 1); later(120, () => tone(50, .6, 'sawtooth', .05, -20)); },
    clima: c => { if (c === 'chuva' || c === 'trovoada') noise(1.5, .05, 3500, 0, .5); else if (c === 'neve') [880, 1175, 1568].forEach((f, i) => later(i * 160, () => tone(f, .3, 'sine', .04))); else tone(300, .5, 'triangle', .04, 200); },
    chama: () => { [0, 120, 240].forEach((d, i) => later(d, () => tone(400 + i * 90, .12, 'square', .035, 300))); },
    chefeMorto: () => { noise(.5, .1, 200, 0, .6); [392, 523, 659, 784, 1047].forEach((f, i) => later(200 + i * 110, () => tone(f, .2, 'triangle', .07))); },
    perfeita: () => [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, .14, 'triangle', .05), 250 + i * 90)),
    novo: () => { tone(330, .15, 'triangle', .06); setTimeout(() => tone(247, .25, 'triangle', .06), 160); },
    // festa ao subir de nível: tambores e uma melodia alegre, com o Francisco a mastigar
    festa: () => {
      [0, 200, 400, 500, 600].forEach(d => later(d, () => { tone(90, .15, 'sine', .12, -40); noise(.08, .05, 2000); }));
      [523, 659, 784, 659, 784, 1047].forEach((f, i) => later(150 + i * 130, () => tone(f, .16, 'triangle', .06)));
      [1100, 1350, 1600].forEach(d => later(d, () => { noise(.07, .06, 1400, 0, 3); tone(170, .05, 'square', .03); }));
    },
    // um som diferente para cada ameaça especial
    traco: {
      couraca: () => { [0, 130, 260].forEach(d => later(d, () => { tone(1150, .09, 'square', .035, -600); noise(.06, .05, 4000, 0, 6); })); later(380, () => tone(120, .3, 'triangle', .08, -30)); },
      pressa: () => { [620, 760, 900, 1060, 1240, 1450].forEach((f, i) => later(i * 45, () => tone(f, .06, 'square', .03))); noise(.45, .07, 1200, .05, .7); },
      gigantes: () => { [0, 480].forEach(d => later(d, () => { tone(60, .55, 'sine', .16, -25); noise(.3, .08, 120, 0, .8); })); later(950, () => tone(45, .7, 'sine', .14, -15)); },
      manada: () => { for (let i = 0; i < 14; i++) later(i * 55, () => { tone(95 + (i % 3) * 18, .07, 'square', .03); noise(.05, .04, 300, 0, 1.5); }); },
      ceu: () => { [0, 260, 520].forEach((d, i) => later(d, () => { tone(1900 - i * 150, .28, 'sawtooth', .025, -1000); noise(.12, .03, 5000, 0, 4); })); }
    }
  };

  /* ---------- estado da interface ---------- */
  let g = null, cfg = null, speed = 1, paused = false, sel = null, buildType = null, hover = null, flash = null, floats = [], hurt = 0;
  let cs = 40, dpr = 1, bgCanvas = null;
  const canvas = $('#tela'), ctx = canvas.getContext('2d');
  const palco = $('#palco');

  /* ---------- menu ---------- */
  const todayKey = () => U.dayKey(new Date());
  function showView(id) {
    document.querySelectorAll('.vista').forEach(v => v.hidden = v.id !== id);
    document.querySelectorAll('.separadores button').forEach(b => b.classList.toggle('ativo', b.dataset.v === id));
    if (id === 'v-recordes') renderRecords();
    if (id === 'v-desafios') renderMenu();
    if (id === 'v-infinito') renderInfinito();
  }
  /* ---------- aventura ---------- */
  const nextLevel = () => { let L = 1; while (L <= U.LEVELS && save.levels[L]) L++; return Math.min(L, U.LEVELS); };
  function novidades(L) {
    const u = U.levelUnlocks(L), out = [];
    for (const t of u.towers) out.push({ id: t, n: U.TOWERS[t].n, d: U.TOWERS[t].lv[0].t, tag: 'NOVA DEFESA' });
    for (const e of u.enemies) out.push({ id: e, n: U.ENEMIES[e].n, d: DICA[e].replace(/^[^:]+: (.)/, (m, c) => c.toUpperCase()), tag: 'NOVO ANIMAL' });
    for (const p of u.perks) out.push({ id: p.startsWith('Esp') ? 'estrela' : 'torre', n: p, d: p.startsWith('Esp') ? 'No nível máximo, escolhe uma de duas especializações.' : 'As defesas sobem a uma torre de pedra e atacam de outra forma.', tag: 'NOVO' });
    return out;
  }
  /* ---------- placar (top 10) ----------
     1. servidor do jogo (Docker: /api/placar) -> todos os jogadores
     2. base de dados do artifact no Claude -> quem abre o jogo
     3. senão, só neste dispositivo
     (com o Supabase configurado no index.html, o 1. passa a ser o Supabase) */
  // endereço do placar partilhado: por omissão o servidor Docker do próprio jogo;
  // noutro sítio (GitHub Pages) vem da etiqueta <meta name="labregos:placar"> do index.html
  const meta = n => ((document.querySelector(`meta[name="${n}"]`) || {}).content || '').trim();
  const PLACAR_URL = meta('labregos:placar') || 'api/placar';
  // placar no Supabase: o mesmo top 10 no Docker, no GitHub Pages e em qualquer telemóvel
  const SUPA = { url: meta('labregos:supabase-url').replace(/\/+$/, ''), key: meta('labregos:supabase-key') };
  /* ---------- contas de jogador: utilizador + palavra-passe, guardadas no Supabase (sem email) ----------
     o nome do top 10 é da conta, por isso é o mesmo no telemóvel, no PC e no web, e pode ser mudado */
  const Conta = (() => {
    const ativa = !!(SUPA.url && SUPA.key);
    const CHAVE = 'labregos.conta';
    let s = null;
    try { s = JSON.parse(localStorage.getItem(CHAVE) || 'null'); if (s && !s.sessao) s = null; } catch (e) { s = null; }
    const guardar = () => { try { s ? localStorage.setItem(CHAVE, JSON.stringify(s)) : localStorage.removeItem(CHAVE); } catch (e) { } };
    async function rpc(nome, args) {
      const h = { apikey: SUPA.key, 'Content-Type': 'application/json' };
      if (!/^sb_/.test(SUPA.key)) h.Authorization = 'Bearer ' + SUPA.key;
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 10000);
      try {
        const r = await fetch(SUPA.url + '/rest/v1/rpc/' + nome, { method: 'POST', cache: 'no-store', signal: ctl.signal, headers: h, body: JSON.stringify(args || {}) });
        let d = null; try { d = await r.json(); } catch (e) { }
        return { ok: r.ok, status: r.status, d };
      } catch (e) { return { ok: false, status: 0, d: null }; } finally { clearTimeout(t); }
    }
    const ERROS = {
      utilizador: 'O utilizador tem de ter 3 a 20 letras ou números, sem espaços.',
      senha: 'A palavra-passe tem de ter pelo menos 6 caracteres.',
      nome: 'Escreve o nome que aparece no top 10.',
      existe: 'Esse utilizador já existe. Escolhe outro ou entra com ele.',
      ocupado: 'Esse nome já é de outro jogador. Escolhe outro.',
      credenciais: 'Utilizador ou palavra-passe errados.',
      sessao: 'Entra outra vez na tua conta.'
    };
    const falha = r => ({ ok: false, erro: !r.status ? 'Sem ligação. Tenta outra vez.' : r.status === 429 ? 'Muitas tentativas. Espera um pouco.' : 'O servidor do jogo não respondeu bem (erro ' + r.status + ').' });
    function resposta(r) {
      if (!r.ok || !r.d) return falha(r);
      if (!r.d.ok) { if (r.d.erro === 'sessao') { s = null; guardar(); mudou(); } return { ok: false, erro: ERROS[r.d.erro] || 'Não deu.' }; }
      return { ok: true, d: r.d };
    }
    const userLimpo = u => String(u || '').trim().toLowerCase();
    async function registar(u, senha, nome) {
      u = userLimpo(u);
      if (!/^[a-z0-9._-]{3,20}$/.test(u)) return { ok: false, erro: ERROS.utilizador };
      if (String(senha || '').length < 6) return { ok: false, erro: ERROS.senha };
      if (!String(nome || '').trim()) return { ok: false, erro: ERROS.nome };
      const r = resposta(await rpc('registar', { p_utilizador: u, p_senha: senha, p_nome: nome, p_aparelho: save.token || '' }));
      if (!r.ok) return r;
      s = { sessao: r.d.sessao, utilizador: r.d.utilizador, nome: r.d.nome }; guardar(); mudou();
      return { ok: true };
    }
    async function entrar(u, senha) {
      u = userLimpo(u);
      if (!u || !senha) return { ok: false, erro: 'Escreve o utilizador e a palavra-passe.' };
      const r = resposta(await rpc('entrar', { p_utilizador: u, p_senha: senha }));
      if (!r.ok) return r;
      s = { sessao: r.d.sessao, utilizador: r.d.utilizador, nome: r.d.nome }; guardar(); mudou();
      return { ok: true };
    }
    async function mudarNome(nome) {
      if (!s) return { ok: false, erro: ERROS.sessao };
      const r = resposta(await rpc('mudar_nome', { p_sessao: s.sessao, p_nome: nome, p_aparelho: save.token || '' }));
      if (!r.ok) return r;
      s.nome = r.d.nome; guardar(); mudou(); return { ok: true };
    }
    async function mudarSenha(senha) {
      if (!s) return { ok: false, erro: ERROS.sessao };
      if (String(senha || '').length < 6) return { ok: false, erro: ERROS.senha };
      return resposta(await rpc('mudar_senha', { p_sessao: s.sessao, p_senha: senha }));
    }
    async function sair() {
      const t = s && s.sessao; s = null; guardar(); mudou();
      if (t) rpc('sair', { p_sessao: t });
    }
    // confirma a sessão guardada (pode ter acabado, por exemplo depois de mudar a palavra-passe noutro aparelho)
    async function confirmar() {
      if (!s) return;
      const r = await rpc('minha_conta', { p_sessao: s.sessao });
      if (!r.ok || !r.status) return; // sem ligação: fica como estava
      if (!r.d) { s = null; guardar(); mudou(); return; }
      if (r.d.nome !== s.nome) { s.nome = r.d.nome; guardar(); mudou(); }
    }
    // o melhor resultado da conta no top 10 (null = ainda nenhum; undefined = sem ligação)
    async function melhor() {
      if (!s) return undefined;
      try {
        const r = await fetch(SUPA.url + '/rest/v1/placar?select=pontos,onda,nivel&conta=eq.' + encodeURIComponent(s.utilizador), { cache: 'no-store', headers: { apikey: SUPA.key } });
        if (!r.ok) return undefined;
        const l = await r.json(); return l[0] || null;
      } catch (e) { return undefined; }
    }
    let falhaEnvio = '';
    async function enviar(e) {
      if (!s) return { semConta: true };
      const r = await rpc('enviar_placar', { p_sessao: s.sessao, p_heroi: e.heroi, p_pontos: e.pontos, p_onda: e.onda, p_nivel: e.nivel });
      if (!r.ok || !r.d) { falhaEnvio = r.status ? 'erro ' + r.status + (r.d && r.d.message ? ': ' + String(r.d.message).slice(0, 80) : '') : 'sem ligação'; return null; }
      falhaEnvio = '';
      if (r.d.erro === 'sessao') { s = null; guardar(); mudou(); return { semConta: true }; }
      return r.d;
    }
    const ouvintes = [];
    function mudou() { ouvintes.forEach(f => { try { f(); } catch (e) { } }); }
    return { ativa, dentro: () => !!s, nome: () => (s && s.nome) || '', utilizador: () => (s && s.utilizador) || '',
      registar, entrar, sair, mudarNome, mudarSenha, confirmar, enviar, melhor, falha: () => falhaEnvio, aoMudar: f => ouvintes.push(f) };
  })();

  const Placar = (() => {
    let modo = null, db = null, uid = null;
    const limpo = n => String(n || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
    const mesmo = (a, b) => limpo(a).toLocaleLowerCase('pt-PT') === limpo(b).toLocaleLowerCase('pt-PT');
    const ordenar = l => l.sort((a, b) => b.pontos - a.pontos || (a.at || 0) - (b.at || 0));
    const comTempo = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]);
    function guardarLocal(e) {
      const l = (save.placar || []).filter(x => x && x.nome);
      const i = l.findIndex(x => mesmo(x.nome, e.nome));
      if (i >= 0 && l[i].pontos >= e.pontos) return;
      if (i >= 0) l.splice(i, 1);
      l.push(e); save.placar = ordenar(l).slice(0, 10); persist();
    }
    async function supabase(metodo, corpo) {
      const h = { apikey: SUPA.key, 'Content-Type': 'application/json' };
      if (!/^sb_/.test(SUPA.key)) h.Authorization = 'Bearer ' + SUPA.key; // chaves antigas (anon) também no Authorization
      if (metodo === 'NOME') return null; // com contas, o nome é da conta
      if (metodo === 'POST') return Conta.enviar(corpo); // só com a sessão iniciada
      const url = SUPA.url + '/rest/v1/placar?select=nome,heroi,pontos,onda,nivel,at&order=pontos.desc,at.asc&limit=10';
      const body = undefined;
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 6000);
      const r = await fetch(url, { method: metodo, cache: 'no-store', signal: ctl.signal, headers: h, body });
      clearTimeout(t);
      if (!r.ok) return null;
      return await r.json();
    }
    async function servidor(metodo, corpo) {
      if (SUPA.url && SUPA.key) { try { return await supabase(metodo, corpo); } catch (e) { return null; } }
      if (!/^https?:$/.test(location.protocol)) return null;
      try {
        const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 4000);
        const nome = metodo === 'NOME';
        const r = await fetch(nome ? PLACAR_URL.replace(/placar$/, 'nome') : PLACAR_URL, { method: nome ? 'POST' : metodo, cache: 'no-store', signal: ctl.signal,
          headers: corpo ? { 'Content-Type': 'application/json' } : {}, body: corpo ? JSON.stringify(Object.assign({}, corpo, { token: save.token })) : undefined });
        clearTimeout(t);
        if (!r.ok || !/json/.test(r.headers.get('content-type') || '')) return null;
        return await r.json();
      } catch (e) { return null; }
    }
    const pronto = (async () => {
      const s = await servidor('GET');
      if (Array.isArray(s)) { modo = 'servidor'; return; }
      try {
        if (window.claude && typeof window.claude.use === 'function') {
          db = await comTempo(window.claude.use('db'), 10000);
          if (db) { const u = await comTempo(window.claude.use('user'), 5000); uid = u ? await comTempo(u.id(), 5000) : null; modo = 'db'; return; }
        }
      } catch (e) { db = null; }
      modo = 'local';
    })();
    const linha = d => ({ heroi: d.heroi === 'alice' ? 'alice' : 'hugo', nome: limpo(d.nome), pontos: Math.max(0, Math.floor(+d.pontos || 0)), onda: Math.floor(+d.onda || 0), nivel: Math.floor(+d.nivel || 1), at: +d.at || 0 });
    async function top() {
      await pronto;
      if (modo === 'servidor') { const s = await servidor('GET'); if (Array.isArray(s)) return s.map(linha).filter(x => x.nome); }
      if (modo === 'db') {
        try { const q = await comTempo(db.collection('placar').orderBy('pontos', 'desc').limit(10).get(), 10000); if (q) return q.docs.map(d => linha(d.data() || {})).filter(x => x.nome); } catch (e) { }
      }
      return ordenar((save.placar || []).map(linha)).slice(0, 10);
    }
    async function enviar(e) {
      e = linha({ ...e, at: Date.now() });
      guardarLocal(e);
      await pronto;
      let partilhado = modo === 'local';
      let ocupado = false, semConta = false;
      if (modo === 'servidor') { const r = await servidor('POST', e); ocupado = !!(r && r.ocupado); semConta = !!(r && r.semConta); partilhado = !!r && !ocupado && !semConta; }
      if (modo === 'db' && uid) {
        try {
          const ref = db.doc('placar/' + uid), atual = await ref.get(); // cada pessoa guarda só o seu melhor
          if (!atual.exists || !(atual.data().pontos >= e.pontos)) await ref.set(e);
          partilhado = true;
        } catch (err) { partilhado = false; }
      }
      return { top: await top(), partilhado, ocupado, semConta };
    }
    // o nome é deste telemóvel? true = sim (fica reservado), false = já é de outro jogador, null = sem ligação
    async function reservar(nome) {
      await pronto;
      if (modo !== 'servidor' || !save.token) return null;
      const r = await servidor('NOME', { nome: limpo(nome) });
      return r === true || (r && r.ok === true) ? true : r === false || (r && r.ok === false) ? false : null;
    }
    const fonte = () => modo === 'servidor' ? 'de todos os jogadores' : modo === 'db' ? 'de quem joga aqui' : 'neste dispositivo';
    return { top, enviar, reservar, fonte, pronto, mesmo, partilhado: () => modo === 'servidor' || modo === 'db' };
  })();
  // recorde feito antes de haver top 10 partilhado (ou sem rede): envia-o quando houver ligação
  // partida interrompida da última vez (app fechada a meio): envia agora os pontos
  Placar.pronto.then(async () => {
    const p = save.pendente;
    if (!p) return;
    melhorPessoal(p); historico('Modo infinito (app fechada a meio)', p.pontos, p.onda); persist();
    if (Conta.ativa) { await Conta.confirmar(); if (!Conta.dentro()) return; p.nome = Conta.nome(); }
    const r = await Placar.enviar(p);
    if (r && r.partilhado || !Placar.partilhado()) { if (save.pendente === p) { delete save.pendente; persist(); } }
  });
  Placar.pronto.then(async () => {
    if (Conta.ativa || !save.nome) return;
    const meu = await Placar.reservar(save.nome);
    if (meu === false) { nomeOcupado(save.nome); return; }
    const b = save.best.infinito;
    if (!Placar.partilhado() || !b || (save.recEnviado | 0) >= b.score) return;
    const r = await Placar.enviar({ nome: save.nome, heroi: save.heroi || 'hugo', pontos: b.score, onda: b.onda || 0, nivel: U.infLevelOf(b.onda || 1) });
    if (!r.partilhado) return;
    save.recEnviado = b.score; persist();
    if (!g) { $('#top10').innerHTML = topHtml(r.top, save.nome); $('#rec-top').innerHTML = topHtml(r.top, save.nome); }
  });
  const topHtml = (l, eu) => l.length ? l.map(x => `<li class="${Placar.mesmo(x.nome, eu) ? 'eu' : ''}">${icon(HERO_SPR[x.heroi])}<span class="n">${esc(x.nome)}<small>Ataque ${x.onda} · Nível ${x.nivel}</small></span><b class="p">${fmt(x.pontos)}</b></li>`).join('')
    : '<li class="vazio">Ainda ninguém jogou. Sê o primeiro!</li>';

  /* ---------- modo infinito: nome e top 10 ---------- */
  function renderHerois() {
    const h = save.heroi || 'hugo';
    $('#herois').innerHTML = U.HEROI_ORDER.map(id => `<button type="button" role="radio" aria-checked="${id === h}" class="heroi${id === h ? ' sel' : ''}" data-h="${id}">${icon(HERO_SPR[id])}<b>${U.HEROIS[id].n}</b><small>${esc(U.HEROIS[id].d)}. Poder: <b class="pod">${esc(U.HEROIS[id].poder.n)}</b></small></button>`).join('');
    $('#inf-heroi').innerHTML = `<use href="#${HERO_SPR[h]}"/>`;

  }
  $('#herois').addEventListener('click', ev => {
    const b = ev.target.closest('.heroi'); if (!b) return;
    save.heroi = b.dataset.h; persist(); renderHerois(); SFX.build();
  });
  /* ---------- dentes de mamute, melhorias permanentes e missões do dia ---------- */
  const DENTE = '<svg class="dente" viewBox="0 0 24 24"><path d="M5 4c2-2 5-1.4 7-.4 2-1 5-1.6 7 .4 2 3 .2 7-.8 10-.8 3-1 7-3 7-1.3 0-1.4-4.2-3.2-4.2S10.4 21 9 21c-2 0-2.2-4-3-7C5 11 3 7 5 4z" fill="#fffaf0" stroke="#2a1a12" stroke-width="1.8" stroke-linejoin="round"/></svg>';
  const permLv = id => save.perm[id] | 0;
  const podeMelhorar = () => U.PERM.some(p => { const c = U.permCost(p.id, permLv(p.id)); return c != null && save.dentes >= c; });
  function missoesHoje() {
    const dia = todayKey();
    if (!save.missoes || save.missoes.dia !== dia) save.missoes = { dia, prog: {}, feitas: [] };
    return U.dailyMissions(dia);
  }
  function missao(stat, v, isMax) {
    const lista = missoesHoje(), m = lista.find(x => x.id === stat);
    if (!m || save.missoes.feitas.includes(stat)) return;
    const pr = save.missoes.prog;
    pr[stat] = isMax ? Math.max(pr[stat] || 0, v) : (pr[stat] || 0) + v;
    if (pr[stat] >= m.x) {
      save.missoes.feitas.push(stat); save.dentes += m.premio; persist();
      if (g && !g.over) { toast(`Missão cumprida: ${m.txt}! +${m.premio} dentes`, 4000, { kind: 'bom', icon: 'estrela' }); SFX.upgrade(); }
    }
  }
  function renderProgresso() {
    $('#m-dentes').innerHTML = `${DENTE}<b>${fmt(save.dentes)}</b> dentes`;
    $('#b-melhorias').classList.toggle('pode', podeMelhorar());
    const lista = missoesHoje(), pr = save.missoes.prog;
    $('#missoes').innerHTML = lista.map(m => {
      const feita = save.missoes.feitas.includes(m.id), v = Math.min(m.x, pr[m.id] || 0);
      return `<li class="${feita ? 'feita' : ''}"><span class="t">${feita ? '✓ ' : ''}${esc(m.txt)}</span><span class="premio">${DENTE}${m.premio}</span>`
        + `<span class="barra"><i style="width:${v / m.x * 100}%"></i></span><small>${feita ? 'Cumprida!' : fmt(v) + ' / ' + fmt(m.x)}</small></li>`;
    }).join('');
  }
  function renderMelhorias() {
    $('#mel-dentes').innerHTML = `${DENTE}<b>${fmt(save.dentes)}</b> dentes`;
    $('#melhorias').innerHTML = U.PERM.map(p => {
      const lv = permLv(p.id), c = U.permCost(p.id, lv);
      const pips = p.max > 1 ? `<span class="pips">${Array.from({ length: p.max }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</span>` : '';
      return `<div class="mel"><div><b>${esc(p.n)}</b><small>${esc(p.d)}</small>${pips}</div>`
        + (c == null ? '<span class="max">Máx.</span>' : `<button data-id="${p.id}" ${save.dentes < c ? 'disabled' : ''}>${DENTE}${c}</button>`) + '</div>';
    }).join('');
    $('#melhorias').querySelectorAll('button').forEach(b => b.onclick = () => {
      const id = b.dataset.id, c = U.permCost(id, permLv(id));
      if (c == null || save.dentes < c) return;
      save.dentes -= c; save.perm[id] = permLv(id) + 1; persist(); SFX.upgrade(); renderMelhorias(); renderProgresso();
    });
  }
  $('#b-melhorias').onclick = () => { renderMelhorias(); $('#d-melhorias').hidden = false; };
  $('#b-mel-ok').onclick = () => { $('#d-melhorias').hidden = true; renderProgresso(); };
  // cartas: a cada nível novo do modo infinito o jogo para e escolhes uma
  const cardIcon = c => c.icon === 'heroi' ? (g.heroi === 'alice' ? 'alice' : 'ugo') : c.icon;
  function showCards(L, ids) {
    paused = true;
    $('#c-nivel').textContent = 'Nível ' + L + '!';
    const C = g.clima && g.clima !== 'sol' ? U.CLIMAS[g.clima] || null : null;
    $('#c-clima').hidden = !C; if (C) $('#c-clima').textContent = `O tempo mudou: ${C.i} ${C.n}. ${C.d}`;
    $('#cartas').innerHTML = ids.map(id => { const c = U.CARDS.find(x => x.id === id); return `<button class="carta" data-id="${id}">${icon(cardIcon(c))}<b>${esc(c.n)}</b><small>${esc(c.d)}</small></button>`; }).join('');
    $('#cartas').querySelectorAll('.carta').forEach(b => b.onclick = () => {
      if (!U.applyCard(g, b.dataset.id)) return;
      $('#d-cartas').hidden = true; paused = false; SFX.upgrade(); handleEvents(); refreshHud(true);
    });
    $('#d-cartas').hidden = false;
  }

  function renderInfinito() {
    renderProgresso();
    renderHerois();
    const inp = $('#i-nome');
    if (document.activeElement !== inp) inp.value = save.nome || '';
    renderConta();
    const b = save.best.infinito;
    $('#inf-meu').textContent = !Conta.ativa && b ? `O teu recorde: ${fmt(b.score)} pontos (ataque ${b.onda || '?'})` : '';
    if (Conta.ativa && Conta.dentro()) Conta.melhor().then(m => { if (m) $('#inf-meu').textContent = `O teu recorde: ${fmt(m.pontos)} pontos (ataque ${m.onda || '?'})`; });
    Placar.top().then(l => { $('#top10').innerHTML = topHtml(l, meuNome()); $('#top-fonte').textContent = Placar.fonte(); });
  }
  // nome com que se joga: o da conta (se tiver sessão iniciada) ou o escrito neste telemóvel
  const meuNome = () => Conta.dentro() && Conta.nome() ? Conta.nome() : save.nome;
  function renderConta() {
    const linha = $('#conta-linha');
    linha.hidden = !Conta.ativa;
    if (!Conta.ativa) return;
    $('#nome-bloco').hidden = true; // com contas, o nome é o da conta
    $('#conta-txt').innerHTML = Conta.dentro() ? `A jogar como <b>${esc(Conta.nome())}</b>` : 'Entra para jogar';
    $('#b-conta').textContent = Conta.dentro() ? 'Conta' : 'Entrar';
  }
  // para jogar é preciso entrar na conta (quando há servidor de contas)
  function precisaEntrar(depois) {
    if (!Conta.ativa || Conta.dentro()) return false;
    abrirConta('entrar', depois);
    return true;
  }

  /* ---------- janela da conta: entrar, criar conta, mudar o nome ou a palavra-passe ---------- */
  let ctModo = 'entrar', depoisConta = null;
  function abrirConta(modo, depois) {
    ctModo = modo || (Conta.dentro() ? 'conta' : 'entrar'); depoisConta = depois || null;
    const obrigatorio = !Conta.dentro(); // sem conta não se joga: a janela não fecha
    const reg = ctModo === 'registar', conta = ctModo === 'conta';
    $('#ct-titulo').textContent = reg ? 'Criar conta' : conta ? 'A tua conta' : 'Entrar';
    $('#ct-texto').textContent = reg ? 'Escolhe um utilizador e uma palavra-passe. O nome do top 10 é só teu e é o mesmo em qualquer telemóvel ou computador. Não precisas de email.'
      : conta ? `Utilizador: ${Conta.utilizador()}. Podes mudar o nome que aparece no top 10.`
      : 'Entra com o teu utilizador para jogar. É a primeira vez? Cria uma conta.';
    $('#ct-x').hidden = obrigatorio;
    $('#ct-l-user').hidden = conta;
    $('#ct-l-nome').hidden = !(reg || conta);
    $('#ct-r-senha').textContent = conta ? 'Nova palavra-passe (só se a quiseres mudar)' : 'Palavra-passe';
    $('#ct-senha').autocomplete = reg || conta ? 'new-password' : 'current-password';
    $('#ct-senha').value = '';
    $('#ct-nome').value = conta ? Conta.nome() : reg ? (save.nome || '') : '';
    if (!conta) $('#ct-user').value = Conta.utilizador() || '';
    $('#ct-ok').textContent = reg ? 'Criar conta' : conta ? 'Guardar' : 'Entrar';
    $('#ct-trocar').hidden = conta;
    $('#ct-trocar').textContent = reg ? 'Já tens conta? Entrar' : 'Ainda não tens conta? Criar conta';
    $('#ct-sair').hidden = !conta;
    $('#ct-erro').hidden = true;
    $('#d-conta').hidden = false;
    setTimeout(() => { const i = conta ? $('#ct-nome') : $('#ct-user').value ? $('#ct-senha') : $('#ct-user'); try { i.focus(); } catch (e) { } }, 50);
  }
  const ctErro = t => { const e = $('#ct-erro'); e.textContent = t; e.hidden = false; SFX.erro(); };
  function fecharConta(ok) {
    $('#d-conta').hidden = true;
    renderConta();
    if (!g) renderInfinito();
    const f = depoisConta; depoisConta = null;
    if (ok && f) f();
  }
  $('#b-conta').onclick = () => abrirConta(Conta.dentro() ? 'conta' : 'entrar');
  $('#ct-trocar').onclick = () => abrirConta(ctModo === 'registar' ? 'entrar' : 'registar', depoisConta);
  $('#ct-x').onclick = () => fecharConta(false);
  $('#ct-sair').onclick = async () => { await Conta.sair(); fecharConta(false); toast('Saíste da conta.'); if (Conta.ativa) abrirConta('entrar'); };
  $('#ct-form').addEventListener('submit', async ev => {
    ev.preventDefault();
    const bt = $('#ct-ok'); if (bt.disabled) return;
    bt.disabled = true; bt.textContent = 'Um momento…'; $('#ct-erro').hidden = true;
    const user = $('#ct-user').value, senha = $('#ct-senha').value, nome = $('#ct-nome').value.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
    try {
      if (ctModo === 'registar') {
        const r = await Conta.registar(user, senha, nome);
        if (!r.ok) return ctErro(r.erro);
        toast(`Conta criada! Bem-vindo, ${Conta.nome()}.`, 3000, { kind: 'bom' }); SFX.upgrade(); fecharConta(true);
      } else if (ctModo === 'entrar') {
        const r = await Conta.entrar(user, senha);
        if (!r.ok) return ctErro(r.erro);
        toast(`Olá, ${Conta.nome()}!`, 2500, { kind: 'bom' }); SFX.upgrade(); fecharConta(true);
      } else {
        if (nome && nome !== Conta.nome()) { const r = await Conta.mudarNome(nome); if (!r.ok) return ctErro(r.erro); }
        else if (!nome && !Conta.nome()) return ctErro('Escolhe o nome que aparece no top 10.');
        if (senha) { const r = await Conta.mudarSenha(senha); if (!r.ok) return ctErro(r.erro); }
        toast('Guardado!', 2000, { kind: 'bom' }); fecharConta(true);
      }
    } finally { bt.disabled = false; bt.textContent = ctModo === 'registar' ? 'Criar conta' : ctModo === 'conta' ? 'Guardar' : 'Entrar'; }
  });
  Conta.aoMudar(renderConta);
  $('#f-nome').addEventListener('submit', ev => {
    ev.preventDefault();
    // com conta: joga com o nome da conta
    if (Conta.ativa) { // o nome é o da conta; start() pede para entrar se for preciso e continua depois
      start(U.infiniteConfig(desafio ? desafio.seed : undefined));
      return;
    }
    const inp = $('#i-nome'), nome = inp.value.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
    if (!nome) { inp.classList.remove('erro'); void inp.offsetWidth; inp.classList.add('erro'); inp.focus(); SFX.erro(); return; }
    const bt = $('#b-inf-jogar'); if (bt.disabled) return;
    bt.disabled = true; bt.textContent = 'A verificar o nome…';
    // o nome fica reservado para este telemóvel; se já for de outro jogador, pede outro
    Promise.race([Placar.reservar(nome), new Promise(r => setTimeout(() => r(null), 6000))]).then(meu => {
      bt.disabled = false; bt.textContent = 'Jogar';
      if (meu === false) { nomeOcupado(nome); inp.focus(); return; }
      $('#nome-erro').hidden = true; inp.classList.remove('erro');
      save.nome = nome; persist(); inp.blur();
      start(U.infiniteConfig(desafio ? desafio.seed : undefined));
    });
  });
  function nomeOcupado(nome) {
    const inp = $('#i-nome'), e = $('#nome-erro');
    e.textContent = `O nome “${nome}” já é de outro jogador. Escolhe outro.`; e.hidden = false;
    inp.classList.remove('erro'); void inp.offsetWidth; inp.classList.add('erro'); SFX.erro();
  }
  $('#i-nome').addEventListener('input', () => { $('#nome-erro').hidden = true; });

  document.querySelectorAll('.separadores button').forEach(b => b.onclick = () => showView(b.dataset.v));

  const stars = (n, of = 3) => Array.from({ length: of }, (_, i) => `<svg viewBox="0 0 40 40" style="fill:${i < n ? '#ffb02e' : '#d9ccb3'}"><use href="#estrela"/></svg>`).join('');
  const starsDark = n => Array.from({ length: 3 }, (_, i) => `<svg viewBox="0 0 40 40" style="fill:${i < n ? '#ffb02e' : '#5a4a40'}"><use href="#estrela"/></svg>`).join('');
  const fmt = n => Math.round(n).toLocaleString('pt-PT');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function renderMenu() {
    const d = U.dailyConfig(todayKey());
    $('#dia-num').textContent = 'Desafio do dia #' + d.num;
    $('#dia-titulo').textContent = d.title;
    $('#dia-regras').innerHTML = d.ruleNames.map(n => `<span>${esc(n)}</span>`).join('');
    const b = save.best[d.code];
    $('#dia-melhor').textContent = b ? fmt(b.score) : '—';
    $('#dia-estrelas').innerHTML = stars(b ? b.stars : 0);
    $('#seq').textContent = streakNow() + (streakNow() === 1 ? ' dia' : ' dias');
    const played = save.days.length;
    $('#lista-desafios').innerHTML = U.CHALLENGES.map(c => {
      const locked = c.unlockDays && played < c.unlockDays;
      const st = (save.best['c-' + c.id] || {}).stars || 0;
      const sub = locked ? `Joga ${c.unlockDays - played} ${c.unlockDays - played === 1 ? 'desafio' : 'desafios'} do dia para abrir` : c.d;
      return `<button class="desafio ${locked ? 'fechado' : ''}" data-c="${c.id}" ${locked ? 'aria-disabled="true"' : ''}>
        <span class="ic">${icon(c.icon)}</span><span><b>${esc(c.n)}</b><small>${esc(sub)}</small></span>
        ${locked ? `<svg class="cad" viewBox="0 0 40 40"><use href="#cadeado"/></svg>` : `<span class="estrelas">${starsDark(st)}</span>`}</button>`;
    }).join('');
    document.querySelectorAll('.desafio').forEach(el => el.onclick = () => {
      if (el.classList.contains('fechado')) { toastMenu('Ainda fechado'); return; }
      start(U.challengeConfig(el.dataset.c));
    });
  }
  function streakNow() {
    if (!save.lastDay) return 0;
    const t = todayKey(), y = U.dayKey(new Date(Date.now() - 864e5));
    return save.lastDay === t || save.lastDay === y ? save.streak : 0;
  }
  function toastMenu(t) { SFX.erro(); }
  function renderRecords() {
    const rows = [];
    for (const [code, b] of Object.entries(save.best)) rows.push({ code, ...b });
    rows.sort((a, b) => (b.at || 0) - (a.at || 0));
    $('#lista-recordes').innerHTML = rows.length ? rows.map(r => `<div class="recorde" data-code="${esc(r.code)}"><span>${esc(r.label || r.code)}${r.onda ? `<small> · ataque ${r.onda}</small>` : ''}</span><b>${fmt(r.score)}</b></div>`).join('')
      : '<p class="vazio">Ainda não tens recordes. Joga uma partida!</p>';
    const h = save.historico || [];
    const quando = t => { const d = new Date(t), hoje = new Date(); return d.toDateString() === hoje.toDateString() ? 'hoje, ' + d.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString('pt-PT', { day: 'numeric', month: 'short' }); };
    $('#lista-ultimas').innerHTML = h.length ? h.map(r => `<div class="recorde"><span>${esc(r.label)}<small> · ${quando(r.at)}${r.onda ? ' · ataque ' + r.onda : ''}</small></span><b>${fmt(r.pontos)}</b></div>`).join('')
      : '<p class="vazio">Ainda não jogaste nenhuma partida neste aparelho.</p>';
    $('#rec-top').innerHTML = '<li class="vazio">A carregar…</li>';
    // com conta, o recorde do modo infinito é o da conta (o deste aparelho pode ser de antes das contas)
    $('#rec-juntar').hidden = true;
    if (Conta.ativa && Conta.dentro()) Conta.melhor().then(m => {
      if (m === undefined) return;
      const linha = $('#lista-recordes [data-code="infinito"]'), loc = save.best.infinito;
      const html = m ? `<span>Modo infinito<small> · conta ${esc(Conta.utilizador())} · ataque ${m.onda}</small></span><b>${fmt(m.pontos)}</b>` : `<span>Modo infinito<small> · conta ${esc(Conta.utilizador())}</small></span><b>—</b>`;
      if (linha) linha.innerHTML = html; else $('#lista-recordes').insertAdjacentHTML('afterbegin', `<div class="recorde" data-code="infinito">${html}</div>`);
      const juntados = save.juntados || {};
      if (loc && loc.score > (m ? m.pontos : 0) && !juntados[Conta.utilizador()]) {
        const bt = $('#rec-juntar'); bt.hidden = false;
        bt.textContent = `Pôr na conta o recorde deste aparelho (${fmt(loc.score)})`;
        bt.onclick = async () => {
          bt.disabled = true;
          const r = await Conta.enviar({ heroi: save.heroi || 'hugo', pontos: loc.score, onda: loc.onda || 0, nivel: U.infLevelOf(loc.onda || 1) });
          bt.disabled = false;
          if (r && r.top) { save.juntados = Object.assign({}, save.juntados, { [Conta.utilizador()]: true }); persist(); renderRecords(); }
          else toast('Não foi possível ligar ao top 10. Tenta outra vez.', 3000, { kind: 'erro' });
        };
      }
    });
    Placar.top().then(l => { $('#rec-top').innerHTML = topHtml(l, meuNome()); $('#rec-fonte').textContent = Placar.fonte(); });
  }
  $('#b-dia').onclick = () => start(U.dailyConfig(todayKey()));
  $('#b-dia-partilhar').onclick = () => {
    const d = U.dailyConfig(todayKey()), b = save.best[d.code];
    const txt = `Labregos · Desafio do dia #${d.num}: ${d.title}\n` + (b ? `Fiz ${fmt(b.score)} pontos. Consegues fazer melhor?` : 'Consegues aguentar os 15 ataques?') + linkFor(d.code + (b ? '-p' + b.score : ''));
    shareText(txt);
  };
  $('#b-livre').onclick = () => start(U.freeConfig((Math.random() * 4294967295) >>> 0));
  const somLabel = () => 'Som: ' + (save.mute ? 'desligado' : 'ligado');
  function toggleSom() { save.mute = !save.mute; persist(); $('#b-som').textContent = somLabel(); $('#b-som2').textContent = somLabel(); }
  $('#b-som').onclick = toggleSom; $('#b-som2').onclick = toggleSom;
  $('#b-som').textContent = somLabel(); $('#b-som2').textContent = somLabel();

  // Instalar como app (Android/Chrome). Só fora do iframe e em HTTPS ou localhost.
  let pedidoInstalar = null;
  if ('serviceWorker' in navigator && window.isSecureContext && window.top === window.self) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault(); pedidoInstalar = e; $('#b-instalar').hidden = false;
  });
  window.addEventListener('appinstalled', () => { pedidoInstalar = null; $('#b-instalar').hidden = true; });
  $('#b-instalar').onclick = async () => {
    if (!pedidoInstalar) return;
    pedidoInstalar.prompt();
    try { await pedidoInstalar.userChoice; } catch (e) {}
    pedidoInstalar = null; $('#b-instalar').hidden = true;
  };

  /* ---------- ligações e partilha ---------- */
  const ARTIFACT_URL = 'https://claude.ai/artifact/F7nxDWXiMHPvjWoeNqYr3j';
  function baseUrl() {
    if (!/^https?:$/.test(location.protocol)) return '';
    try { if (window.top !== window.self) return /claude\.ai|claudeusercontent/.test(location.hostname + document.referrer) ? ARTIFACT_URL : ''; } catch (e) { return ''; } // dentro do Claude: o link do artifact
    return location.origin + location.pathname;
  }
  function linkFor(code) { const b = baseUrl(); return b ? '\n' + b + (code ? '#' + code : '') : ''; }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) { }
    try {
      const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok;
    } catch (e) { return false; }
  }
  async function shareText(text) {
    if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    const ok = await copy(text);
    toast(ok ? 'Copiado! Cola onde quiseres.' : 'Não foi possível copiar');
  }

  /* ---------- desafiar um amigo (modo infinito) ----------
     link: #i-SEMENTE-pPONTOS-oONDA-nNOME (só letras, números e hífenes, para passar pelo link do Claude) */
  let desafio = null; // { seed, score, wave, nome }
  const slugNome = n => String(n || 'Cacador').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]/g, '').slice(0, 14) || 'Cacador';
  const codigoDesafio = () => `i-${g.cfg.seed}-p${g.score}-o${g.wave}-n${slugNome(meuNome())}`;
  function textoDesafio() {
    const H = U.HEROIS[g.heroi].n;
    return `⚔️ Desafio nos Labregos!\n${meuNome() || 'Um caçador'} chegou ao ataque ${g.wave} com ${fmt(g.score)} pontos a jogar com ${g.heroi === 'alice' ? 'a' : 'o'} ${H}. Mesmo mapa, mesmos ataques: consegues bater?` + linkFor(codigoDesafio());
  }
  function renderDesafio() {
    const d = desafio, el = $('#desafio');
    el.hidden = !d;
    if (!d) return;
    el.innerHTML = `<span class="esp">⚔️</span><b>Desafio de ${esc(d.nome)}</b><button type="button" id="b-desafio-x" aria-label="Recusar desafio">×</button><small>Bate os ${fmt(d.score)} pontos (ataque ${d.wave}) no mesmo mapa e com os mesmos ataques.</small>`;
    $('#b-desafio-x').onclick = () => { desafio = null; renderDesafio(); try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { } };
  }

  /* ---------- começar jogo ---------- */
  function start(c) {
    if (precisaEntrar(() => start(c))) return;
    if (c.mode === 'nivel' && !c.carry && !c.fresh && c.level > 1) {
      const snap = save.snap && save.snap[c.level];
      if (snap) c.carry = snap;
      else { c.fresh = true; c.start += 110 * (c.level - 1); } // sem defesas herdadas: mais ossos para começar
    }
    c.heroi = save.heroi || 'hugo';
    c.perm = Object.assign({}, save.perm);
    autoT = null; heroAnim.festa = -99;
    mira = false; $('#b-poder use').setAttribute('href', c.heroi === 'alice' ? '#alice' : '#ugo');
    cfg = c; g = U.newGame(c); sel = null; buildType = null; floats = []; paused = false; speed = 1;
    $('#b-vel').textContent = '1×';
    document.querySelectorAll('.veu').forEach(v => v.hidden = true);
    $('#menu').classList.remove('ativo'); $('#jogo').classList.add('ativo');
    try { history.replaceState(null, '', '#' + c.code); } catch (e) { }
    buildBar(); closeSheet(); resize(); refreshHud(true);
    missao('jogos', 1); persist();
    if (!save.helped) { $('#d-ajuda').hidden = false; paused = true; }
    else if (c.mode === 'nivel') showLevelIntro();
  }
  function showLevelIntro() {
    const L = cfg.level, nv = novidades(L);
    $('#n-num').textContent = 'Nível ' + L + ' de ' + U.LEVELS;
    $('#n-titulo').textContent = cfg.title;
    $('#n-novo').innerHTML = nv.map(x => `<div class="novidade">${icon(x.id)}<div><b>${esc(x.n)}<span class="tag">${x.tag}</span></b><small>${esc(x.d)}</small></div></div>`).join('');
    const herdadas = cfg.carry ? cfg.carry.towers.length : 0;
    $('#n-texto').textContent = (herdadas ? `As tuas ${herdadas} defesas continuam no mesmo sítio e ganhas +${U.levelBonus(L)} ossos. ` : '')
      + `Podes ter até ${g.rules.maxTowers} defesas. ${cfg.waves} ataques; se 3 animais chegarem à caverna, recomeças o nível.`;
    $('#d-nivel').hidden = false; paused = true;
    $('#b-n-jogar').onclick = () => { $('#d-nivel').hidden = true; paused = false; };
    $('#d-nivel').onclick = ev => { if (ev.target === $('#d-nivel')) $('#b-n-jogar').click(); }; // tocar fora também começa
  }
  function toMenu() {
    g = null;
    document.querySelectorAll('.veu').forEach(v => v.hidden = true);
    $('#jogo').classList.remove('ativo'); $('#menu').classList.add('ativo');
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { }
    showView(cfg && (cfg.mode === 'infinito' || cfg.mode === 'nivel') ? 'v-infinito' : cfg && cfg.mode === 'livre' ? 'v-jogar' : 'v-desafios');
  }
  $('#b-ajuda-ok').onclick = () => { save.helped = true; persist(); $('#d-ajuda').hidden = true; paused = false; if (g && cfg.mode === 'nivel') showLevelIntro(); };

  /* ---------- barra de construção ---------- */
  const SHORT = { bruto: 'Bruto' };
  function buildBar() {
    $('#barra').innerHTML = U.TOWER_ORDER.map((t, k) => `<button class="def" data-t="${t}" data-k="${k + 1}">${icon(t)}<span class="tx"><b>${SHORT[t] || U.TOWERS[t].n}</b><span class="custo">${icon('osso')}<em id="c-${t}">${U.costOf(g, t)}</em></span><span class="fecho"><svg viewBox="0 0 40 40"><use href="#cadeado"/></svg>Nível ${U.TOWERS[t].unlock}</span></span></button>`).join('');
    document.querySelectorAll('.def').forEach(b => {
      b.onclick = () => {
        if (b._dragged) { b._dragged = false; return; }
        const t = b.dataset.t;
        const why = U.allowed(g, t);
        if (why) { toast(why, 0, { kind: 'erro' }); SFX.erro(); return; }
        buildType = buildType === t ? null : t;
        sel = null; closeSheet(); refreshBar();
        if (buildType) toast(t === 'estacas' ? 'Arrasta o dedo no mapa para pôr várias estacas seguidas' : t === 'fosso' ? 'Põe o Fosso EM CIMA do caminho: os animais caem lá dentro. ' + U.TOWERS[t].bom : U.TOWERS[t].bom + '. Toca numa casa livre ou arrasta o ícone.', 3500);
      };
      // arrastar diretamente da barra para o mapa
      b.addEventListener('pointerdown', ev => {
        const t = b.dataset.t;
        if (!g || g.over || U.allowed(g, t) || g.bones < U.costOf(g, t)) return;
        barDrag = { t, b, x0: ev.clientX, y0: ev.clientY, id: ev.pointerId, on: false };
      });
    });
    refreshBar();
  }
  let barDrag = null;
  window.addEventListener('pointermove', ev => {
    if (!barDrag || ev.pointerId !== barDrag.id) return;
    if (!barDrag.on && Math.hypot(ev.clientX - barDrag.x0, ev.clientY - barDrag.y0) > 12) {
      barDrag.on = true; buildType = barDrag.t; sel = null; closeSheet(); refreshBar();
      try { barDrag.b.releasePointerCapture(ev.pointerId); } catch (e) { }
    }
    if (barDrag.on) { const p = cellAt(ev); hover = onBoard(p) ? p : null; }
  });
  window.addEventListener('pointerup', ev => {
    if (!barDrag || ev.pointerId !== barDrag.id) return;
    const d = barDrag; barDrag = null;
    if (!d.on) return;
    d.b._dragged = true; setTimeout(() => d.b._dragged = false, 50);
    const p = cellAt(ev);
    if (onBoard(p) && !cellObj(p.c, p.r)) buildAt(p.c, p.r, false);
    if (ev.pointerType !== 'mouse') hover = null;
  });
  const cellObj = (c, r) => g.grid[r * COLS + c] || g.traps[r * COLS + c];
  function refreshBar() {
    document.querySelectorAll('.def').forEach(b => {
      const t = b.dataset.t;
      const locked = g.cfg.types && !g.cfg.types.includes(t);
      b.classList.toggle('sel', buildType === t);
      b.classList.toggle('caro', g.bones < U.costOf(g, t));
      b.classList.toggle('fechado', locked);
      b.classList.toggle('proibido', !locked && !!U.allowed(g, t));
      b.classList.toggle('tribo', !locked && t !== 'estacas' && !g.towers.some(x => x.type === t) && g.towers.some(x => x.type !== 'estacas'));
    });
  }

  /* ---------- ficha da defesa ---------- */
  // o painel da defesa ocupa o lugar da barra de construção (não tapa o mapa)
  let barH = 0;
  function closeSheet() {
    $('#ficha').hidden = true; $('#barra').hidden = false;
  }
  const ALVOS = [['primeiro', 'Primeiro'], ['ultimo', 'Último'], ['forte', 'Mais forte'], ['perto', 'Mais perto']];
  function openSheet(t) {
    sel = t; buildType = null; refreshBar();
    const d = U.TOWERS[t.type], f = $('#ficha'), bar = $('#barra');
    if (!bar.hidden && bar.offsetHeight) barH = bar.offsetHeight;
    const s = U.stats(g, t);
    const nextCost = U.upgradeCost(g, t), locked = U.lockedNext(g, t);
    let next = null;
    if (nextCost != null) { const t2 = Object.assign({}, t, { lv: t.lv + 1 }); next = U.stats(g, t2); }
    const chips = [];
    const chip = (label, cur, nx, fmtv) => chips.push(`<span>${label} <b>${fmtv(cur)}</b>${nx != null && fmtv(nx) !== fmtv(cur) ? `<em>→${fmtv(nx)}</em>` : ''}</span>`);
    const n1 = v => (Math.round(v * 10) / 10).toLocaleString('pt-PT');
    chips.push(`<span class="vida${t.broken ? ' partida' : U.hpFrac(t) < .5 ? ' ferida' : ''}">Vida <b>${Math.ceil(t.hp)}/${U.maxHpOf(t)}</b></span>`);
    if (s.dmg != null) chip('Dano', s.dmg, next && next.dmg, v => Math.round(v));
    if (s.dps != null) chip('Queima', s.dps, next && next.dps, v => Math.round(v) + '/s');
    if (s.rate != null) chip('Cadência', s.rate, next && next.rate, v => n1(v) + '/s');
    if (s.range != null) chip('Alcance', s.range, next && next.range, n1);
    if (s.slow != null) chip('Abranda', s.slow, next && next.slow, v => Math.round(v * 100) + '%');
    if (s.splash != null) chip('Área', s.splash, next && next.splash, n1);
    if (s.shots > 1 || (next && next.shots > 1)) chip('Flechas', s.shots, next && next.shots, v => v);
    if (s.targets > 1 || (next && next.targets > 1)) chip('Alvos', s.targets, next && next.targets, v => v);
    if (s.pierce || (next && next.pierce)) chip('Atravessa', s.pierce || 0, next && (next.pierce || 0), v => '+' + v);
    if (s.frags || (next && next.frags)) chip('Lascas', s.frags || 0, next && (next.frags || 0), v => v);
    if (s.pulse || (next && next.pulse)) chip('Labareda', s.pulse || 0, next && (next.pulse || 0), v => Math.round(v));
    if (s.buff != null) chip('Bónus', s.buff, next && next.buff, v => '+' + Math.round(v * 100) + '%');
    if (g.vari && t.type !== 'estacas') chips.push(`<span class="xb">Tribo +${Math.round(g.vari * 100)}%</span>`);
    if (t.buff) chips.push(`<span class="xb">${icon('estrela')} Xamã +${Math.round(t.buff * 100)}%</span>`);
    const maxLv = d.lv.length;
    const spec = t.spec && d.specs.find(x => x.id === t.spec);
    const choosing = nextCost == null && d.specs.length && !t.spec && g.cfg.specs;
    const curTxt = t.broken ? 'Partida! Os animais estragaram-na e não funciona até a reparares.' : t.type === 'estacas' ? 'Barreira: alonga o caminho e protege as defesas de trás. Os animais mordem-na em vez delas; o mamute parte-a.' : spec ? spec.d : d.lv[t.lv].t;
    const lvTxt = (maxLv > 1 ? Array.from({ length: maxLv }, (_, i) => `<i class="${i <= t.lv ? 'on' : ''}"></i>`).join('') + ` Nv ${t.lv + 1}` : '') + (spec ? ' · ' + esc(spec.n) : '');
    const cab = `<div class="cab">${icon(t.type)}<div class="nome"><b>${esc(d.n)}</b><span class="niv">${lvTxt}</span></div></div>`;
    const vender = `<div class="linha2"><button class="vender" id="f-vender">Vender <b>+${U.sellValue(g, t)}</b></button><button class="fechar" id="f-fechar" aria-label="Fechar">×</button></div>`;
    let html;
    if (choosing) {
      html = `<div class="topo">${cab}${vender}</div><div class="specs">` + d.specs.map(sp => `<button class="spec" data-s="${sp.id}" ${g.bones < sp.c ? 'disabled' : ''}><span class="l1"><b>${esc(sp.n)}</b><span class="preco">${icon('osso')}${sp.c}</span></span><small>${esc(sp.d)}</small></button>`).join('') + `</div>`;
    } else {
      const hasTarget = d.kind !== 'aura' && d.kind !== 'buff' && d.kind !== 'wall';
      const rc = U.repairCost(g, t);
      html = `<div class="esq">${cab}<p class="desc">${d.bom && !t.broken ? `<b class="bom">${esc(d.bom)}.</b> ` : ''}${esc(curTxt)}${nextCost != null ? ` <span class="seg">→ ${esc(d.lv[t.lv + 1].t)}</span>` : ''}</p>${chips.length ? `<div class="chips">${chips.join('')}</div>` : ''}</div><div class="dir">`;
      if (rc) html += `<button class="btn reparar${t.broken ? ' urgente' : ''}" id="f-rep" ${g.bones < rc ? 'disabled' : ''}>Reparar ${icon('osso')}${rc}</button>`;
      if (nextCost != null) html += `<button class="btn fogo" id="f-up" ${g.bones < nextCost ? 'disabled' : ''}>Melhorar ${icon('osso')}${nextCost}</button>`;
      else if (locked) html += `<span class="max fechado"><svg viewBox="0 0 40 40"><use href="#cadeado"/></svg>${esc(locked.replace(' da aventura', ''))}</span>`;
      else if (t.type !== 'estacas') html += `<span class="max">${spec ? 'Especialista' : 'Nível máximo'}</span>`;
      if (hasTarget && !rc) html += `<button class="alvo" id="f-alvo">Alvo: <b>${ALVOS.find(a => a[0] === t.target)[1]}</b></button>`;
      html += vender + `</div>`;
    }
    f.innerHTML = html; f.hidden = false; bar.hidden = true;
    f.classList.toggle('escolher', !!choosing);
    if (barH) f.style.height = barH + 'px';
    $('#f-fechar').onclick = () => { sel = null; closeSheet(); };
    $('#f-vender').onclick = () => { U.sell(g, t); sel = null; closeSheet(); refreshHud(true); };
    if ($('#f-rep')) $('#f-rep').onclick = () => { if (U.repair(g, t)) { openSheet(t); refreshHud(true); } };
    if ($('#f-up')) $('#f-up').onclick = () => { if (U.upgrade(g, t)) { openSheet(t); refreshHud(true); } };
    if ($('#f-alvo')) $('#f-alvo').onclick = () => { const i = ALVOS.findIndex(a => a[0] === t.target); t.target = ALVOS[(i + 1) % ALVOS.length][0]; openSheet(t); };
    f.querySelectorAll('.spec').forEach(b => b.onclick = () => { if (U.specialize(g, t, b.dataset.s)) { openSheet(t); refreshHud(true); } });
  }

  /* ---------- HUD ---------- */
  let lastHud = '', lastProx = '';
  function refreshHud(force) {
    if (!g) return;
    const left = g.state === 'wave' ? U.remainingCount(g) : 0;
    const rAll = U.repairAllCost(g), nBroken = g.towers.filter(t => t.broken).length;
    const key = [rAll, nBroken, autoT == null ? -1 : Math.ceil(autoT), g.bones, g.towers.length, g.lives, g.wave, g.state, U.canCallNext(g), g.over, Math.ceil(g.ugo.gritoCd), left].join('|');
    const p = g.ugo.gritoCd > 0 ? 100 - g.ugo.gritoCd / U.gritoMax(g) * 100 : 100;
    $('#b-grito').style.setProperty('--p', p + '%');
    $('#b-grito').disabled = g.ugo.gritoCd > 0;
    const pp = $('#b-poder'), pcd = g.ugo.poderCd;
    pp.style.setProperty('--p', (pcd > 0 ? 100 - pcd / U.poderMax(g) * 100 : 100) + '%');
    pp.classList.toggle('espera', pcd > 0); pp.classList.toggle('mira', !!mira);
    if (!force && key === lastHud) return;
    lastHud = key;
    $('#h-ossos').textContent = fmt(g.bones);
    const br = $('#b-reparar');
    br.hidden = !rAll; br.classList.toggle('urgente', nBroken > 0); br.disabled = g.bones < 1;
    if (rAll) br.innerHTML = `<b>Reparar${nBroken ? ' (' + nBroken + '!)' : ''}</b><span>${icon('osso')}${fmt(rAll)}</span>`;
    $('#h-vidas').innerHTML = Array.from({ length: g.maxLives }, (_, i) => `<svg viewBox="0 0 100 100" class="${i < g.lives ? '' : 'perdida'}"><use href="#carne"/></svg>`).join('');
    $('#h-total').textContent = isFinite(g.total) ? '/' + g.total : ' · Nv' + g.cfg.level;
    const capped = isFinite(g.rules.maxTowers);
    $('#h-defs').hidden = !capped;
    if (capped) { $('#h-ndefs').textContent = U.towerCount(g); $('#h-maxdefs').textContent = '/' + g.rules.maxTowers; }
    $('#h-onda').textContent = g.wave;
    const nw = g.waves[g.wave];
    const seen = g.seen || (g.seen = new Set());
    const isNew = k => !seen.has(k) && (cfg.mode !== 'nivel' || U.ENEMIES[k].from === cfg.level);
    const proxHtml = (g.clima && g.clima !== 'sol' && U.CLIMAS[g.clima] ? `<button class="clima" data-c="${g.clima}" title="${U.CLIMAS[g.clima].n}">${U.CLIMAS[g.clima].i}</button>` : '') + (nw && nw.traco ? `<button class="traco t-${nw.traco}" data-tr="${nw.traco}">${U.TRACOS[nw.traco].n}</button>` : '') + (nw ? U.ENEMY_ORDER.filter(k => nw.preview[k]).map(k => `<button class="bicho${U.ENEMIES[k].boss ? ' chefe' : isNew(k) ? ' novo' : ''}" data-k="${k}" title="${U.ENEMIES[k].n}">${icon(k)}×${nw.preview[k]}</button>`).join('') : '<span>Última onda!</span>');
    if (proxHtml !== lastProx) { lastProx = proxHtml; $('#prox-lista').innerHTML = proxHtml; } // só muda quando o conteúdo muda (não estraga toques)
    if (nw && g.state === 'build') {
      const fresh = U.ENEMY_ORDER.filter(k => nw.preview[k] && isNew(k));
      if (fresh.length && g.introduced !== g.wave && $('#d-ajuda').hidden) {
        g.introduced = g.wave;
        const k = fresh.find(x => U.ENEMIES[x].boss) || fresh[fresh.length - 1];
        setTimeout(() => { if (g && g.state === 'build') { toast((g.wave ? 'Novo animal! ' : '') + DICA[k], 5200, { icon: k }); SFX.novo(); } }, g.wave ? 600 : 300);
      }
    }
    const b = $('#b-onda');
    b.style.setProperty('--p', autoT == null ? '0%' : (100 - autoT / PAUSA * 100) + '%');
    b.classList.toggle('conta', autoT != null);
    if (g.state === 'build') { b.disabled = !nw; b.textContent = g.wave === 0 ? 'Começar' : autoT != null ? `Ataque ${g.wave + 1} em ${Math.ceil(autoT)}s` : 'Ataque ' + (g.wave + 1); }
    else if (U.canCallNext(g)) { b.disabled = false; b.textContent = 'Chamar já +15'; }
    else { b.disabled = true; b.textContent = 'Faltam ' + left; }
    refreshBar();
    if (sel && !$('#ficha').hidden && force) openSheet(sel);
  }
  // depois da 1.ª onda, as seguintes vêm sozinhas após uma pausa curta (toca no botão para não esperar)
  const PAUSA = 8;
  let autoT = null;
  function autoOnda(dt) {
    if (g.state !== 'build' || g.wave === 0 || !g.waves[g.wave]) { autoT = null; return; }
    if (autoT == null) autoT = PAUSA;
    autoT -= dt;
    if (autoT <= 0) { autoT = null; $('#b-onda').click(); }
  }
  $('#b-onda').onclick = () => {
    autoT = null;
    if (g && U.startWave(g)) { const w = g.waves[g.wave - 1]; for (const k in w.preview) (g.seen || (g.seen = new Set())).add(k); refreshHud(true); }
  };
  $('#prox-lista').addEventListener('click', ev => {
    const cl = ev.target.closest('.clima'); if (cl) { const C = U.CLIMAS[cl.dataset.c]; toast(`${C.i} ${C.n}: ${C.d}`, 6500); return; }
    const t = ev.target.closest('.traco'); if (t) { SFX.traco[t.dataset.tr](); toast(U.TRACOS[t.dataset.tr].n + ': ' + U.TRACOS[t.dataset.tr].d, 6000, { kind: 'erro' }); return; }
    const b = ev.target.closest('.bicho'); if (b) toast(DICA[b.dataset.k], 5200, { icon: b.dataset.k });
  });
  const CHEFE_CURTA = { mamute: 'parte as estacas', rasga: 'morde defesas a 2 casas', maeursa: 'ferida, chama crias', abutrerei: 'voa e chama corvos', tigrerei: 'salta todas as estacas' };
  const DICA = {
    lobo: 'Lobo: rápido e anda em matilha. A Fogueira e o Bruto apanham vários de uma vez.',
    javali: 'Javali: aguenta muitas pancadas e tem pele grossa: flechas pequenas fazem pouco.',
    tigre: 'Tigre: salta por cima de UMA estaca. Guarda defesas para o fim do caminho.',
    urso: 'Urso: lento e com pele muito grossa: flechas quase não entram. Usa fogo, Bruto, Fosso ou lanças pesadas.',
    abutre: 'Abutre: voa direto à caverna, por cima de tudo. Só a Arqueira, a Redeira e o teu herói lhe acertam.',
    mamute: 'Mamute: chefe enorme que parte estacas pelo caminho. Junta muito dano no fim!',
    rasga: 'Rasga-Tudo: javali gigante que morde defesas a 2 casas, até por cima das barreiras. Repara depressa!',
    maeursa: 'Mãe-Ursa: pele muito grossa; quando fica ferida chama 3 crias, duas vezes. Guarda dano em área.',
    cria: 'Crias de urso: pequenas e rápidas, nascem da Mãe-Ursa.',
    abutrerei: 'Abutre-rei: voa por cima de tudo e chama bandos de corvos. Precisas de Arqueiras e Redeiras.',
    tigrerei: 'Tigre-rei: salta TODAS as estacas, o labirinto não o trava. Põe dano no caminho direto até à caverna.',
    hiena: 'Hiena: a mais rápida de todas, vem em bando. Fossos e fogueiras travam-nas.',
    corvo: 'Corvo: bandos de pássaros pequenos que voam direto à caverna. A Redeira e a Arqueira apanham-nos.',
    rinoceronte: 'Rinoceronte-lanudo: pele muito grossa (só golpes fortes ou fogo). Ferido, carrega a correr e ignora o abrandamento!'
  };
  $('#b-vel').onclick = () => { speed = speed === 1 ? 2 : speed === 2 ? 3 : 1; $('#b-vel').textContent = speed + '×'; };
  $('#b-pausa').onclick = () => {
    paused = true; $('#d-pausa').hidden = false;
    $('#b-sair').textContent = cfg.mode === 'infinito' ? 'Sair (os pontos contam)' : 'Sair para o menu';
    $('#b-recomecar').textContent = cfg.mode === 'infinito' ? 'Recomeçar (os pontos contam)' : 'Recomeçar';
    const cs2 = (g.cards || []).map(id => U.CARDS.find(c => c.id === id).n);
    $('#p-cartas').hidden = !cs2.length; $('#p-cartas').textContent = 'As tuas cartas: ' + cs2.join(', ');
  };
  $('#b-continuar').onclick = () => { $('#d-pausa').hidden = true; paused = !$('#d-cartas').hidden; };
  // partida do modo infinito interrompida (sair, recomeçar ou fechar a app): os pontos contam na mesma
  // últimas partidas (todas, mesmo as que não são recorde), as mais recentes primeiro
  function historico(label, pontos, onda) {
    const h = (save.historico || []).filter(x => x && x.at);
    h.unshift({ label, pontos, onda: onda || 0, at: Date.now() });
    save.historico = h.slice(0, 15);
  }
  function melhorPessoal(e) {
    const prev = save.best.infinito;
    if (!prev || e.pontos > prev.score) save.best.infinito = { score: e.pontos, stars: 0, label: 'Modo infinito', at: Date.now(), onda: e.onda };
  }
  function guardarParcial(fim, soLocal) {
    if (!fim || fim.over || !cfg || cfg.mode !== 'infinito' || !(fim.score > 0)) return;
    const e = { nome: meuNome() || 'Caçador', heroi: fim.heroi, pontos: fim.score, onda: fim.wave, nivel: fim.cfg.level };
    if (soLocal) { save.pendente = e; persist(); return; }
    melhorPessoal(e); historico('Modo infinito (saíste a meio)', e.pontos, e.onda);
    if (save.pendente && save.pendente.pontos <= e.pontos) delete save.pendente;
    persist(); Placar.enviar(e);
  }
  $('#b-recomecar').onclick = () => { guardarParcial(g); start(cfg); };
  $('#b-sair').onclick = () => { guardarParcial(g); toMenu(); };
  window.addEventListener('pagehide', () => guardarParcial(g, true));
  let mira = false, miraPos = null;
  $('#b-poder').onclick = () => {
    if (!g || g.over) return;
    const P = U.HEROIS[g.heroi].poder;
    if (g.ugo.poderCd > 0) { toast(`${P.n} a recarregar: ${Math.ceil(g.ugo.poderCd)} s`, 1500); SFX.erro(); return; }
    mira = !mira; buildType = null; sel = null; closeSheet(); refreshBar();
    if (mira) toast(`${P.n}: toca no mapa onde queres que caia`, 3000, { kind: 'bom', icon: g.heroi === 'alice' ? 'alice' : 'ugo' });
    refreshHud(true);
  };
  $('#b-reparar').onclick = () => {
    if (!g) return;
    if (U.repairAll(g)) { refreshHud(true); if (sel) openSheet(sel); } else { toast('Faltam ossos para reparar', 0, { kind: 'erro' }); SFX.erro(); }
  };
  $('#b-grito').onclick = () => { if (g && U.grito(g)) refreshHud(true); };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && g && !g.over) guardarParcial(g, true); // se a app for fechada, envia na próxima vez
    if (document.hidden && g && !g.over && g.state === 'wave') { paused = true; $('#d-pausa').hidden = false; }
  });
  document.addEventListener('keydown', e => {
    if (!g) return;
    if (e.key === ' ') { e.preventDefault(); $('#b-onda').click(); }
    else if (e.key === 'Escape') { buildType = null; sel = null; closeSheet(); refreshBar(); }
    else if (e.key === 'g' || e.key === 'G') $('#b-grito').click();
    else if (e.key === 'p' || e.key === 'P') $('#b-poder').click();
    else if (/^[1-8]$/.test(e.key)) document.querySelectorAll('.def')[+e.key - 1].click();
  });

  let toastT = 0;
  // mensagens: durante o jogo aparecem na barra da próxima onda (não tapam o mapa); toca para fechar
  function toast(t, ms, o = {}) {
    const inGame = $('#jogo').classList.contains('ativo'), a = $(inGame ? '#aviso' : '#aviso-menu');
    if (inGame) { a.innerHTML = (o.icon ? icon(o.icon) : '') + `<span class="tx">${esc(t)}</span>`; a.className = o.kind || ''; }
    else a.textContent = t;
    void a.offsetWidth; a.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => a.classList.remove('on'), ms || Math.min(5000, 1600 + t.length * 30));
  }
  $('#aviso').addEventListener('click', () => { clearTimeout(toastT); $('#aviso').classList.remove('on'); });

  /* ---------- tamanho e fundo ---------- */
  function resize() {
    const W = palco.clientWidth, H = palco.clientHeight;
    if (!W || !H) return;
    cs = Math.max(16, Math.floor(Math.min(W / COLS, H / (ROWS + CAVE))));
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const w = cs * COLS, h = Math.round(cs * (ROWS + CAVE));
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    const gb = $('#b-grito'); const off = (H - h) / 2, offx = (W - w) / 2;
    const bs = Math.max(50, Math.min(66, cs * 1.5));
    gb.style.width = gb.style.height = bs + 'px';
    gb.style.left = (offx + w - bs - 6) + 'px'; gb.style.top = (off + h - cs * CAVE / 2 - bs / 2) + 'px';
    const pb = $('#b-poder'), ps = Math.round(bs * .86);
    pb.style.width = pb.style.height = ps + 'px';
    pb.style.left = (offx + w - bs - 14 - ps) + 'px'; pb.style.top = (off + h - cs * CAVE / 2 - ps / 2) + 'px';
    const rb = $('#b-reparar'); rb.style.left = (offx + 6) + 'px'; rb.style.top = (off + h - cs * CAVE / 2 - 26) + 'px';
    drawBackground();
  }
  new ResizeObserver(resize).observe(palco);

  function drawBackground() {
    if (!g) return;
    bgCanvas = document.createElement('canvas');
    bgCanvas.width = canvas.width; bgCanvas.height = canvas.height;
    const b = bgCanvas.getContext('2d'); b.scale(dpr, dpr);
    b.fillStyle = '#e4c084'; b.fillRect(0, 0, COLS * cs, ROWS * cs);
    const R = U.rng(g.cfg.seed + 7);
    for (let i = 0; i < 160; i++) {
      const x = R() * COLS * cs, y = R() * ROWS * cs;
      if (R() < .55) { b.fillStyle = '#cfa465'; b.beginPath(); b.ellipse(x, y, cs * .06, cs * .04, 0, 0, 7); b.fill(); }
      else { b.strokeStyle = '#8fa24a'; b.lineWidth = Math.max(1, cs * .035); b.lineCap = 'round'; b.beginPath();
        for (const a of [-.5, 0, .5]) { b.moveTo(x, y); b.lineTo(x + Math.sin(a) * cs * .14, y - Math.cos(a) * cs * .14); } b.stroke(); }
    }
    b.strokeStyle = 'rgba(90,58,26,.09)'; b.lineWidth = 1; b.beginPath();
    for (let c = 0; c <= COLS; c++) { b.moveTo(c * cs + .5, 0); b.lineTo(c * cs + .5, ROWS * cs); }
    for (let r = 0; r <= ROWS; r++) { b.moveTo(0, r * cs + .5); b.lineTo(COLS * cs, r * cs + .5); }
    b.stroke();
    const CAVE_SVG = caveImg(g ? g.heroi : 'hugo');
    const drawCave = () => b.drawImage(CAVE_SVG, 0, ROWS * cs - 2, COLS * cs, CAVE * cs + 2);
    if (CAVE_SVG.complete && CAVE_SVG.naturalWidth) drawCave(); else CAVE_SVG.onload = () => { drawBackground(); };
  }

  /* ---------- entrada (toques) ---------- */
  function cellAt(ev) {
    const r = canvas.getBoundingClientRect();
    const x = (ev.clientX - r.left) / cs, y = (ev.clientY - r.top) / cs;
    return { c: Math.floor(x), r: Math.floor(y) };
  }
  const onBoard = p => p && p.c >= 0 && p.c < COLS && p.r >= 0 && p.r < ROWS;
  // constrói na casa; quiet = a arrastar (sem avisos repetidos)
  function buildAt(c, r, quiet) {
    const before = U.pathLength(g);
    const res = U.place(g, c, r, buildType);
    if (!res.ok) {
      if (!quiet || /caminho|animal/.test(res.why || '')) { flash = { c, r, t: .5 }; SFX.erro(); }
      if (res.why && (!quiet || res.why !== lastWhy)) toast(res.why, 0, { kind: 'erro' });
      lastWhy = res.why;
      return false;
    }
    SFX.build();
    const dl = U.pathLength(g) - before;
    if (dl) floats.push({ txt: (dl > 0 ? '+' : '−') + Math.abs(dl) + ' casas', x: c, y: r + .2, t: 0, life: 1, col: dl > 0 ? '#9be07a' : '#ff8a6a', small: true });
    if (g.bones < U.costOf(g, buildType)) { buildType = null; drag = null; }
    refreshHud(true); refreshBar();
    return true;
  }
  let drag = null, lastWhy = null;
  canvas.addEventListener('pointermove', ev => {
    if (mira) { const rc = canvas.getBoundingClientRect(); miraPos = { x: (ev.clientX - rc.left) / cs - .5, y: (ev.clientY - rc.top) / cs - .5 }; }
    const p = cellAt(ev);
    if (ev.pointerType === 'mouse' || drag) hover = p;
    if (!drag || !g || !buildType) return;
    if (drag.paint && onBoard(p) && (p.c !== drag.c || p.r !== drag.r)) {
      drag.c = p.c; drag.r = p.r; drag.moved = true;
      if (!cellObj(p.c, p.r)) buildAt(p.c, p.r, true);
    } else if (!drag.paint && (p.c !== drag.c || p.r !== drag.r)) drag.moved = true;
  });
  canvas.addEventListener('pointerleave', ev => { if (!drag) hover = null; });
  canvas.addEventListener('pointerdown', ev => {
    if (!g || g.over) return;
    if (mira) { // poder do herói: cai onde se tocou
      const rc = canvas.getBoundingClientRect(), x = (ev.clientX - rc.left) / cs - .5, y = (ev.clientY - rc.top) / cs - .5;
      if (y < ROWS - .5 && U.poder(g, x, y)) { mira = false; miraPos = null; refreshHud(true); }
      else { mira = false; refreshHud(true); }
      return;
    }
    const { c, r } = cellAt(ev);
    if (r >= ROWS) { // caverna
      if (c >= 3 && c <= 5) $('#b-grito').click();
      return;
    }
    if (c < 0 || c >= COLS || r < 0) return;
    const cell = cellObj(c, r);
    if (buildType) {
      if (cell && !cell.obstacle) { openSheet(cell); return; }
      try { canvas.setPointerCapture(ev.pointerId); } catch (e) { }
      lastWhy = null; hover = { c, r };
      if (buildType === 'estacas') { drag = { paint: true, c, r }; buildAt(c, r, false); }
      else drag = { paint: false, c, r, touch: ev.pointerType !== 'mouse' };
      return;
    }
    const hit = towerAt(ev);
    if (hit) openSheet(hit);
    else { sel = null; closeSheet(); }
  });
  // a figura do defensor fica desenhada acima da sua casa (palanque, torre):
  // procura a defesa mais perto do sítio onde se tocou, contando com essa altura
  function towerAt(ev) {
    const rc = canvas.getBoundingClientRect();
    const fx = (ev.clientX - rc.left) / cs, fy = (ev.clientY - rc.top) / cs;
    const own = cellObj(Math.floor(fx), Math.floor(fy));
    let best = null, bd = .75;
    for (const t of g.towers) {
      if (t.type === 'estacas' && t !== own) continue;
      const trap = U.TOWERS[t.type].kind === 'trap';
      const lift = trap ? 0 : t.type === 'estacas' ? .1 : [.25, .7, .85][t.lv] || .25;
      // a figura ocupa desde a casa até "lift" acima: distância ao segmento vertical
      const cx = t.c + .5, y1 = t.r + .7, y0 = t.r + .5 - lift;
      const dy = fy < y0 ? y0 - fy : fy > y1 ? fy - y1 : 0;
      const d = Math.hypot((fx - cx) * 1.2, dy);
      if (d < bd || (t === own && d < bd + .2)) { bd = d; best = t; }
    }
    return best || (own && !own.obstacle ? own : null);
  }
  const endDrag = (ev, cancel) => {
    if (!drag) return;
    const d = drag; drag = null;
    const p = cellAt(ev);
    if (!d.paint && buildType && !cancel) {
      // defesas: larga o dedo para construir onde está a pré-visualização
      if (onBoard(p) && !(cellObj(p.c, p.r) && !cellObj(p.c, p.r).obstacle)) buildAt(p.c, p.r, false);
      else if (d.moved) toast('Cancelado');
    }
    if (ev.pointerType !== 'mouse') hover = null;
  };
  canvas.addEventListener('pointerup', ev => endDrag(ev, false));
  canvas.addEventListener('pointercancel', ev => endDrag(ev, true));

  /* ---------- desenho ---------- */
  function spr(id, x, y, S, flip, alpha) {
    const img = IMG[id]; if (!img || !img.complete) return;
    if (alpha != null) ctx.globalAlpha = alpha;
    if (flip) { ctx.save(); ctx.translate(x + S / 2, 0); ctx.scale(-1, 1); ctx.drawImage(img, -S / 2 - S * .1, y - S * .1, S * 1.2, S * 1.2); ctx.restore(); }
    else ctx.drawImage(img, x - S * .1, y - S * .1, S * 1.2, S * 1.2);
    if (alpha != null) ctx.globalAlpha = 1;
  }
  const px = c => (c + .5) * cs, py = r => (r + .5) * cs;

  const SPEC_COL = { fogo: '#ff6a1a', dupla: '#e4c084', grande: '#ff6a1a', tochas: '#ffd36b', avalanche: '#9a8f86', atordoa: '#ffe066', rapida: '#7fd36b', certeira: '#e5482d', ritmo: '#c48aff', espiritos: '#8fd3ff', buraco: '#9a6a3a', veneno: '#7fd36b', pesada: '#9a8f86', larga: '#e4c084' };
  const SPEC_ICON = { fogo: 'chama', dupla: 'lanca', grande: 'chama', tochas: 'chama', avalanche: 'pedrinha', atordoa: 'estrela', rapida: 'flecha', certeira: 'flecha', ritmo: 'estrela', espiritos: 'estrela', buraco: 'pedrinha', veneno: 'estrela', pesada: 'rede', larga: 'rede' };
  // onde fica o topo da cabeça em cada sprite (unidades 0–100), para as penas/coroa
  const HEAD = { cacador: [51, 13], arqueira: [49, 18], bruto: [50, 30], redeira: [50, 17] };
  // o fosso fica no chão (desenhado antes de tudo)
  function drawTrap(t, time) {
    const x = px(t.c), y = py(t.r), lv = t.lv || 0;
    const S = cs * (1 + lv * .1 + (t.spec === 'buraco' ? .25 : 0));
    const col = t.spec ? SPEC_COL[t.spec] : lv >= 2 ? '#ffb02e' : lv ? '#d9963f' : null;
    if (col) { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = cs * .07; if (lv >= 2 || t.spec) { ctx.shadowColor = col; ctx.shadowBlur = cs * .3; }
      ctx.beginPath(); ctx.ellipse(x, y + cs * .12, S * .47, S * .26, 0, 0, 7); ctx.stroke(); ctx.restore(); }
    const k = t.fireT > 0 ? t.fireT / .35 : 0;
    ctx.save(); ctx.translate(x, y + cs * .1); ctx.scale(1 + k * .12, 1 - k * .1);
    spr('fosso', -S / 2, -S * .66, S, false, t.cd > 0 ? .7 : 1);
    ctx.restore();
    if (t.spec === 'veneno') { ctx.fillStyle = 'rgba(120,200,60,.35)'; ctx.beginPath(); ctx.ellipse(x, y + cs * .12, S * .3, S * .14, 0, 0, 7); ctx.fill(); }
    if (lv) for (let q = 0; q < lv * 2; q++) { // brilho nas pontas afiadas
      const a = time / 400 + q * 1.7 + t.id; const gx = x + Math.cos(a * 1.3) * S * .25, gy = y + Math.sin(a) * S * .1;
      ctx.fillStyle = `rgba(255,243,176,${.5 + .5 * Math.sin(time / 150 + q)})`; ctx.beginPath(); ctx.arc(gx, gy, cs * .035, 0, 7); ctx.fill();
    }
    if (t.spec) { const bx = x + cs * .36, by = y - cs * .28, R = cs * .16;
      ctx.fillStyle = '#2a1a12'; ctx.beginPath(); ctx.arc(bx, by, R + 2, 0, 7); ctx.fill(); ctx.fillStyle = SPEC_COL[t.spec]; ctx.beginPath(); ctx.arc(bx, by, R, 0, 7); ctx.fill();
      spr(SPEC_ICON[t.spec], bx - R * .8, by - R * .8, R * 1.6); }
  }
  function drawTower(t, time) {
    const x = px(t.c), yb0 = py(t.r) + cs * .45, lv = t.lv || 0;
    const col = t.spec ? SPEC_COL[t.spec] : lv >= 2 ? '#ffb02e' : '#d9963f';
    // nível 2: palanque de madeira; nível 3: torre de pedra (a fogueira ganha um altar no nível 3)
    const ped = t.type === 'fogueira' ? (lv >= 2 ? 'torre' : null) : lv === 1 ? 'palanque' : lv >= 2 ? 'torre' : null;
    // chão: anel por nível
    if (lv || t.spec) {
      const pul = lv >= 2 || t.spec ? .5 + .5 * Math.sin(time / 260 + t.id) : 0;
      ctx.save();
      if (lv >= 2 || t.spec) { ctx.shadowColor = col; ctx.shadowBlur = cs * (.25 + pul * .35); }
      ctx.strokeStyle = col; ctx.lineWidth = cs * (lv >= 2 ? .09 : .06);
      ctx.fillStyle = lv >= 2 || t.spec ? 'rgba(255,176,46,' + (.12 + pul * .12) + ')' : 'rgba(217,150,63,.14)';
      ctx.beginPath(); ctx.ellipse(x, yb0 - cs * .06, cs * .48, cs * .21, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    let yb = yb0;
    if (ped) {
      const P = cs * 1.22;
      spr(ped, x - P / 2, yb0 - P * .95, P);
      yb = yb0 - cs * (ped === 'palanque' ? .44 : .54);
    }
    // tochas à volta da fogueira
    if (t.spec === 'tochas') for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; spr('chama', x + Math.cos(a) * cs * .6 - cs * .14, yb - cs * .5 + Math.sin(a) * cs * .3, cs * .3); }
    // tamanho e recuo ao disparar
    const S = cs * ((t.type === 'fogueira' ? 1.2 : 1.26) + .07 * lv + (t.spec ? .06 : 0) + (t.spec === 'grande' ? .14 : 0));
    let sx = 1, sy = 1, ox = 0;
    if (t.fireT > 0) { const k = Math.min(1, t.fireT / .18); sy = 1 - .08 * k; sx = 1 + .06 * k; if (t.aim != null) ox = -Math.cos(t.aim) * cs * .06 * k; }
    if (t.type === 'fogueira') { const f = 1 + Math.sin(time / 120 + t.id) * .025 * (lv + 1); sy *= f; }
    ctx.save(); ctx.translate(x + ox, yb); ctx.scale(sx, sy);
    spr(t.type, -S / 2, -S * .86, S);
    // penas (nível 2) e coroa de penas douradas (nível 3)
    const hd = HEAD[t.type];
    if (hd && lv && !(t.type === 'bruto' || t.type === 'redeira') ) {
      const W = S * (lv >= 2 ? .34 : .28), hx = -S / 2 + hd[0] * S / 100, hy = -S * .86 + hd[1] * S / 100;
      spr(lv >= 2 ? 'coroa' : 'penas', hx - W / 2, hy - W * .82, W);
    }
    ctx.restore();
    // brilho dourado por cima no nível máximo
    if (lv >= 2) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .1 + .06 * Math.sin(time / 260 + t.id); spr(t.type, x - S / 2, yb - S * .86, S); ctx.restore(); }
    // faíscas da fogueira (nível 2+)
    if (t.type === 'fogueira' && lv >= 1) for (let k = 0; k < 2 + lv * 3; k++) {
      const ph = (time / 900 + k * .37 + t.id * .13) % 1;
      ctx.fillStyle = `rgba(255,${150 + k * 20 % 90},40,${1 - ph})`;
      ctx.beginPath(); ctx.arc(x + Math.sin(k * 2.3 + time / 300) * cs * .25, yb - cs * .5 - ph * cs * (.8 + lv * .25), cs * .045 * (1 - ph * .5), 0, 7); ctx.fill();
    }
    // faíscas do xamã a orbitar
    if (t.type === 'xama') for (let k = 0; k <= lv + (t.spec ? 1 : 0); k++) {
      const a = time / 500 + k * Math.PI * 2 / (lv + 1 + (t.spec ? 1 : 0));
      ctx.fillStyle = t.spec ? SPEC_COL[t.spec] : '#ffd36b';
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * cs * .5, yb - cs * .55 + Math.sin(a) * cs * .2, cs * .065, 0, 7); ctx.fill();
    }
    // medalha da especialização
    if (t.spec) {
      const bx = x + cs * .36, by = yb - S * .86 + cs * .05, R = cs * .19;
      ctx.fillStyle = '#2a1a12'; ctx.beginPath(); ctx.arc(bx, by, R + 2, 0, 7); ctx.fill();
      ctx.fillStyle = SPEC_COL[t.spec]; ctx.beginPath(); ctx.arc(bx, by, R, 0, 7); ctx.fill();
      spr(SPEC_ICON[t.spec], bx - R * .8, by - R * .8, R * 1.6);
    }
  }

  // dano: barra de vida, flash ao ser mordida, fumo e aviso quando está partida
  // clima: chuva, neve, seca e trovoada
  function drawClima(time) {
    const c = g.clima; if (!c || !U.CLIMAS[c] || c === 'sol') return;
    const W = COLS * cs, H = ROWS * cs, T = time / 1000;
    if (c === 'chuva' || c === 'trovoada') {
      ctx.fillStyle = c === 'trovoada' ? 'rgba(40,45,70,.28)' : 'rgba(60,90,140,.16)'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(200,220,255,.55)'; ctx.lineWidth = Math.max(1, cs * .03); ctx.beginPath();
      for (let q = 0; q < 70; q++) {
        const x = ((q * 97.3) % W + T * cs * 2) % W, y = ((q * 53.7) % H + T * cs * 14) % H;
        ctx.moveTo(x, y); ctx.lineTo(x - cs * .12, y + cs * .42);
      }
      ctx.stroke();
    } else if (c === 'neve') {
      ctx.fillStyle = 'rgba(230,240,255,.2)'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(255,255,255,.9)';
      for (let q = 0; q < 60; q++) {
        const x = ((q * 71.1) % W + Math.sin(T + q) * cs * .4 + W) % W, y = ((q * 37.9) % H + T * cs * 1.4) % H;
        ctx.beginPath(); ctx.arc(x, y, cs * (.035 + (q % 3) * .02), 0, 7); ctx.fill();
      }
    } else if (c === 'seca') {
      ctx.fillStyle = `rgba(255,130,30,${.1 + .03 * Math.sin(T * 2)})`; ctx.fillRect(0, 0, W, H);
    }
  }
  function drawWear(t, time) {
    const x = px(t.c), y = py(t.r), f = U.hpFrac(t);
    if (g.time - (t.hurtAt || -9) < .18) { ctx.fillStyle = 'rgba(229,72,45,.28)'; ctx.beginPath(); ctx.arc(x, y, cs * .48, 0, 7); ctx.fill(); }
    if (t.broken) {
      for (let q = 0; q < 3; q++) { const ph = (time / 1400 + q / 3 + t.id * .1) % 1;
        ctx.fillStyle = `rgba(70,60,55,${.55 * (1 - ph)})`; ctx.beginPath(); ctx.arc(x + Math.sin(q * 2 + time / 500) * cs * .15, y - cs * .2 - ph * cs * .8, cs * (.12 + ph * .18), 0, 7); ctx.fill(); }
      ctx.strokeStyle = '#2a1a12'; ctx.lineWidth = Math.max(1.5, cs * .05); ctx.beginPath(); // rachas
      ctx.moveTo(x - cs * .25, y - cs * .35); ctx.lineTo(x - cs * .05, y - cs * .1); ctx.lineTo(x - cs * .15, y + cs * .05); ctx.lineTo(x + cs * .05, y + cs * .3);
      ctx.moveTo(x + cs * .25, y - cs * .3); ctx.lineTo(x + cs * .1, y - cs * .12); ctx.stroke();
      const by = y - cs * .62 + Math.sin(time / 180 + t.id) * cs * .06, R = cs * .2; // aviso a saltar
      ctx.fillStyle = '#2a1a12'; ctx.beginPath(); ctx.arc(x, by, R + 2, 0, 7); ctx.fill();
      ctx.fillStyle = '#e5482d'; ctx.beginPath(); ctx.arc(x, by, R, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = `${Math.round(cs * .3)}px "Lilita One", Impact, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', x, by + 1); ctx.textBaseline = 'alphabetic';
    }
    if (f < 1) {
      const w = cs * .72, h = Math.max(4, cs * .1), bx = x - w / 2, by = y + cs * .5 - h;
      ctx.fillStyle = '#2a1a12'; ctx.fillRect(bx - 1, by - 1, w + 2, h + 2);
      ctx.fillStyle = f > .6 ? '#6fbf4a' : f > .3 ? '#ffb02e' : '#e5482d'; ctx.fillRect(bx, by, w * f, h);
    }
  }
  function drawThing(type, c, r, alpha) {
    const x = px(c), yb = py(r) + cs * .45;
    if (type === 'estacas') { const S = cs * 1.12; spr('estacas', x - S / 2, yb - S * .88, S, false, alpha); }
    else if (type === 'rocha' || type === 'cranio') { const S = cs * 1.05; spr(type, x - S / 2, yb - S * .86, S, false, alpha); }
    else if (type === 'feto') { const S = cs * 1.05; spr('feto', x - S / 2, yb - S * .86, S, false, alpha); }
    else if (type === 'fosso') { const S = cs; spr('fosso', x - S / 2, py(r) + cs * .1 - S * .66, S, false, alpha); }
    else if (type === 'fogueira') { const S = cs * 1.25; spr('fogueira', x - S / 2, yb - S * .86, S, false, alpha); }
    else { const S = cs * 1.32; spr(type, x - S / 2, yb - S * .86, S, false, alpha); }
  }

  function render(time) {
    if (!g) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (bgCanvas) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(bgCanvas, 0, 0); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }

    // entrada
    ctx.strokeStyle = '#a8432a'; ctx.lineWidth = cs * .09; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const k of [0, 1]) { ctx.beginPath(); ctx.moveTo(px(4) - cs * .22, cs * (.1 + k * .22)); ctx.lineTo(px(4), cs * (.26 + k * .22)); ctx.lineTo(px(4) + cs * .22, cs * (.1 + k * .22)); ctx.stroke(); }

    // caminho
    const pv = buildType && onBoard(hover) && !cellObj(hover.c, hover.r) ? previewFor(hover.c, hover.r) : null;
    const path = pv && pv.pts && pv.delta ? pv.pts : U.currentPath(g);
    ctx.save(); ctx.strokeStyle = pv && pv.pts && pv.delta ? (pv.delta > 0 ? 'rgba(40,140,60,.75)' : 'rgba(200,60,30,.7)') : 'rgba(90,46,18,.45)'; ctx.lineWidth = cs * .11; ctx.setLineDash([.1, cs * .25]);
    ctx.lineDashOffset = -(time / 40 % (cs * .25));
    ctx.beginPath(); path.forEach(([c, r], i) => i ? ctx.lineTo(px(c), py(r)) : ctx.moveTo(px(c), py(r))); ctx.stroke(); ctx.restore();

    // auras das fogueiras
    for (const t of g.towers) if (t.type === 'fogueira') {
      const s = U.stats(g, t), R = s.range * cs;
      const gr = ctx.createRadialGradient(px(t.c), py(t.r), 0, px(t.c), py(t.r), R);
      gr.addColorStop(0, 'rgba(255,122,26,.22)'); gr.addColorStop(1, 'rgba(255,122,26,.03)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(px(t.c), py(t.r), R * (1 + Math.sin(time / 200 + t.id) * .02), 0, 7); ctx.fill();
    }
    // seleção
    if (sel && g.towers.includes(sel)) {
      const s = U.stats(g, sel);
      if (sel.type === 'xama') {
        const k = s.reach; ctx.fillStyle = 'rgba(255,176,46,.2)'; ctx.strokeStyle = '#c97a10'; ctx.lineWidth = 2.5; ctx.setLineDash([7, 6]);
        roundRect(px(sel.c - k) - cs / 2 + 2, py(sel.r - k) - cs / 2 + 2, cs * (2 * k + 1) - 4, cs * (2 * k + 1) - 4, cs * .35); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
      } else if (s.range) {
        ctx.fillStyle = 'rgba(168,67,42,.12)'; ctx.strokeStyle = '#a8432a'; ctx.lineWidth = 2.5; ctx.setLineDash([7, 6]);
        ctx.beginPath(); ctx.arc(px(sel.c), py(sel.r), s.range * cs, 0, 7); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
      }
    }
    // fantasma de construção
    if (buildType && hover && hover.r >= 0 && hover.r < ROWS && hover.c >= 0 && hover.c < COLS) {
      const ok = U.canPlace(g, hover.c, hover.r, buildType).ok;
      ctx.fillStyle = ok ? 'rgba(63,174,90,.25)' : 'rgba(229,72,45,.25)';
      ctx.fillRect(hover.c * cs, hover.r * cs, cs, cs);
      if (!cellObj(hover.c, hover.r)) drawThing(buildType, hover.c, hover.r, .55);
      const d = U.TOWERS[buildType];
      if (d.lv[0].range) { ctx.strokeStyle = 'rgba(42,26,18,.35)'; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.arc(px(hover.c), py(hover.r), d.lv[0].range * cs, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
    }
    if (pv && pv.pts && pv.delta) {
      const txt = (pv.delta > 0 ? '+' : '−') + Math.abs(pv.delta) + ' casas';
      ctx.font = `${Math.round(cs * .36)}px "Lilita One", Impact, sans-serif`; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
      const tx = Math.min(Math.max(px(hover.c), cs * 1.1), COLS * cs - cs * 1.1), ty = py(hover.r) - cs * (drag ? 1.35 : .95);
      ctx.lineWidth = 4; ctx.strokeStyle = '#2a1a12'; ctx.strokeText(txt, tx, ty);
      ctx.fillStyle = pv.delta > 0 ? '#9be07a' : '#ff8a6a'; ctx.fillText(txt, tx, ty);
    }
    if (flash) { ctx.fillStyle = `rgba(229,72,45,${flash.t})`; ctx.fillRect(flash.c * cs, flash.r * cs, cs, cs); }

    // fossos (no chão)
    for (const t of g.towers) if (U.TOWERS[t.type].kind === 'trap') {
      if (t.broken) ctx.globalAlpha = .45; drawTrap(t, time); ctx.globalAlpha = 1; drawWear(t, time);
      if (canImprove(t)) drawArrow(px(t.c) + cs * .36, py(t.r) - cs * .05, time, t.id);
    }
    // ordenar por profundidade
    const items = [];
    for (let i = 0; i < g.grid.length; i++) { const o = g.grid[i]; if (o) items.push({ y: (i / COLS) | 0, o, c: i % COLS, r: (i / COLS) | 0 }); }
    for (const e of g.enemies) if (!e.fly) items.push({ y: e.y + .01, e });
    items.sort((a, b) => a.y - b.y);
    for (const it of items) {
      if (it.o) {
        if (U.TOWERS[it.o.type] && it.o.type !== 'estacas') { if (it.o.broken) ctx.globalAlpha = .45; drawTower(it.o, time); ctx.globalAlpha = 1; drawWear(it.o, time); } else { drawThing(it.o.type, it.c, it.r); if (it.o.type === 'estacas' && it.o.hp != null) drawWear(it.o, time); }
        if (it.o.lv) { // marcas de nível
          for (let k = 0; k < it.o.lv + (it.o.spec ? 1 : 0); k++) { ctx.fillStyle = it.o.spec && k === it.o.lv ? '#ffb02e' : '#a8432a'; ctx.strokeStyle = '#2a1a12'; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.arc(px(it.c) - cs * .3 + k * cs * .2, py(it.r) + cs * .42, cs * .07, 0, 7); ctx.fill(); ctx.stroke(); }
        }
        if (it.o.buff) { spr('estrela', px(it.c) + cs * .22, py(it.r) - cs * .62, cs * .3); }
        if (!it.o.obstacle && canImprove(it.o)) drawArrow(px(it.c) + cs * .36, py(it.r) - cs * .02, time, it.o.id); // já dá para melhorar
      } else drawEnemy(it.e, time);
    }
    for (const e of g.enemies) if (e.fly) drawEnemy(e, time);

    drawClima(time);
    if (desafio && cfg.mode === 'infinito' && desafio.seed === cfg.seed) { // alvo do desafio no canto
      const bate = g.score > desafio.score, txt = bate ? `⚔️ ${desafio.nome}: batido!` : `⚔️ ${desafio.nome} ${fmt(desafio.score)}`;
      ctx.font = `${Math.round(cs * .3)}px "Lilita One", Impact, sans-serif`; ctx.textAlign = 'left'; ctx.lineWidth = 3; ctx.strokeStyle = '#2a1a12';
      ctx.fillStyle = bate ? '#9be07a' : '#ffd36b'; ctx.strokeText(txt, cs * .15, cs * .42); ctx.fillText(txt, cs * .15, cs * .42);
      if (bate && !g._bateu) { g._bateu = true; toast(`Bateste os ${fmt(desafio.score)} pontos de ${desafio.nome}!`, 3500, { kind: 'bom', icon: 'estrela' }); SFX.perfeita(); }
    }
    if (mira) { // alvo do poder do herói
      const R = (g.heroi === 'alice' ? 1.9 : 1.35) * cs, m = miraPos || { x: 4, y: 6 }, X = px(m.x), Y = py(m.y);
      ctx.save(); ctx.strokeStyle = '#ffd36b'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]); ctx.lineDashOffset = -time / 40;
      ctx.beginPath(); ctx.arc(X, Y, R, 0, 7); ctx.stroke(); ctx.restore();
      ctx.font = `${Math.round(cs * .38)}px "Lilita One", Impact, sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#2a1a12'; ctx.fillStyle = '#ffd36b';
      const txt = 'Toca para lançar'; ctx.strokeText(txt, COLS * cs / 2, cs * 1.5); ctx.fillText(txt, COLS * cs / 2, cs * 1.5);
    }
    // barra de vida do chefe no topo do mapa
    const chefe = g.enemies.find(e => e.boss);
    if (chefe) {
      const w = cs * 6.4, h = Math.max(8, cs * .22), bx = (COLS * cs - w) / 2, by = cs * .55;
      ctx.font = `${Math.round(cs * .34)}px "Lilita One", Impact, sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#2a1a12'; ctx.fillStyle = '#ffd36b';
      const nm = U.ENEMIES[chefe.type].n; ctx.strokeText(nm, COLS * cs / 2, by - cs * .08); ctx.fillText(nm, COLS * cs / 2, by - cs * .08);
      ctx.fillStyle = '#2a1a12'; roundRect(bx - 2, by - 2, w + 4, h + 4, h / 2 + 2); ctx.fill();
      ctx.fillStyle = '#e5482d'; roundRect(bx, by, Math.max(h, w * chefe.hp / chefe.maxhp), h, h / 2); ctx.fill();
    }
    // projéteis
    for (const p of g.projs) {
      if (p.delay > 0) continue;
      const lv = p.lv || 0, gold = lv >= 2 || p.spec;
      if (p.k === 'rede') {
        const tot = Math.hypot(p.tx - p.sx, p.ty - p.sy) || 1, rem = Math.hypot(p.tx - p.x, p.ty - p.y);
        const k = 1 - Math.min(1, rem / tot), lift = Math.sin(k * Math.PI) * cs * .7;
        const S = cs * (.35 + k * (p.area ? p.area * .9 : .4));
        ctx.save(); ctx.translate(px(p.x), py(p.y) - lift); ctx.rotate(performance.now() / 150);
        spr('rede', -S / 2, -S / 2, S); ctx.restore();
        continue;
      }
      if (p.k === 'pedra' || p.k === 'pedrinha') {
        const tot = Math.hypot(p.tx - p.sx, p.ty - p.sy) || 1, rem = Math.hypot(p.tx - p.x, p.ty - p.y);
        const k = 1 - Math.min(1, rem / tot), lift = Math.sin(k * Math.PI) * cs * (p.lasca ? .35 : p.k === 'pedra' ? .9 : .4);
        const S = cs * (p.size || (p.lasca ? .28 : p.k === 'pedra' ? .55 + lv * .12 : .35));
        // sombra no chão
        ctx.fillStyle = 'rgba(42,26,18,.18)'; ctx.beginPath(); ctx.ellipse(px(p.x), py(p.y) + cs * .1, S * .4, S * .18, 0, 0, 7); ctx.fill();
        if (gold && !p.lasca) { ctx.save(); ctx.shadowColor = p.stun ? '#ffe066' : '#ffb02e'; ctx.shadowBlur = cs * .35; spr('pedrinha', px(p.x) - S / 2, py(p.y) - S / 2 - lift, S); ctx.restore(); }
        else spr('pedrinha', px(p.x) - S / 2, py(p.y) - S / 2 - lift, S);
      } else {
        const id = p.k === 'flecha' ? 'flecha' : p.burn ? 'lanca-fogo' : 'lanca';
        const big = p.spec === 'certeira';
        const S = cs * (big ? 1.05 : .62 + lv * .1);
        const ang = p.straight ? Math.atan2(p.vy, p.vx) : p.ang;
        // rasto
        if (lv >= 1 || p.burn || p.straight) {
          const L = cs * (p.straight ? 1.1 : .6), c0 = p.burn ? '255,106,26' : big ? '229,72,45' : gold ? '255,176,46' : '243,233,214';
          const x0 = px(p.x), y0 = py(p.y), x1 = x0 - Math.cos(ang) * L, y1 = y0 - Math.sin(ang) * L;
          const gr = ctx.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, `rgba(${c0},.75)`); gr.addColorStop(1, `rgba(${c0},0)`);
          ctx.strokeStyle = gr; ctx.lineWidth = cs * (big ? .16 : p.straight ? .12 : .07); ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
        }
        ctx.save(); ctx.translate(px(p.x), py(p.y)); ctx.rotate(ang + Math.PI / 4 * (id === 'flecha' ? 1 : .8));
        if (gold || big) { ctx.shadowColor = big ? '#e5482d' : p.burn ? '#ff6a1a' : '#ffb02e'; ctx.shadowBlur = cs * .3; }
        spr(id, -S / 2, -S / 2, S); ctx.restore();
      }
    }
    // efeitos
    for (const f of g.fx) {
      const k = f.t / f.life;
      if (f.k === 'pum') { ctx.strokeStyle = `rgba(90,70,50,${1 - k})`; ctx.lineWidth = cs * .12 * (1 - k); ctx.beginPath(); ctx.arc(px(f.x), py(f.y), f.r * cs * (.4 + k * .6), 0, 7); ctx.stroke(); }
      if (f.k === 'evolui') {
        const x = px(f.x), y = py(f.y) - cs * .3;
        ctx.save(); ctx.globalAlpha = 1 - k;
        ctx.strokeStyle = '#ffb02e'; ctx.lineWidth = cs * .14 * (1 - k) + 1; ctx.shadowColor = '#ffb02e'; ctx.shadowBlur = cs * .4;
        ctx.beginPath(); ctx.arc(x, y, cs * (.3 + k * 1.1), 0, 7); ctx.stroke();
        // coluna de luz
        const gr = ctx.createLinearGradient(0, y + cs * .5, 0, y - cs * 2); gr.addColorStop(0, 'rgba(255,211,107,.6)'); gr.addColorStop(1, 'rgba(255,211,107,0)');
        ctx.fillStyle = gr; ctx.fillRect(x - cs * .35 * (1 - k * .5), y - cs * 2, cs * .7 * (1 - k * .5), cs * 2.5);
        ctx.restore();
        for (let j = 0; j < 6 + (f.lv || 0) * 2; j++) { const a = j * 2.4 + f.x, d = cs * (.3 + k * 1.2); spr('estrela', x + Math.cos(a) * d - cs * .12, y + Math.sin(a) * d * .7 - k * cs * .6 - cs * .12, cs * .24 * (1 - k * .6), false, 1 - k); }
      }
      if (f.k === 'labareda') {
        const R = f.r * cs * (.3 + k * .75);
        const gr = ctx.createRadialGradient(px(f.x), py(f.y), R * .5, px(f.x), py(f.y), R);
        gr.addColorStop(0, 'rgba(255,176,46,0)'); gr.addColorStop(.75, `rgba(255,122,26,${.5 * (1 - k)})`); gr.addColorStop(1, `rgba(229,72,45,${.8 * (1 - k)})`);
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(px(f.x), py(f.y), R, 0, 7); ctx.fill();
        for (let j = 0; j < (f.big ? 14 : 9); j++) { const a = j / (f.big ? 14 : 9) * Math.PI * 2; spr('chama', px(f.x) + Math.cos(a) * R - cs * .15, py(f.y) + Math.sin(a) * R - cs * .25, cs * .3, false, 1 - k); }
      }
      if (f.k === 'onda') {
        ctx.strokeStyle = `rgba(255,224,102,${1 - k})`; ctx.lineWidth = cs * .16 * (1 - k) + 1;
        ctx.beginPath(); ctx.ellipse(px(f.x), py(f.y), f.r * cs * (.3 + k), f.r * cs * (.3 + k) * .55, 0, 0, 7); ctx.stroke();
        ctx.strokeStyle = `rgba(90,70,50,${1 - k})`; ctx.lineWidth = cs * .08 * (1 - k);
        ctx.beginPath(); ctx.ellipse(px(f.x), py(f.y), f.r * cs * (.15 + k * .7), f.r * cs * (.15 + k * .7) * .55, 0, 0, 7); ctx.stroke();
      }
      if (f.k === 'snap') {
        ctx.strokeStyle = `rgba(90,58,26,${1 - k})`; ctx.lineWidth = cs * .1 * (1 - k) + 1;
        ctx.beginPath(); ctx.ellipse(px(f.x), py(f.y) + cs * .1, f.r * cs * (1 + k), f.r * cs * (.5 + k * .5), 0, 0, 7); ctx.stroke();
        if (k < .6) { ctx.font = `${Math.round(cs * .34)}px "Lilita One", Impact, sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#2a1a12'; ctx.fillStyle = '#f3e9d6';
          ctx.strokeText('Clac!', px(f.x), py(f.y) - cs * .45 - k * cs * .4); ctx.fillText('Clac!', px(f.x), py(f.y) - cs * .45 - k * cs * .4); }
      }
      if (f.k === 'raio') { // relâmpago em zigue-zague desde o céu
        const X = px(f.x), Y = py(f.y), a = 1 - k;
        ctx.save(); ctx.strokeStyle = `rgba(255,250,200,${a})`; ctx.shadowColor = '#fff6a0'; ctx.shadowBlur = cs * .5; ctx.lineWidth = cs * .12 * a + 1;
        ctx.beginPath(); ctx.moveTo(X + cs * .4, 0); let yy = 0, xx = X + cs * .4;
        for (let q = 1; q <= 6; q++) { yy = Y * q / 6; xx = X + (q < 6 ? ((q * 7919 + f.x * 31) % 9 - 4) * cs * .12 : 0); ctx.lineTo(xx, yy); }
        ctx.stroke(); ctx.restore();
        ctx.fillStyle = `rgba(255,240,150,${.5 * a})`; ctx.beginPath(); ctx.arc(X, Y, cs * .95 * (1 + k * .4), 0, 7); ctx.fill();
        if (k < .25) { ctx.fillStyle = `rgba(255,255,255,${.35 * (1 - k * 4)})`; ctx.fillRect(0, 0, COLS * cs, ROWS * cs); }
      }
      if (f.k === 'redefx') {
        ctx.strokeStyle = `rgba(122,90,50,${1 - k})`; ctx.lineWidth = 2; ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.arc(px(f.x), py(f.y), f.r * cs * (.8 + k * .3), 0, 7); ctx.stroke(); ctx.setLineDash([]);
      }
      if (f.k === 'grito') { ctx.strokeStyle = `rgba(255,176,46,${1 - k})`; ctx.lineWidth = cs * .2 * (1 - k) + 2; ctx.beginPath(); ctx.arc(px(4), py(12.9), cs * (1 + k * 5), Math.PI, 2 * Math.PI); ctx.stroke(); }
    }
    drawHeroes(time);
    // textos a flutuar
    ctx.textAlign = 'center'; ctx.font = `${Math.round(cs * .42)}px "Lilita One", Impact, sans-serif`; ctx.lineJoin = 'round';
    for (const f of floats) {
      const k = f.t / f.life; ctx.globalAlpha = 1 - k * k;
      ctx.lineWidth = 4; ctx.strokeStyle = '#2a1a12'; ctx.fillStyle = f.col;
      ctx.font = `${Math.round(cs * (f.small ? .32 : f.big ? .55 : .42))}px "Lilita One", Impact, sans-serif`;
      ctx.strokeText(f.txt, px(f.x), py(f.y) - cs * .6 - k * cs * .8); ctx.fillText(f.txt, px(f.x), py(f.y) - cs * .6 - k * cs * .8);
    }
    ctx.globalAlpha = 1;
  }
  function drawArrow(ax, ay, time, id) {
    ay += Math.sin(time / 180 + id) * cs * .05; const w = cs * .13;
    ctx.fillStyle = '#3fae5a'; ctx.strokeStyle = '#2a1a12'; ctx.lineWidth = 1.6; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(ax, ay - w * 1.3); ctx.lineTo(ax + w * 1.1, ay); ctx.lineTo(ax + w * .45, ay); ctx.lineTo(ax + w * .45, ay + w * 1.1);
    ctx.lineTo(ax - w * .45, ay + w * 1.1); ctx.lineTo(ax - w * .45, ay); ctx.lineTo(ax - w * 1.1, ay); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  function canImprove(t) {
    if (!U.TOWERS[t.type] || t.type === 'estacas') return false;
    const c = U.upgradeCost(g, t);
    if (c != null) return g.bones >= c;
    const d = U.TOWERS[t.type];
    return g.cfg.specs && t.lv === d.lv.length - 1 && !t.spec && d.specs.length > 0 && d.specs.some(sp => g.bones >= sp.c);
  }
  let pvCache = { k: null, v: null };
  function previewFor(c, r) {
    const k = c + ',' + r + ',' + buildType + ',' + g.bones;
    if (pvCache.k === k && pvCache.f === g.fields) return pvCache.v;
    pvCache = { k, f: g.fields, v: U.previewPath(g, c, r, buildType) };
    return pvCache.v;
  }
  function roundRect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

  /* ---------- o Francisco e a Alice na caverna ----------
     Francisco: respira devagar e dá uma pancada ao atirar. Alice: saltita e roda a pedra antes de atirar.
     Festa ao subir de nível: o Francisco come uma perna de carne e a Alice dança. Só aparece o herói escolhido. */
  const heroAnim = { throwT: -9, lastCd: 0, festa: -99 };
  function festejar() { heroAnim.festa = performance.now() / 1000; SFX.festa(); }
  function drawHeroes(time) {
    const t = time / 1000;
    if (g.ugo.cd > heroAnim.lastCd + .05) heroAnim.throwT = t; // acabou de atirar
    heroAnim.lastCd = g.ugo.cd;
    const u = COLS * cs / 360, uy = (CAVE * cs + 2) / 68, base = ROWS * cs - 2;
    const festa = t - heroAnim.festa < 3.6 ? t - heroAnim.festa : -1;
    drawHero(g.heroi, 117 * u, base + 57.8 * uy, 62 * u, t, true, festa); // só o herói escolhido fica no jogo
  }
  function drawHero(id, fx, fy, S, t, active, festa) {
    let rot = 0, dy = 0, sx = 1, sy = 1, flip = false;
    const thr = active ? t - heroAnim.throwT : 9;
    if (festa >= 0 && id === 'alice') { // dança: balança, salta e vira-se ao ritmo
      rot = Math.sin(festa * 9) * .3; dy = Math.abs(Math.sin(festa * 9)) * S * .16; flip = Math.floor(festa * 2.6) % 2 === 1;
    } else if (festa >= 0) { // come: mastiga com a carne na boca
      sy = 1 + Math.sin(festa * 20) * .035; sx = 1 - Math.sin(festa * 20) * .02; rot = -.06;
    } else if (id === 'hugo') {
      sy = 1 + Math.sin(t * 2.2) * .02;
      if (thr < .35) rot = Math.sin(thr / .35 * Math.PI) * .32; // pancada com a moca
    } else {
      dy = Math.abs(Math.sin(t * 3.2)) * S * .035;
      if (thr < .3) dy += Math.sin(thr / .3 * Math.PI) * S * .12; // salto ao lançar
    }
    ctx.save();
    ctx.translate(fx, fy - dy); ctx.rotate(rot); ctx.scale(flip ? -sx : sx, sy);
    spr(HERO_SPR[id], -S * .5, -S * .9, S);
    if (id === 'alice' && festa < 0) { // a pedra a rodar
      const cx = S * .27, cy = -S * .78, a = t * (active ? 16 : 7);
      ctx.strokeStyle = 'rgba(255,250,235,.7)'; ctx.lineWidth = Math.max(1.2, S * .025);
      ctx.beginPath(); ctx.arc(cx, cy, S * .11, a, a + 2.2); ctx.stroke();
    }
    ctx.restore();
    if (festa >= 0 && id === 'hugo') { // a perna de carne vai e vem até à boca, com migalhas
      const k = (Math.sin(festa * 6) + 1) / 2;
      spr('carne', fx + S * (.12 - .1 * k), fy - S * (.62 + .04 * k), S * .36);
      if (k > .8) { ctx.fillStyle = '#c0703a'; for (let q = 0; q < 3; q++) { ctx.beginPath(); ctx.arc(fx + S * (.05 + q * .06), fy - S * (.42 - ((festa * 3 + q * .3) % 1) * .25), S * .025, 0, 7); ctx.fill(); } }
      if (festa < 2.6) { ctx.font = `${Math.round(S * .2)}px "Lilita One", sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#2a1a12'; ctx.fillStyle = '#ffb02e';
        const ty = fy - S * (1.05 + festa * .08); ctx.strokeText('Nham!', fx, ty); ctx.fillText('Nham!', fx, ty); }
    }
    if (festa >= 0 && id === 'alice') { // notas de música a subir
      ctx.font = `${Math.round(S * .24)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillStyle = '#ffe9a8'; ctx.strokeStyle = '#2a1a12'; ctx.lineWidth = 2.5;
      for (let q = 0; q < 3; q++) { const ph = (festa * .9 + q / 3) % 1, nx = fx + Math.sin((festa + q) * 4) * S * .3, ny = fy - S * (.9 + ph * .7);
        ctx.globalAlpha = 1 - ph; ctx.strokeText(q % 2 ? '♫' : '♪', nx, ny); ctx.fillText(q % 2 ? '♫' : '♪', nx, ny); }
      ctx.globalAlpha = 1;
    }
  }

  function drawEnemy(e, time) {
    const E = U.ENEMIES[e.type];
    const S = cs * E.size * (e.fly ? 1.2 : 1.05);
    const bob = e.stun > 0 ? 0 : Math.sin(time / 90 + e.id) * cs * .03;
    const x0 = px(e.x), y = py(e.y);
    let top = e.fly ? y - S * .62 + bob * 2 : y + cs * .32 - S * .86 + bob;
    let x = x0;
    if (e.biting > 0) { const k = Math.sin(e.biting / .2 * Math.PI), dx = e.bx - e.x, dy = e.by - e.y, L = Math.hypot(dx, dy) || 1; x += dx / L * cs * .22 * k; top += dy / L * cs * .22 * k; }
    if (e.jumping) top -= cs * (e.boss ? .6 : .45);
    if (e.boss) { // chefe: brilho vermelho no chão
      const pul = .5 + .5 * Math.sin(time / 200 + e.id);
      ctx.fillStyle = `rgba(229,72,45,${.18 + pul * .14})`; ctx.beginPath(); ctx.ellipse(x0, (e.fly ? y + cs * .5 : y + cs * .3), S * .55, S * .2, 0, 0, 7); ctx.fill();
    }
    const sid = E.spr || e.type;
    spr(sid, x - S / 2, top, S, e.dir < 0);
    if (e.hit > 0) { ctx.globalAlpha = .35; spr(sid, x - S / 2, top, S, e.dir < 0); ctx.globalAlpha = 1; }
    if (e.boss) { const W = S * .42; spr('coroa', x - W / 2 + e.dir * S * .12, top - W * .35 + Math.sin(time / 300) * cs * .03, W); }
    if (e.charging) { // investida: pó e olhos vermelhos
      for (let q = 0; q < 3; q++) { const ph = (time / 300 + q / 3) % 1; ctx.fillStyle = `rgba(180,150,110,${.6 * (1 - ph)})`;
        ctx.beginPath(); ctx.arc(x - e.dir * (S * .35 + ph * cs * .5), y + cs * .25 - ph * cs * .2, cs * (.1 + ph * .12), 0, 7); ctx.fill(); }
      ctx.save(); ctx.globalCompositeOperation = 'source-atop'; ctx.restore();
    }
    if (e.armored) { // couraça: placa de pedra cinzenta
      ctx.fillStyle = '#9a9488'; ctx.strokeStyle = '#2a1a12'; ctx.lineWidth = Math.max(1.5, cs * .04);
      const ax = x - e.dir * S * .05, ay = top + S * .5;
      ctx.beginPath(); ctx.moveTo(ax - S * .2, ay - S * .12); ctx.lineTo(ax + S * .2, ay - S * .12); ctx.lineTo(ax + S * .16, ay + S * .1); ctx.lineTo(ax, ay + S * .17); ctx.lineTo(ax - S * .16, ay + S * .1); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    if (e.spd > U.ENEMIES[e.type].spd * 1.2 && !e.stun) { // pressa: riscos de velocidade
      ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = Math.max(1.5, cs * .045); ctx.beginPath();
      for (let q = 0; q < 3; q++) { const yy = top + S * (.4 + q * .15), xx = x - e.dir * S * .45; ctx.moveTo(xx, yy); ctx.lineTo(xx - e.dir * cs * .3, yy); }
      ctx.stroke();
    }
    if (e.wander) { ctx.font = `${Math.round(cs * .3)}px "Lilita One", Impact, sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#2a1a12'; ctx.fillStyle = '#ffd36b';
      const qy = top - cs * .05 + Math.sin(time / 250 + e.id) * cs * .05; ctx.strokeText('?', x + S * .3, qy); ctx.fillText('?', x + S * .3, qy); }
    if (e.netT > 0) spr('rede', x - S * .4, top + S * .25, S * .8, false, .8);
    if (e.burn > 0) spr('chama', x - cs * .1, top + S * .2, cs * .35);
    if (e.stun > 0) { ctx.fillStyle = '#ffb02e'; for (let k = 0; k < 3; k++) { const a = time / 200 + k * 2.1; ctx.beginPath(); ctx.arc(x + Math.cos(a) * cs * .25, top + S * .1 + Math.sin(a) * cs * .08, cs * .06, 0, 7); ctx.fill(); } }
    if (e.hp < e.maxhp) {
      const w = Math.max(cs * .65, S * .5), h = Math.max(4, cs * .1), bx = x - w / 2, by = top + S * .02 - h;
      ctx.fillStyle = '#2a1a12'; ctx.fillRect(bx - 1, by - 1, w + 2, h + 2);
      ctx.fillStyle = '#e5482d'; ctx.fillRect(bx, by, w * Math.max(0, e.hp / e.maxhp), h);
    }
  }

  /* ---------- eventos do jogo ---------- */
  function handleEvents() {
    let hud = false;
    for (const ev of g.events) {
      switch (ev.t) {
        case 'kill': missao('kills', 1); missao('kill_' + ev.type, 1); SFX.kill(); floats.push({ txt: '+' + ev.bones, x: ev.x, y: ev.y, t: 0, life: .9, col: '#f3e9d6' }); hud = true; break;
        case 'steal': SFX.steal(); floats.push({ txt: ev.lives ? (ev.lives === 1 ? 'Última vida!' : U.ENEMIES[ev.type].boss ? '−2 vidas' : '−1 vida') : 'A caverna caiu!', x: 4, y: 12.2, t: 0, life: 1.4, col: '#ff6a4a', big: true }); hurt = 1; hud = true; navigator.vibrate && navigator.vibrate(120); break;
        case 'shot': SFX.shot(); break;
        case 'wave': {
          if (!isFinite(g.total)) missao('onda', ev.n, true);
          const tr = g.waves[ev.n - 1] && g.waves[ev.n - 1].traco;
          if (tr) SFX.traco[tr](); else SFX.wave();
          if (tr) toast(`Ataque ${ev.n}: ${U.TRACOS[tr].n}! ${U.TRACOS[tr].curta}`, 4000, { kind: 'erro' });
          else if (!g.events.some(e => e.t === 'level')) toast('Ataque ' + ev.n + ' a caminho!', 1500, { kind: 'bom' });
          const w = g.waves[ev.n - 1];
          if (w && w.spawns.some(s => s.wander) && !save.dicaErrante) { save.dicaErrante = true; persist(); later(tr ? 4200 : 1700, () => toast('Animais com ? andam ao calhas, saem do caminho e mordem as defesas!', 5000, { kind: 'erro' })); }
          hud = true; break;
        }
        case 'waveDone':
          if (ev.perfect) missao('perfeitas', 1); persist();
          floats.push({ txt: 'Ataque ' + ev.n + ' +' + ev.bonus, x: 4, y: 6, t: 0, life: 1.6, col: '#ffb02e' });
          if (ev.lab) floats.push({ txt: 'Labirinto +' + ev.lab, x: 4, y: 5, t: 0, life: 1.8, col: '#9be07a' });
          if (ev.perfect) { floats.push({ txt: (ev.streak > 1 ? 'Perfeito ×' + ev.streak : 'Ataque perfeito!') + ' +' + ev.perfect, x: 4, y: 7, t: 0, life: 1.9, col: '#9be07a', big: true }); SFX.perfeita(); }
          hud = true; break;
        case 'bonus': hud = true; break;
        case 'smash': floats.push({ txt: 'Crac!', x: ev.x, y: ev.y, t: 0, life: .8, col: '#f3e9d6' }); if (sel && !g.towers.includes(sel)) { sel = null; closeSheet(); } break;
        case 'grito': SFX.grito(); missao('grito', 1); break;
        case 'card': missao('cartas', 1); break;
        case 'clima': { const C = U.CLIMAS[ev.c]; later(g.pendingCards ? 400 : 2600, () => { if (!g || g.over) return; SFX.clima(ev.c); toast(`${C.i} ${C.n}! ${C.d}`, 6500, { kind: ev.c === 'sol' ? 'bom' : 'erro' }); }); hud = true; break; }
        case 'poder': SFX.poder(ev.heroi); missao('poder', 1); floats.push({ txt: U.HEROIS[ev.heroi].poder.n + '!', x: ev.x, y: ev.y - 1, t: 0, life: 1.3, col: '#ffd36b', big: true }); break;
        case 'raio': SFX.trovao(); navigator.vibrate && navigator.vibrate(40); break;
        case 'chefe': SFX.chefe(); toast(`Chefe ${U.ENEMIES[ev.type].n}: ${CHEFE_CURTA[ev.type]}!`, 5000, { kind: 'erro', icon: ev.type }); hurt = .6; navigator.vibrate && navigator.vibrate([80, 60, 80]); break;
        case 'chama': SFX.chama(); floats.push({ txt: ev.type === 'maeursa' ? 'Crias!' : 'Corvos!', x: ev.x, y: ev.y - .6, t: 0, life: 1.2, col: '#ff8a6a', big: true }); break;
        case 'chefeMorto': SFX.chefeMorto(); festejar(); if (!isFinite(g.total)) missao('chefes', 1);
          floats.push({ txt: 'Chefe derrotado!', x: 4, y: 5, t: 0, life: 2.2, col: '#ffd36b', big: true }); toast(U.ENEMIES[ev.type].n + ' derrotado!', 3000, { kind: 'bom', icon: ev.type }); break;
        case 'build': {
          missao('build_' + ev.type, 1);
          const n = g.towers.filter(t => t.type === ev.type).length, tipos = new Set(g.towers.filter(t => t.type !== 'estacas').map(t => t.type)).size;
          if (ev.type !== 'estacas' && n === 1 && tipos > 1) { const v = U.variedade(g); later(250, () => toast(`Tribo variada: ${tipos} tipos de defesa, +${Math.round(v * 100)}% de dano para todas!`, 3200, { kind: 'bom', icon: ev.type })); }
          break;
        }
        case 'tink': floats.push({ txt: 'Tink!', x: ev.x, y: ev.y - .5, t: 0, life: .6, col: '#cfc8bd', small: true }); break;
        case 'bite': SFX.morde(); break;
        case 'broken': {
          SFX.partir(); hud = true; navigator.vibrate && navigator.vibrate(60);
          floats.push({ txt: 'Partiu!', x: ev.c, y: ev.r - .3, t: 0, life: 1.3, col: '#ff6a4a', big: true });
          if (!g._avisoPartida) { g._avisoPartida = true; toast(U.TOWERS[ev.type].n + ' partiu-se! Toca nela ou em Reparar', 4500, { kind: 'erro' }); }
          if (sel && sel.c === ev.c && sel.r === ev.r && !$('#ficha').hidden) openSheet(sel);
          break;
        }
        case 'repair': missao('reparar', ev.all || 1); SFX.reparar(); hud = true; if (ev.all) floats.push({ txt: ev.all === 1 ? 'Reparada!' : ev.all + ' reparadas!', x: 4, y: 11.6, t: 0, life: 1.2, col: '#9be07a', big: true });
          else floats.push({ txt: 'Reparada!', x: ev.c, y: ev.r - .3, t: 0, life: 1.1, col: '#9be07a' }); break;
        case 'restauro': {
          SFX.perfeita(); SFX.reparar(); hud = true; navigator.vibrate && navigator.vibrate([40, 40, 40]);
          const o = [ev.n ? (ev.n === 1 ? '1 defesa reparada' : ev.n + ' defesas reparadas') : '', ev.vidas ? (ev.vidas === 1 ? '+1 vida' : '+' + ev.vidas + ' vidas') : ''].filter(Boolean).join(', ');
          floats.push({ txt: 'Tudo recuperado!', x: 4, y: 8.5, t: 0, life: 2.2, col: '#9be07a', big: true });
          later(ev.por === 'nivel' ? 5800 : 0, () => { if (g && !g.over) toast(`${ev.por === 'nivel' ? 'Prémio de nível' : 'Sorte! A xamã passou por cá'}: tudo recuperado (${o}).`, 4500, { kind: 'bom', icon: 'xama' }); });
          if (sel && !$('#ficha').hidden) openSheet(sel);
          break;
        }
        case 'upgrade': missao('melhorar', 1); SFX.upgrade(); if (ev.txt) floats.push({ txt: ev.txt, x: ev.c, y: ev.r, t: 0, life: 1.3, col: '#ffb02e' }); break;
        case 'level': {
          const u = ev.unlocks, novo = [...u.towers.map(t => U.TOWERS[t].n), ...u.enemies.map(e => U.ENEMIES[e].n), ...u.perks];
          toast(`Nível ${ev.L}! ${novo.length ? 'Novo: ' + novo.join(', ') + '. ' : ''}+${ev.bonus} ossos${ev.life ? ', +1 vida' : ''}, até ${g.rules.maxTowers} defesas.`, 5500,
            { kind: 'bom', icon: u.towers[0] || u.enemies[0] || 'estrela' });
          missao('nivel', ev.L, true);
          if (ev.cards && g.pendingCards) showCards(ev.L, ev.cards);
          festejar(); floats.push({ txt: 'Nível ' + ev.L + '!', x: 4, y: 3.5, t: 0, life: 1.8, col: '#ffb02e', big: true }); hud = true; break;
        }
        case 'win': SFX.win(); festejar(); break;
        case 'lose': SFX.lose(); break;
      }
    }
    g.events.length = 0;
    if (hud) refreshHud(true);
  }

  /* ---------- fim ---------- */
  function endGame() {
    if (cfg.mode === 'infinito' && save.pendente && save.pendente.pontos <= g.score) delete save.pendente;
    const code = cfg.code, label = modeLabel(cfg);
    const prev = save.best[code];
    historico(label, g.score, cfg.mode === 'infinito' ? g.wave : 0);
    const isRecord = !prev || g.score > prev.score;
    if (isRecord) save.best[code] = { score: g.score, stars: Math.max(g.stars, prev ? prev.stars : 0), label, at: Date.now() };
    else if (g.stars > prev.stars) prev.stars = g.stars;
    if (cfg.mode === 'dia') {
      const t = todayKey();
      if (cfg.key === t && save.lastDay !== t) {
        const y = U.dayKey(new Date(Date.now() - 864e5));
        save.streak = save.lastDay === y ? save.streak + 1 : 1; save.lastDay = t;
      }
      if (!save.days.includes(cfg.key)) save.days.push(cfg.key);
    }
    const inf = cfg.mode === 'infinito';
    if (inf && isRecord) save.best[code].onda = g.wave;
    const lvl = cfg.mode === 'nivel';
    if (lvl && g.won) {
      save.levels[cfg.level] = Math.max(save.levels[cfg.level] || 0, g.stars);
      if (cfg.level < U.LEVELS) (save.snap = save.snap || {})[cfg.level + 1] = U.makeCarry(g); // o cenário continua no nível seguinte
    }
    const dentes = U.dentesGanhos(g); save.dentes += dentes;
    persist();
    $('#f-dentes').innerHTML = `<span>${DENTE} +${dentes} dentes de mamute</span>` + (podeMelhorar() ? '<small>Já podes comprar uma melhoria no menu!</small>' : '');
    $('#f-modo').textContent = label;
    $('#f-estrelas').innerHTML = starsDark(g.stars);
    $('#f-titulo').textContent = g.won ? (lvl ? 'Nível ' + cfg.level + ' completo!' : 'A caverna resistiu!') : 'Passaram 3 animais no ataque ' + g.wave;
    $('#f-numeros').innerHTML = `<div><b>${g.won ? g.total : Math.max(0, g.wave - 1)}/${g.total}</b><span>ataques</span></div><div><b>${g.lives}/${g.maxLives}</b><span>vidas</span></div><div><b>${fmt(g.score)}</b><span>pontos</span></div>`;
    $('#f-rot-ondas').textContent = 'Os teus ' + g.total + ' ataques';
    const seguinte = lvl && g.won && cfg.level < U.LEVELS;
    $('#b-seguinte').hidden = !seguinte;
    $('#b-seguinte').onclick = () => start(U.levelConfig(cfg.level + 1));
    $('#b-copiar').hidden = !g.won && lvl;
    $('#b-copiar').className = 'btn ' + (seguinte ? 'contorno' : 'fogo grande');
    $('#b-denovo').textContent = g.won ? 'Jogar outra vez' : 'Tentar outra vez';
    $('#b-denovo').className = 'btn ' + (!g.won ? 'fogo' : 'contorno');
    $('#f-ondas').innerHTML = U.resultSquares(g).map(k => `<i class="${k}"></i>`).join('');
    const fr = friendTarget;
    $('#f-recorde').textContent = fr && fr.code === code ? (g.score > fr.score ? `Bateste os ${fmt(fr.score)} pontos do teu amigo!` : `O teu amigo fez ${fmt(fr.score)}. Tenta outra vez!`)
      : isRecord && prev ? 'Novo recorde!' : prev ? 'O teu recorde: ' + fmt(prev.score) : '';
    $('#b-partilhar').hidden = !navigator.share;
    // desafio: resultado contra o amigo e botão para desafiar
    const vsAmigo = inf && desafio && desafio.seed === cfg.seed ? desafio : null;
    $('#f-amigo').hidden = !vsAmigo;
    if (vsAmigo) {
      const ganhou = g.score > vsAmigo.score;
      $('#f-amigo').textContent = ganhou ? `⚔️ Bateste ${vsAmigo.nome} por ${fmt(g.score - vsAmigo.score)} pontos!` : `⚔️ Faltaram ${fmt(vsAmigo.score - g.score + 1)} pontos para bater ${vsAmigo.nome}.`;
      $('#f-amigo').classList.toggle('ganhou', ganhou);
      if (ganhou) festejar();
    }
    $('#b-desafiar').hidden = !inf;
    $('#b-desafiar').textContent = vsAmigo ? (g.score > vsAmigo.score ? `Desafiar ${vsAmigo.nome} de volta` : 'Desafiar outro amigo') : 'Desafiar um amigo';
    $('#f-link').hidden = true;
    if (inf) try { history.replaceState(null, '', '#' + codigoDesafio()); } catch (e) { }
    $('#f-top').hidden = !inf;
    $('#f-estrelas').hidden = inf;
    if (inf) {
      $('#f-titulo').textContent = 'Chegaste ao ataque ' + g.wave + '!';
      $('#f-numeros').innerHTML = `<div><b>${g.wave}</b><span>ataque</span></div><div><b>${g.cfg.level}</b><span>nível</span></div><div><b>${fmt(g.score)}</b><span>pontos</span></div>`;
      $('#f-rot-ondas').textContent = 'Os teus últimos ataques';
      $('#b-copiar').className = 'btn contorno'; $('#b-denovo').className = 'btn fogo'; $('#b-denovo').textContent = 'Jogar outra vez';
      $('#f-top').innerHTML = '<li class="vazio">A guardar no top 10…</li>';
      const eu = meuNome() || 'Caçador', fim = g;
      $('#b-fim-conta').hidden = true;
      enviarResultado(eu, fim, isRecord, prev);
    }
    $('#d-fim').hidden = false;
  }
  // envia o resultado para o top 10; sem conta, oferece entrar e enviar depois
  function enviarResultado(eu, fim, isRecord, prev) {
      Placar.enviar({ nome: eu, heroi: fim.heroi, pontos: fim.score, onda: fim.wave, nivel: fim.cfg.level }).then(r => {
        if (r.partilhado && fim.score > (save.recEnviado | 0) && Placar.partilhado()) { save.recEnviado = fim.score; persist(); }
        if (g !== fim) return;
        $('#f-top').innerHTML = topHtml(r.top, eu);
        const pos = r.top.findIndex(x => Placar.mesmo(x.nome, eu) && x.pontos === fim.score) + 1;
        $('#f-recorde').textContent = pos ? `Ficaste em ${pos}.º lugar no top 10 ${Placar.fonte()}!` : isRecord && prev ? 'Novo recorde pessoal!' : prev ? 'O teu recorde: ' + fmt(prev.score) : '';
        if (r.semConta) {
          $('#f-recorde').textContent = 'Sem conta, o resultado fica só neste dispositivo. Entra para ele contar no top 10 de todos.';
          const bt = $('#b-fim-conta'); bt.hidden = false;
          bt.onclick = () => abrirConta(Conta.dentro() ? 'conta' : 'entrar', () => {
            if (g !== fim) return;
            bt.hidden = true; $('#f-top').innerHTML = '<li class="vazio">A guardar no top 10…</li>';
            enviarResultado(meuNome(), fim, isRecord, prev);
          });
        }
        else if (r.ocupado) $('#f-recorde').textContent += ` (o nome “${eu}” já é de outro jogador: o resultado ficou só neste dispositivo)`;
        else if (!r.partilhado) $('#f-recorde').textContent += ' (o resultado ficou só neste dispositivo' + (Conta.ativa && Conta.falha() ? ': ' + Conta.falha() : '') + ')';
      });
  }
  function modeLabel(c) {
    if (c.mode === 'dia') return 'Desafio do dia #' + c.num;
    if (c.mode === 'desafio') return 'Desafio: ' + c.title;
    if (c.mode === 'nivel') return 'Aventura · Nível ' + c.level;
    if (c.mode === 'infinito') return 'Modo infinito';
    return 'Jogo livre';
  }
  function resultText() {
    const sq = U.resultSquares(g).map(k => ({ g: '🟩', y: '🟨', r: '🟥', x: '⬛' }[k]));
    return `Labregos · ${modeLabel(cfg)}${cfg.mode === 'dia' ? ': ' + cfg.title : ''}\n` +
      `${g.won ? 'A caverna resistiu' : (cfg.mode === 'infinito' ? 'Cheguei ao ataque ' : 'Caí no ataque ') + g.wave} · ${'❤️'.repeat(g.lives)}${'🖤'.repeat(g.maxLives - g.lives)} · ${fmt(g.score)} pts\n` +
      sq.join('') + '\nConsegues fazer melhor?' + (cfg.mode === 'nivel' || cfg.mode === 'infinito' ? linkFor('') : linkFor(cfg.code + '-p' + g.score));
  }
  $('#b-desafiar').onclick = async () => {
    const txt = textoDesafio();
    if (navigator.share) { try { await navigator.share({ text: txt }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    const ok = await copy(txt);
    const link = linkFor(codigoDesafio()).trim();
    $('#f-link').hidden = !link; $('#f-link').textContent = link;
    toastFim(ok ? 'Desafio copiado! Envia-o a um amigo (WhatsApp, mensagem…).' : 'Não foi possível copiar: copia o link abaixo.');
    if (!baseUrl()) $('#f-link').textContent = 'O código do desafio: #' + codigoDesafio();
  };
  $('#b-copiar').onclick = async () => { const ok = await copy(resultText()); toastFim(ok ? 'Copiado! Cola onde quiseres.' : 'Não foi possível copiar'); };
  $('#b-partilhar').onclick = () => shareText(resultText());
  $('#b-denovo').onclick = () => start(cfg);
  $('#b-menu').onclick = toMenu;
  function toastFim(t) { $('#f-recorde').textContent = t; }

  /* ---------- ciclo ---------- */
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (g) {
      if (!paused && !g.over) {
        const steps = speed * 2;
        for (let i = 0; i < steps && !g.over; i++) U.update(g, dt / 2);
        handleEvents();
        if (g.over) { refreshHud(true); setTimeout(endGame, 700); }
        else autoOnda(dt * speed);
      }
      for (const f of floats) f.t += dt;
      floats = floats.filter(f => f.t < f.life);
      if (flash) { flash.t -= dt; if (flash.t <= 0) flash = null; }
      if (hurt > 0) { hurt -= dt * 2.5; palco.classList.toggle('dor', hurt > 0); }
      refreshHud(false);
      render(now);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* ---------- ligações #d-AAAAMMDD, #c-id, #s-semente (+ -pPONTOS) ---------- */
  let friendTarget = null;
  function fromHash() {
    const h = decodeURIComponent(location.hash.slice(1));
    const mi = /^i-(\d+)-p(\d+)-o(\d+)-n([A-Za-z0-9]{1,14})$/.exec(h);
    if (mi) { // desafio de um amigo no modo infinito: fica à espera no menu, por cima do botão Jogar
      desafio = { seed: +mi[1], score: +mi[2], wave: +mi[3], nome: mi[4] };
      showView('v-infinito'); renderDesafio();
      if (!g) setTimeout(() => { const i = $('#i-nome'); if (i && !i.value) i.focus(); }, 300);
      return true;
    }
    const m = /^(d-\d{8}|c-[a-z]+|s-\d+)(?:-p(\d+))?$/.exec(h);
    if (!m) return false;
    let c = null;
    const code = m[1];
    if (code[0] === 'd') { const key = code.slice(2); if (key <= todayKey() && U.dayNumber(key) >= 1) c = U.dailyConfig(key); }
    else if (code[0] === 'c') c = U.challengeConfig(code.slice(2));
    else c = U.freeConfig(+code.slice(2));
    if (!c) return false;
    friendTarget = m[2] ? { code: c.code, score: +m[2] } : null;
    $('#i-modo').textContent = modeLabel(c);
    $('#i-titulo').textContent = c.title;
    $('#i-regras').innerHTML = c.ruleNames.map(n => `<span>${esc(n)}</span>`).join('');
    $('#i-texto').textContent = friendTarget ? `Um amigo fez ${fmt(friendTarget.score)} pontos neste mapa. Consegues bater?` : 'Mesmo mapa e mesmos ataques para toda a gente.';
    $('#d-intro').hidden = false;
    $('#b-i-jogar').onclick = () => start(c);
    $('#b-i-menu').onclick = () => { $('#d-intro').hidden = true; try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { } };
    return true;
  }

  showView('v-infinito');
  if (Conta.ativa) { if (!Conta.dentro()) abrirConta('entrar'); else Conta.confirmar().then(() => { if (!Conta.dentro()) abrirConta('entrar'); }); }
  fromHash();
  window.addEventListener('hashchange', () => { if (!g) fromHash(); });
})();
