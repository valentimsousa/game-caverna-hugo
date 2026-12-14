/* Caverna do Ugo — interface, desenho e ciclo do jogo */
(function () {
  'use strict';
  const U = window.UgoCore;
  const $ = s => document.querySelector(s);
  const COLS = U.COLS, ROWS = U.ROWS, CAVE = 1.7; // linhas extra para a caverna

  /* ---------- sprites ---------- */
  document.body.insertAdjacentHTML('afterbegin', window.UGO_SPRITES);
  const DEFS = window.UGO_SPRITES.slice(window.UGO_SPRITES.indexOf('<defs>') + 6, window.UGO_SPRITES.lastIndexOf('</defs>'));
  const IMG = {};
  const SPRITE_IDS = ['ugo', 'cacador', 'fogueira', 'bruto', 'arqueira', 'xama', 'estacas', 'lobo', 'javali', 'tigre', 'urso', 'abutre', 'mamute',
    'osso', 'carne', 'rocha', 'feto', 'cranio', 'lanca', 'lanca-fogo', 'pedrinha', 'flecha', 'chama', 'estrela'];
  function svgImage(markup, w, h, vb) {
    const s = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vb}"><defs>${DEFS}</defs>${markup}</svg>`;
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
    return img;
  }
  for (const id of SPRITE_IDS) IMG[id] = svgImage(`<use href="#${id}" width="100" height="100"/>`, 240, 240, '-10 -10 120 120');
  const ICON = (id, vb = '0 0 100 100') => `<svg viewBox="${vb}" overflow="visible" aria-hidden="true"><use href="#${id}"/></svg>`;
  const SMALL = new Set(['lanca', 'lanca-fogo', 'pedrinha', 'flecha', 'chama', 'estrela', 'cadeado']);
  const icon = id => ICON(id, SMALL.has(id) ? '0 0 40 40' : '0 0 100 100');

  // caverna (faixa de baixo), desenhada uma vez
  const CAVE_SVG = (() => {
    let s = `<defs><pattern id="rp" width="60" height="30" patternUnits="userSpaceOnUse"><rect width="60" height="30" fill="#8a7f70"/><path d="M0 10Q15 6 30 10T60 10M0 22Q15 18 30 22T60 22" fill="none" stroke="#756b5e" stroke-width="2"/></pattern>
      <radialGradient id="bc"><stop offset="0" stop-color="#ff8a2a" stop-opacity=".75"/><stop offset=".6" stop-color="#6a2a10" stop-opacity=".6"/><stop offset="1" stop-color="#1e1410" stop-opacity="0"/></radialGradient></defs>`;
    s += `<rect width="360" height="68" fill="url(#rp)"/>`;
    s += `<path d="M0 8L16 2L32 9L52 1L74 8L96 2L120 10L140 3L156 8L204 8L222 2L244 9L266 2L288 9L310 1L330 8L346 2L360 7V0H0Z" fill="#e4c084"/>`;
    s += `<path d="M0 8L16 2L32 9L52 1L74 8L96 2L120 10L140 3L156 8M204 8L222 2L244 9L266 2L288 9L310 1L330 8L346 2L360 7" fill="none" stroke="#2a1a12" stroke-width="2.5" stroke-linejoin="round"/>`;
    s += `<g fill="#a8432a" opacity=".55"><ellipse cx="24" cy="50" rx="6" ry="7"/><ellipse cx="18" cy="39" rx="2" ry="4.5"/><ellipse cx="22.5" cy="36" rx="2" ry="5"/><ellipse cx="27" cy="36.5" rx="2" ry="5"/><ellipse cx="31" cy="40" rx="1.8" ry="4"/></g>`;
    s += `<path d="M44 56C47 48 58 45 66 48C70 46 75 48 76 52L77 58M72 58V64M50 57L49 64M56 58L57 64" fill="none" stroke="#a8432a" stroke-opacity=".6" stroke-width="2.4" stroke-linecap="round"/>`;
    s += `<path d="M140 68C138 34 156 10 180 10C204 10 222 34 220 68Z" fill="#1e1410" stroke="#2a1a12" stroke-width="2.5"/>`;
    s += `<ellipse cx="180" cy="54" rx="36" ry="30" fill="url(#bc)"/><use href="#fogueira" x="165" y="36" width="30" height="30"/>`;
    s += `<use href="#ugo" x="86" y="2" width="62" height="62"/>`;
    s += `<g stroke="#2a1a12" stroke-linecap="round"><path d="M228 66L236 24M276 66L268 24" stroke-width="6"/><path d="M228 66L236 24M276 66L268 24" stroke="#9a6a3a" stroke-width="3"/><path d="M230 28H274" stroke-width="6"/><path d="M230 28H274" stroke="#9a6a3a" stroke-width="3"/></g>`;
    s += `<use href="#carne" x="232" y="28" width="22" height="22"/><use href="#carne" x="250" y="30" width="20" height="20"/>`;
    return svgImage(s, 720, 136, '0 0 360 68');
  })();

  /* ---------- guardar ---------- */
  const KEY = 'caverna-do-ugo.v1';
  let save = { best: {}, stars: {}, lastDay: null, streak: 0, days: [], mute: false, helped: false, recent: [] };
  try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { }
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { } };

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
  let lastShot = 0;
  const SFX = {
    shot: () => { const n = performance.now(); if (n - lastShot > 70) { lastShot = n; tone(520, .05, 'triangle', .025, -200); } },
    kill: () => tone(300, .12, 'square', .03, 300),
    steal: () => tone(140, .3, 'sawtooth', .06, -60),
    build: () => tone(180, .08, 'triangle', .07, -40),
    upgrade: () => { tone(400, .1, 'triangle', .05, 200); setTimeout(() => tone(600, .12, 'triangle', .05, 200), 90); },
    wave: () => { tone(110, .18, 'triangle', .09); setTimeout(() => tone(110, .18, 'triangle', .09), 200); },
    grito: () => tone(220, .5, 'sawtooth', .07, -120),
    win: () => [392, 494, 587, 784].forEach((f, i) => setTimeout(() => tone(f, .2, 'triangle', .06), i * 140)),
    lose: () => [300, 240, 180].forEach((f, i) => setTimeout(() => tone(f, .3, 'sawtooth', .05), i * 200)),
    erro: () => tone(120, .12, 'square', .04),
    perfeita: () => [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, .14, 'triangle', .05), 250 + i * 90)),
    novo: () => { tone(330, .15, 'triangle', .06); setTimeout(() => tone(247, .25, 'triangle', .06), 160); }
  };

  /* ---------- estado da interface ---------- */
  let g = null, cfg = null, speed = 1, paused = false, sel = null, buildType = null, hover = null, flash = null, floats = [];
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
  }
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
    $('#lista-recordes').innerHTML = rows.length ? rows.map(r => `<div class="recorde"><span>${esc(r.label || r.code)}</span><b>${fmt(r.score)}</b></div>`).join('')
      : '<p class="vazio">Ainda não tens recordes. Joga o desafio do dia!</p>';
  }
  $('#b-dia').onclick = () => start(U.dailyConfig(todayKey()));
  $('#b-dia-partilhar').onclick = () => {
    const d = U.dailyConfig(todayKey()), b = save.best[d.code];
    const txt = `Caverna do Ugo · Desafio do dia #${d.num}: ${d.title}\n` + (b ? `Fiz ${fmt(b.score)} pontos. Consegues fazer melhor?` : 'Consegues aguentar as 20 ondas?') + linkFor(d.code + (b ? '-p' + b.score : ''));
    shareText(txt);
  };
  $('#b-livre').onclick = () => start(U.freeConfig((Math.random() * 4294967295) >>> 0));
  const somLabel = () => 'Som: ' + (save.mute ? 'desligado' : 'ligado');
  function toggleSom() { save.mute = !save.mute; persist(); $('#b-som').textContent = somLabel(); $('#b-som2').textContent = somLabel(); }
  $('#b-som').onclick = toggleSom; $('#b-som2').onclick = toggleSom;
  $('#b-som').textContent = somLabel(); $('#b-som2').textContent = somLabel();

  /* ---------- ligações e partilha ---------- */
  function baseUrl() {
    if (!/^https?:$/.test(location.protocol)) return '';
    try { if (window.top !== window.self) return ''; } catch (e) { return ''; } // dentro de outra página: sem link
    return location.origin + location.pathname;
  }
  function linkFor(code) { const b = baseUrl(); return b ? '\n' + b + '#' + code : ''; }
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

  /* ---------- começar jogo ---------- */
  function start(c) {
    cfg = c; g = U.newGame(c); sel = null; buildType = null; floats = []; paused = false; speed = 1;
    $('#b-vel').textContent = '1×';
    document.querySelectorAll('.veu').forEach(v => v.hidden = true);
    $('#menu').classList.remove('ativo'); $('#jogo').classList.add('ativo');
    try { history.replaceState(null, '', '#' + c.code); } catch (e) { }
    buildBar(); closeSheet(); resize(); refreshHud(true);
    if (!save.helped) { $('#d-ajuda').hidden = false; paused = true; }
  }
  function toMenu() {
    g = null;
    document.querySelectorAll('.veu').forEach(v => v.hidden = true);
    $('#jogo').classList.remove('ativo'); $('#menu').classList.add('ativo');
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { }
    showView('v-desafios');
  }
  $('#b-ajuda-ok').onclick = () => { save.helped = true; persist(); $('#d-ajuda').hidden = true; paused = false; };

  /* ---------- barra de construção ---------- */
  function buildBar() {
    $('#barra').innerHTML = U.TOWER_ORDER.map(t => `<button class="def" data-t="${t}">${icon(t)}<span class="tx"><b>${t === 'bruto' ? 'Bruto' : U.TOWERS[t].n}</b><span>${icon('osso')}<em id="c-${t}">${U.costOf(g, t)}</em></span></span></button>`).join('');
    document.querySelectorAll('.def').forEach(b => b.onclick = () => {
      const t = b.dataset.t;
      const why = U.allowed(g, t);
      if (why) { toast(why); SFX.erro(); return; }
      buildType = buildType === t ? null : t;
      sel = null; closeSheet(); refreshBar();
      if (buildType) toast(t === 'estacas' ? 'Arrasta o dedo para pôr várias estacas seguidas' : 'Toca numa casa livre para pôr ' + U.TOWERS[t].n + '. Arrasta para ver como fica o caminho.', 3200);
    });
    refreshBar();
  }
  function refreshBar() {
    document.querySelectorAll('.def').forEach(b => {
      const t = b.dataset.t;
      b.classList.toggle('sel', buildType === t);
      b.classList.toggle('caro', g.bones < U.costOf(g, t));
      b.classList.toggle('proibido', !!U.allowed(g, t));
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
    const nextCost = U.upgradeCost(t);
    let next = null;
    if (nextCost != null) { const t2 = Object.assign({}, t, { lv: t.lv + 1 }); next = U.stats(g, t2); }
    const chips = [];
    const chip = (label, cur, nx, fmtv) => chips.push(`<span>${label} <b>${fmtv(cur)}</b>${nx != null && fmtv(nx) !== fmtv(cur) ? `<em>→${fmtv(nx)}</em>` : ''}</span>`);
    const n1 = v => (Math.round(v * 10) / 10).toLocaleString('pt-PT');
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
    if (t.buff) chips.push(`<span class="xb">${icon('estrela')} Xamã +${Math.round(t.buff * 100)}%</span>`);
    const maxLv = d.lv.length;
    const spec = t.spec && d.specs.find(x => x.id === t.spec);
    const choosing = nextCost == null && d.specs.length && !t.spec;
    const curTxt = t.type === 'estacas' ? 'Só bloqueia: alonga o caminho. O mamute parte-as.' : spec ? spec.d : d.lv[t.lv].t;
    const lvTxt = (maxLv > 1 ? Array.from({ length: maxLv }, (_, i) => `<i class="${i <= t.lv ? 'on' : ''}"></i>`).join('') + ` Nv ${t.lv + 1}` : '') + (spec ? ' · ' + esc(spec.n) : '');
    const cab = `<div class="cab">${icon(t.type)}<div class="nome"><b>${esc(d.n)}</b><span class="niv">${lvTxt}</span></div></div>`;
    const vender = `<div class="linha2"><button class="vender" id="f-vender">Vender <b>+${U.sellValue(g, t)}</b></button><button class="fechar" id="f-fechar" aria-label="Fechar">×</button></div>`;
    let html;
    if (choosing) {
      html = `<div class="topo">${cab}${vender}</div><div class="specs">` + d.specs.map(sp => `<button class="spec" data-s="${sp.id}" ${g.bones < sp.c ? 'disabled' : ''}><span class="l1"><b>${esc(sp.n)}</b><span class="preco">${icon('osso')}${sp.c}</span></span><small>${esc(sp.d)}</small></button>`).join('') + `</div>`;
    } else {
      const hasTarget = d.kind !== 'aura' && d.kind !== 'buff' && d.kind !== 'wall';
      html = `<div class="esq">${cab}<p class="desc">${esc(curTxt)}${nextCost != null ? ` <span class="seg">→ ${esc(d.lv[t.lv + 1].t)}</span>` : ''}</p>${chips.length ? `<div class="chips">${chips.join('')}</div>` : ''}</div><div class="dir">`;
      if (nextCost != null) html += `<button class="btn fogo" id="f-up" ${g.bones < nextCost ? 'disabled' : ''}>Melhorar ${icon('osso')}${nextCost}</button>`;
      else if (t.type !== 'estacas') html += `<span class="max">${spec ? 'Especialista' : 'Nível máximo'}</span>`;
      if (hasTarget) html += `<button class="alvo" id="f-alvo">Alvo: <b>${ALVOS.find(a => a[0] === t.target)[1]}</b></button>`;
      html += vender + `</div>`;
    }
    f.innerHTML = html; f.hidden = false; bar.hidden = true;
    f.classList.toggle('escolher', !!choosing);
    if (barH) f.style.height = barH + 'px';
    $('#f-fechar').onclick = () => { sel = null; closeSheet(); };
    $('#f-vender').onclick = () => { U.sell(g, t); sel = null; closeSheet(); refreshHud(true); };
    if ($('#f-up')) $('#f-up').onclick = () => { if (U.upgrade(g, t)) { openSheet(t); refreshHud(true); } };
    if ($('#f-alvo')) $('#f-alvo').onclick = () => { const i = ALVOS.findIndex(a => a[0] === t.target); t.target = ALVOS[(i + 1) % ALVOS.length][0]; openSheet(t); };
    f.querySelectorAll('.spec').forEach(b => b.onclick = () => { if (U.specialize(g, t, b.dataset.s)) { openSheet(t); refreshHud(true); } });
  }

  /* ---------- HUD ---------- */
  let lastHud = '';
  function refreshHud(force) {
    if (!g) return;
    const left = g.state === 'wave' ? U.remainingCount(g) : 0;
    const key = [g.bones, g.meat, g.wave, g.state, U.canCallNext(g), g.over, Math.ceil(g.ugo.gritoCd), left].join('|');
    const p = g.ugo.gritoCd > 0 ? 100 - g.ugo.gritoCd / g.rules.gritoCd * 100 : 100;
    $('#b-grito').style.setProperty('--p', p + '%');
    $('#b-grito').disabled = g.ugo.gritoCd > 0;
    if (!force && key === lastHud) return;
    lastHud = key;
    $('#h-ossos').textContent = fmt(g.bones);
    $('#h-carne').textContent = g.meat;
    $('#h-onda').textContent = g.wave;
    const nw = g.waves[g.wave];
    const seen = g.seen || (g.seen = new Set());
    $('#prox-lista').innerHTML = nw ? U.ENEMY_ORDER.filter(k => nw.preview[k]).map(k => `<button class="bicho${seen.has(k) ? '' : ' novo'}" data-k="${k}" title="${U.ENEMIES[k].n}">${icon(k)}×${nw.preview[k]}</button>`).join('') : '<span>Última onda!</span>';
    if (nw && g.state === 'build') {
      const fresh = U.ENEMY_ORDER.filter(k => nw.preview[k] && !seen.has(k));
      if (fresh.length && g.introduced !== g.wave && $('#d-ajuda').hidden) {
        g.introduced = g.wave;
        const k = fresh.includes('mamute') ? 'mamute' : fresh[fresh.length - 1];
        setTimeout(() => { if (g && g.state === 'build') { toast((g.wave ? 'Novo animal! ' : '') + DICA[k], 4800); SFX.novo(); } }, g.wave ? 600 : 300);
      }
    }
    const b = $('#b-onda');
    if (g.state === 'build') { b.disabled = !nw; b.textContent = g.wave === 0 ? 'Começar' : 'Onda ' + (g.wave + 1); }
    else if (U.canCallNext(g)) { b.disabled = false; b.textContent = 'Chamar já +15'; }
    else { b.disabled = true; b.textContent = 'Faltam ' + left; }
    refreshBar();
    if (sel && !$('#ficha').hidden && force) openSheet(sel);
  }
  $('#b-onda').onclick = () => {
    if (g && U.startWave(g)) { const w = g.waves[g.wave - 1]; for (const k in w.preview) (g.seen || (g.seen = new Set())).add(k); refreshHud(true); }
  };
  $('#prox-lista').addEventListener('click', ev => { const b = ev.target.closest('.bicho'); if (b) toast(DICA[b.dataset.k], 4800); });
  const DICA = {
    lobo: 'Lobo: rápido e anda em matilha. A Fogueira e o Bruto apanham vários de uma vez.',
    javali: 'Javali: aguenta muitas pancadas e tem couro duro.',
    tigre: 'Tigre: salta por cima de UMA estaca. Guarda defesas para o fim do caminho.',
    urso: 'Urso: lento mas com pele grossa (−50% dano). O fogo ignora a pele.',
    abutre: 'Abutre: voa direto à caverna, por cima de tudo. Só a Arqueira e o Ugo lhe acertam.',
    mamute: 'Mamute: chefe enorme que parte estacas pelo caminho. Junta muito dano no fim!'
  };
  $('#b-vel').onclick = () => { speed = speed === 1 ? 2 : speed === 2 ? 3 : 1; $('#b-vel').textContent = speed + '×'; };
  $('#b-pausa').onclick = () => { paused = true; $('#d-pausa').hidden = false; };
  $('#b-continuar').onclick = () => { paused = false; $('#d-pausa').hidden = true; };
  $('#b-recomecar').onclick = () => start(cfg);
  $('#b-sair').onclick = toMenu;
  $('#b-grito').onclick = () => { if (g && U.grito(g)) refreshHud(true); };
  document.addEventListener('visibilitychange', () => { if (document.hidden && g && !g.over && g.state === 'wave') { paused = true; $('#d-pausa').hidden = false; } });
  document.addEventListener('keydown', e => {
    if (!g) return;
    if (e.key === ' ') { e.preventDefault(); $('#b-onda').click(); }
    else if (e.key === 'Escape') { buildType = null; sel = null; closeSheet(); refreshBar(); }
    else if (e.key === 'g' || e.key === 'G') $('#b-grito').click();
    else if (/^[1-6]$/.test(e.key)) document.querySelectorAll('.def')[+e.key - 1].click();
  });

  let toastT = 0;
  function toast(t, ms) { const a = $('#aviso'); a.textContent = t; a.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => a.classList.remove('on'), ms || 2200); }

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
      if (res.why && (!quiet || res.why !== lastWhy)) toast(res.why);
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
    const p = cellAt(ev);
    if (ev.pointerType === 'mouse' || drag) hover = p;
    if (!drag || !g || !buildType) return;
    if (drag.paint && onBoard(p) && (p.c !== drag.c || p.r !== drag.r)) {
      drag.c = p.c; drag.r = p.r; drag.moved = true;
      if (!g.grid[p.r * COLS + p.c]) buildAt(p.c, p.r, true);
    } else if (!drag.paint && (p.c !== drag.c || p.r !== drag.r)) drag.moved = true;
  });
  canvas.addEventListener('pointerleave', ev => { if (!drag) hover = null; });
  canvas.addEventListener('pointerdown', ev => {
    if (!g || g.over) return;
    const { c, r } = cellAt(ev);
    if (r >= ROWS) { // caverna
      if (c >= 3 && c <= 5) $('#b-grito').click();
      return;
    }
    if (c < 0 || c >= COLS || r < 0) return;
    const cell = g.grid[r * COLS + c];
    if (buildType) {
      if (cell && !cell.obstacle) { openSheet(cell); return; }
      try { canvas.setPointerCapture(ev.pointerId); } catch (e) { }
      lastWhy = null; hover = { c, r };
      if (buildType === 'estacas') { drag = { paint: true, c, r }; buildAt(c, r, false); }
      else drag = { paint: false, c, r, touch: ev.pointerType !== 'mouse' };
      return;
    }
    if (cell && !cell.obstacle) openSheet(cell);
    else { sel = null; closeSheet(); }
  });
  const endDrag = (ev, cancel) => {
    if (!drag) return;
    const d = drag; drag = null;
    const p = cellAt(ev);
    if (!d.paint && buildType && !cancel) {
      // defesas: larga o dedo para construir onde está a pré-visualização
      if (onBoard(p) && !(g.grid[p.r * COLS + p.c] && !g.grid[p.r * COLS + p.c].obstacle)) buildAt(p.c, p.r, false);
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

  const SPEC_COL = { fogo: '#ff6a1a', dupla: '#e4c084', grande: '#ff6a1a', tochas: '#ffd36b', avalanche: '#9a8f86', atordoa: '#ffe066', rapida: '#7fd36b', certeira: '#e5482d', ritmo: '#c48aff', espiritos: '#8fd3ff' };
  const SPEC_ICON = { fogo: 'chama', dupla: 'lanca', grande: 'chama', tochas: 'chama', avalanche: 'pedrinha', atordoa: 'estrela', rapida: 'flecha', certeira: 'flecha', ritmo: 'estrela', espiritos: 'estrela' };
  function drawTower(t, time) {
    const x = px(t.c), yb = py(t.r) + cs * .45, lv = t.lv || 0;
    const col = t.spec ? SPEC_COL[t.spec] : lv >= 2 ? '#ffb02e' : '#d9963f';
    // chão: anel por nível
    if (lv || t.spec) {
      const pul = lv >= 2 || t.spec ? .5 + .5 * Math.sin(time / 260 + t.id) : 0;
      ctx.save();
      if (lv >= 2 || t.spec) { ctx.shadowColor = col; ctx.shadowBlur = cs * (.25 + pul * .35); }
      ctx.strokeStyle = col; ctx.lineWidth = cs * (lv >= 2 ? .09 : .06);
      ctx.fillStyle = lv >= 2 || t.spec ? 'rgba(255,176,46,' + (.12 + pul * .12) + ')' : 'rgba(217,150,63,.14)';
      ctx.beginPath(); ctx.ellipse(x, yb - cs * .06, cs * (.44 + lv * .03), cs * (.2 + lv * .015), 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    // tochas à volta da fogueira
    if (t.spec === 'tochas') for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; spr('chama', x + Math.cos(a) * cs * .55 - cs * .14, yb - cs * .5 + Math.sin(a) * cs * .3, cs * .28); }
    // tamanho e recuo ao disparar
    let S = cs * ((t.type === 'fogueira' ? 1.25 : 1.32) + .12 * lv + (t.spec ? .08 : 0) + (t.spec === 'grande' ? .1 : 0));
    let sx = 1, sy = 1, ox = 0;
    if (t.fireT > 0) { const k = Math.min(1, t.fireT / .18); sy = 1 - .08 * k; sx = 1 + .06 * k; if (t.aim != null) ox = -Math.cos(t.aim) * cs * .06 * k; }
    if (t.type === 'fogueira') { const f = 1 + Math.sin(time / 120 + t.id) * .025 * (lv + 1); sy *= f; }
    ctx.save(); ctx.translate(x + ox, yb); ctx.scale(sx, sy);
    spr(t.type, -S / 2, -S * .86, S);
    ctx.restore();
    // brilho dourado por cima no nível máximo
    if (lv >= 2) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .1 + .06 * Math.sin(time / 260 + t.id); spr(t.type, x - S / 2, yb - S * .86, S); ctx.restore(); }
    // faíscas da fogueira (nível 2+)
    if (t.type === 'fogueira' && lv >= 1) for (let k = 0; k < 2 + lv * 2; k++) {
      const ph = (time / 900 + k * .37 + t.id * .13) % 1;
      ctx.fillStyle = `rgba(255,${150 + k * 20 % 90},40,${1 - ph})`;
      ctx.beginPath(); ctx.arc(x + Math.sin(k * 2.3 + time / 300) * cs * .25, yb - cs * .5 - ph * cs * (.8 + lv * .2), cs * .045 * (1 - ph * .5), 0, 7); ctx.fill();
    }
    // faíscas do xamã a orbitar
    if (t.type === 'xama') for (let k = 0; k <= lv + (t.spec ? 1 : 0); k++) {
      const a = time / 500 + k * Math.PI * 2 / (lv + 1 + (t.spec ? 1 : 0));
      ctx.fillStyle = t.spec ? SPEC_COL[t.spec] : '#ffd36b';
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * cs * .45, yb - cs * .55 + Math.sin(a) * cs * .18, cs * .06, 0, 7); ctx.fill();
    }
    // divisas de patente (uma por nível)
    if (lv) {
      const bx = x - cs * .36, by0 = yb - S * .86 + cs * .08;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (let k = 0; k < lv; k++) {
        const by = by0 + k * cs * .13;
        ctx.strokeStyle = '#2a1a12'; ctx.lineWidth = cs * .13;
        ctx.beginPath(); ctx.moveTo(bx - cs * .12, by); ctx.lineTo(bx, by - cs * .09); ctx.lineTo(bx + cs * .12, by); ctx.stroke();
        ctx.strokeStyle = lv >= 2 ? '#ffb02e' : '#e4c084'; ctx.lineWidth = cs * .065;
        ctx.beginPath(); ctx.moveTo(bx - cs * .12, by); ctx.lineTo(bx, by - cs * .09); ctx.lineTo(bx + cs * .12, by); ctx.stroke();
      }
    }
    // medalha da especialização
    if (t.spec) {
      const bx = x + cs * .34, by = yb - S * .86 + cs * .05, R = cs * .19;
      ctx.fillStyle = '#2a1a12'; ctx.beginPath(); ctx.arc(bx, by, R + 2, 0, 7); ctx.fill();
      ctx.fillStyle = SPEC_COL[t.spec]; ctx.beginPath(); ctx.arc(bx, by, R, 0, 7); ctx.fill();
      spr(SPEC_ICON[t.spec], bx - R * .8, by - R * .8, R * 1.6);
    }
  }

  function drawThing(type, c, r, alpha) {
    const x = px(c), yb = py(r) + cs * .45;
    if (type === 'estacas') { const S = cs * 1.12; spr('estacas', x - S / 2, yb - S * .88, S, false, alpha); }
    else if (type === 'rocha' || type === 'cranio') { const S = cs * 1.05; spr(type, x - S / 2, yb - S * .86, S, false, alpha); }
    else if (type === 'feto') { const S = cs * 1.05; spr('feto', x - S / 2, yb - S * .86, S, false, alpha); }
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
    const pv = buildType && onBoard(hover) && !g.grid[hover.r * COLS + hover.c] ? previewFor(hover.c, hover.r) : null;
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
      if (!g.grid[hover.r * COLS + hover.c]) drawThing(buildType, hover.c, hover.r, .55);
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

    // ordenar por profundidade
    const items = [];
    for (let i = 0; i < g.grid.length; i++) { const o = g.grid[i]; if (o) items.push({ y: (i / COLS) | 0, o, c: i % COLS, r: (i / COLS) | 0 }); }
    for (const e of g.enemies) if (!e.fly) items.push({ y: e.y + .01, e });
    items.sort((a, b) => a.y - b.y);
    for (const it of items) {
      if (it.o) {
        if (U.TOWERS[it.o.type] && it.o.type !== 'estacas') drawTower(it.o, time); else drawThing(it.o.type, it.c, it.r);
        if (it.o.lv) { // marcas de nível
          for (let k = 0; k < it.o.lv + (it.o.spec ? 1 : 0); k++) { ctx.fillStyle = it.o.spec && k === it.o.lv ? '#ffb02e' : '#a8432a'; ctx.strokeStyle = '#2a1a12'; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.arc(px(it.c) - cs * .3 + k * cs * .2, py(it.r) + cs * .42, cs * .07, 0, 7); ctx.fill(); ctx.stroke(); }
        }
        if (it.o.buff) { spr('estrela', px(it.c) + cs * .22, py(it.r) - cs * .62, cs * .3); }
        if (!it.o.obstacle && canImprove(it.o)) { // seta: já dá para melhorar
          const ax = px(it.c) + cs * .36, ay = py(it.r) - cs * .02 + Math.sin(time / 180 + it.o.id) * cs * .05, w = cs * .13;
          ctx.fillStyle = '#3fae5a'; ctx.strokeStyle = '#2a1a12'; ctx.lineWidth = 1.6; ctx.lineJoin = 'round';
          ctx.beginPath(); ctx.moveTo(ax, ay - w * 1.3); ctx.lineTo(ax + w * 1.1, ay); ctx.lineTo(ax + w * .45, ay); ctx.lineTo(ax + w * .45, ay + w * 1.1);
          ctx.lineTo(ax - w * .45, ay + w * 1.1); ctx.lineTo(ax - w * .45, ay); ctx.lineTo(ax - w * 1.1, ay); ctx.closePath(); ctx.fill(); ctx.stroke();
        }
      } else drawEnemy(it.e, time);
    }
    for (const e of g.enemies) if (e.fly) drawEnemy(e, time);

    // projéteis
    for (const p of g.projs) {
      const lv = p.lv || 0, gold = lv >= 2 || p.spec;
      if (p.k === 'pedra' || p.k === 'pedrinha') {
        const tot = Math.hypot(p.tx - p.sx, p.ty - p.sy) || 1, rem = Math.hypot(p.tx - p.x, p.ty - p.y);
        const k = 1 - Math.min(1, rem / tot), lift = Math.sin(k * Math.PI) * cs * (p.lasca ? .35 : p.k === 'pedra' ? .9 : .4);
        const S = cs * (p.lasca ? .28 : p.k === 'pedra' ? .55 + lv * .12 : .35);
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
      if (f.k === 'grito') { ctx.strokeStyle = `rgba(255,176,46,${1 - k})`; ctx.lineWidth = cs * .2 * (1 - k) + 2; ctx.beginPath(); ctx.arc(px(4), py(12.9), cs * (1 + k * 5), Math.PI, 2 * Math.PI); ctx.stroke(); }
    }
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
  function canImprove(t) {
    if (!U.TOWERS[t.type] || t.type === 'estacas') return false;
    const c = U.upgradeCost(t);
    if (c != null) return g.bones >= c;
    const d = U.TOWERS[t.type];
    return !t.spec && d.specs.length > 0 && d.specs.some(sp => g.bones >= sp.c);
  }
  let pvCache = { k: null, v: null };
  function previewFor(c, r) {
    const k = c + ',' + r + ',' + buildType + ',' + g.bones;
    if (pvCache.k === k && pvCache.f === g.fields) return pvCache.v;
    pvCache = { k, f: g.fields, v: U.previewPath(g, c, r, buildType) };
    return pvCache.v;
  }
  function roundRect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

  function drawEnemy(e, time) {
    const E = U.ENEMIES[e.type];
    const S = cs * E.size * (e.fly ? 1.2 : 1.05);
    const bob = e.stun > 0 ? 0 : Math.sin(time / 90 + e.id) * cs * .03;
    const x = px(e.x), y = py(e.y);
    let top = e.fly ? y - S * .62 + bob * 2 : y + cs * .32 - S * .86 + bob;
    if (e.jumping) top -= cs * .45;
    spr(e.type, x - S / 2, top, S, e.dir < 0);
    if (e.hit > 0) { ctx.globalAlpha = .35; spr(e.type, x - S / 2, top, S, e.dir < 0); ctx.globalAlpha = 1; }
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
        case 'kill': SFX.kill(); floats.push({ txt: '+' + ev.bones, x: ev.x, y: ev.y, t: 0, life: .9, col: '#f3e9d6' }); hud = true; break;
        case 'steal': SFX.steal(); floats.push({ txt: '-' + ev.meat, x: 4, y: 12.4, t: 0, life: 1.1, col: '#ff6a4a' }); hud = true; navigator.vibrate && navigator.vibrate(60); break;
        case 'shot': SFX.shot(); break;
        case 'wave': SFX.wave(); toast('Onda ' + ev.n + '!'); hud = true; break;
        case 'waveDone':
          floats.push({ txt: 'Onda ' + ev.n + ' +' + ev.bonus, x: 4, y: 6, t: 0, life: 1.6, col: '#ffb02e' });
          if (ev.perfect) { floats.push({ txt: (ev.streak > 1 ? 'Perfeita ×' + ev.streak : 'Onda perfeita!') + ' +' + ev.perfect, x: 4, y: 7, t: 0, life: 1.9, col: '#9be07a', big: true }); SFX.perfeita(); }
          hud = true; break;
        case 'bonus': hud = true; break;
        case 'smash': floats.push({ txt: 'Crac!', x: ev.x, y: ev.y, t: 0, life: .8, col: '#f3e9d6' }); if (sel && !g.towers.includes(sel)) { sel = null; closeSheet(); } break;
        case 'grito': SFX.grito(); break;
        case 'upgrade': SFX.upgrade(); if (ev.txt) floats.push({ txt: ev.txt, x: ev.c, y: ev.r, t: 0, life: 1.3, col: '#ffb02e' }); break;
        case 'win': SFX.win(); break;
        case 'lose': SFX.lose(); break;
      }
    }
    g.events.length = 0;
    if (hud) refreshHud(true);
  }

  /* ---------- fim ---------- */
  function endGame() {
    const code = cfg.code, label = modeLabel(cfg);
    const prev = save.best[code];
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
    persist();
    $('#f-modo').textContent = label;
    $('#f-estrelas').innerHTML = starsDark(g.stars);
    $('#f-titulo').textContent = g.won ? 'A caverna resistiu!' : 'A caverna caiu na onda ' + g.wave;
    $('#f-numeros').innerHTML = `<div><b>${g.results.length}/20</b><span>ondas</span></div><div><b>${g.meat}</b><span>carne salva</span></div><div><b>${fmt(g.score)}</b><span>pontos</span></div>`;
    $('#f-ondas').innerHTML = U.resultSquares(g).map(k => `<i class="${k}"></i>`).join('');
    const fr = friendTarget;
    $('#f-recorde').textContent = fr && fr.code === code ? (g.score > fr.score ? `Bateste os ${fmt(fr.score)} pontos do teu amigo!` : `O teu amigo fez ${fmt(fr.score)}. Tenta outra vez!`)
      : isRecord && prev ? 'Novo recorde!' : prev ? 'O teu recorde: ' + fmt(prev.score) : '';
    $('#b-partilhar').hidden = !navigator.share;
    $('#d-fim').hidden = false;
  }
  function modeLabel(c) {
    if (c.mode === 'dia') return 'Desafio do dia #' + c.num;
    if (c.mode === 'desafio') return 'Desafio: ' + c.title;
    return 'Jogo livre';
  }
  function resultText() {
    const sq = U.resultSquares(g).map(k => ({ g: '🟩', y: '🟨', r: '🟥', x: '⬛' }[k])).join('');
    return `Caverna do Ugo · ${modeLabel(cfg)}${cfg.mode === 'dia' ? ': ' + cfg.title : ''}\n` +
      `${g.won ? 'A caverna resistiu' : 'Caí na onda ' + g.wave} · ${g.meat} carne · ${fmt(g.score)} pts\n` +
      sq.slice(0, 20) + '\n' + sq.slice(20) + '\nConsegues fazer melhor?' + linkFor(cfg.code + '-p' + g.score);
  }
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
      }
      for (const f of floats) f.t += dt;
      floats = floats.filter(f => f.t < f.life);
      if (flash) { flash.t -= dt; if (flash.t <= 0) flash = null; }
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
    $('#i-texto').textContent = friendTarget ? `Um amigo fez ${fmt(friendTarget.score)} pontos neste mapa. Consegues bater?` : 'Mesmo mapa e mesmas ondas para toda a gente.';
    $('#d-intro').hidden = false;
    $('#b-i-jogar').onclick = () => start(c);
    $('#b-i-menu').onclick = () => { $('#d-intro').hidden = true; try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { } };
    return true;
  }

  showView('v-desafios');
  fromHash();
  window.addEventListener('hashchange', () => { if (!g) fromHash(); });
})();
