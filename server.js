// Labregos: servidor do jogo e do placar (sem dependências)
//   node server.js            -> http://localhost:8080
//   PORT=80 DATA_DIR=/data node server.js
// Serve os ficheiros do jogo e guarda o top dos jogadores em DATA_DIR/placar.json.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const PORT = +process.env.PORT || 8080;
const DATA_DIR = process.env.DATA_DIR || path.join(ROOT, 'data');
const FILE = path.join(DATA_DIR, 'placar.json');
const FILE_NOMES = path.join(DATA_DIR, 'nomes.json'); // cada nome fica do telemóvel que o usou primeiro
const KEEP = 100;     // entradas guardadas (o jogo mostra as 10 primeiras)
const PUBLIC = new Set(['index.html', 'css', 'js', 'assets', 'manifest.webmanifest', 'sw.js']);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json'
};

let placar = [];
try { placar = JSON.parse(fs.readFileSync(FILE, 'utf8')); if (!Array.isArray(placar)) placar = []; } catch (e) { placar = []; }
let nomes = {};
try { nomes = JSON.parse(fs.readFileSync(FILE_NOMES, 'utf8')) || {}; } catch (e) { nomes = {}; }
const resumo = t => require('crypto').createHash('sha256').update(String(t)).digest('hex');
// true se o nome é (ou passa a ser) deste telemóvel; false se já é de outro; null se os dados não servem
function reservar(nome, token) {
  if (!nome || typeof token !== 'string' || token.length < 20 || token.length > 100) return null;
  const k = nome.toLocaleLowerCase('pt-PT'), h = resumo(token);
  if (nomes[k]) return nomes[k] === h;
  nomes[k] = h;
  try { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(FILE_NOMES + '.tmp', JSON.stringify(nomes)); fs.renameSync(FILE_NOMES + '.tmp', FILE_NOMES); } catch (e) { console.error('não foi possível guardar os nomes:', e.message); }
  return true;
}
function guardar() {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(FILE + '.tmp', JSON.stringify(placar));
    fs.renameSync(FILE + '.tmp', FILE);
  } catch (e) { console.error('não foi possível guardar o placar:', e.message); }
}

// nome limpo: letras, números, espaços e alguns sinais; até 16 caracteres
const limparNome = s => String(s || '').normalize('NFC').replace(/[^\p{L}\p{N} ._\-!?']/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);
const top = () => placar.slice(0, 10).map(({ nome, heroi, pontos, onda, nivel, at }) => ({ nome, heroi: heroi || 'hugo', pontos, onda, nivel, at }));

// limite simples por endereço: 20 envios por 10 minutos
const envios = new Map();
function limitado(ip) {
  const agora = Date.now(), l = (envios.get(ip) || []).filter(t => agora - t < 600000);
  l.push(agora); envios.set(ip, l);
  return l.length > 20;
}

// o jogo pode estar noutro endereço (por exemplo no GitHub Pages) e usar este placar
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400' };

function json(res, code, body) {
  res.writeHead(code, Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, CORS));
  res.end(JSON.stringify(body));
}

function api(req, res) {
  if (req.method === 'OPTIONS') { res.writeHead(204, CORS); return res.end(); }
  if (req.method === 'GET') return json(res, 200, top());
  if (req.method !== 'POST') return json(res, 405, { erro: 'método' });
  let raw = '';
  req.on('data', c => { raw += c; if (raw.length > 2000) req.destroy(); });
  req.on('end', () => {
    let b; try { b = JSON.parse(raw); } catch (e) { return json(res, 400, { erro: 'json' }); }
    const heroi = b.heroi === 'alice' ? 'alice' : 'hugo', nome = limparNome(b.nome), pontos = Math.floor(+b.pontos), onda = Math.floor(+b.onda), nivel = Math.floor(+b.nivel) || 1;
    if (!nome || !(pontos >= 0 && pontos < 1e9) || !(onda >= 0 && onda < 10000)) return json(res, 400, { erro: 'dados' });
    if (limitado(String(req.headers['cf-connecting-ip'] || req.socket.remoteAddress))) return json(res, 429, { erro: 'calma' });
    const meu = reservar(nome, b.token);
    if (meu === null) return json(res, 400, { erro: 'dados' });
    if (!meu) return json(res, 200, { ocupado: true });
    // cada nome fica só com o seu melhor resultado
    const key = nome.toLocaleLowerCase('pt-PT');
    const i = placar.findIndex(x => x.nome.toLocaleLowerCase('pt-PT') === key);
    let melhorou = true;
    if (i >= 0) { if (placar[i].pontos >= pontos) melhorou = false; else placar.splice(i, 1); }
    if (melhorou) {
      placar.push({ nome, heroi, pontos, onda, nivel, at: Date.now() });
      placar.sort((a, b) => b.pontos - a.pontos || a.at - b.at);
      placar = placar.slice(0, KEEP);
      guardar();
    }
    const pos = placar.findIndex(x => x.nome.toLocaleLowerCase('pt-PT') === key) + 1;
    json(res, 200, { top: top(), posicao: pos || null, melhorou });
  });
}

function apiNome(req, res) {
  if (req.method === 'OPTIONS') { res.writeHead(204, CORS); return res.end(); }
  if (req.method !== 'POST') return json(res, 405, { erro: 'método' });
  let raw = '';
  req.on('data', c => { raw += c; if (raw.length > 1000) req.destroy(); });
  req.on('end', () => {
    let b; try { b = JSON.parse(raw); } catch (e) { return json(res, 400, { erro: 'json' }); }
    if (limitado(String(req.headers['cf-connecting-ip'] || req.socket.remoteAddress))) return json(res, 429, { erro: 'calma' });
    const ok = reservar(limparNome(b.nome), b.token);
    if (ok === null) return json(res, 400, { erro: 'dados' });
    json(res, 200, { ok });
  });
}

function estatico(req, res) {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p === '/') p = '/index.html';
  const rel = path.normalize(p).replace(/^[/\\]+/, '');
  const file = path.join(ROOT, rel);
  if (!file.startsWith(ROOT + path.sep) || !PUBLIC.has(rel.split(/[/\\]/)[0])) { res.writeHead(404); return res.end('Não encontrado'); }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); return res.end('Não encontrado'); }
    const ext = path.extname(file).toLowerCase();
    res.writeHead(200, {
      'Content-Type': TYPES[ext] || 'application/octet-stream',
      'Content-Length': st.size,
      // html, js e css: o browser confirma sempre se há versão nova
      'Cache-Control': /\.(html|js|css)$/.test(ext) ? 'no-cache' : 'public, max-age=604800',
      'Last-Modified': st.mtime.toUTCString()
    });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  });
}

http.createServer((req, res) => {
  const rota = new URL(req.url, 'http://x').pathname;
  if (rota === '/api/placar') return api(req, res);
  if (rota === '/api/nome') return apiNome(req, res);
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
  estatico(req, res);
}).listen(PORT, () => console.log('Labregos em http://localhost:' + PORT));
