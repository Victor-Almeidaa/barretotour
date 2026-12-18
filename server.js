// Barretotour — servidor sem dependências (apenas Node.js 18+).
// Guarda cotações e depoimentos em data/db.json e protege o painel admin com senha.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'barretotour2026';
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const SESSION_MS = 8 * 60 * 60 * 1000;

if (!process.env.ADMIN_PASSWORD) {
  console.warn('\n⚠️  Usando a senha padrão do admin. Defina ADMIN_PASSWORD antes de publicar o site.\n');
}

/* ---------- banco em arquivo JSON ---------- */
fs.mkdirSync(DATA_DIR, { recursive: true });
function readDB() {
  try { return JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); }
  catch { return { cotacoes: [], depoimentos: [] }; }
}
function writeDB(db) {
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, DB_FILE);
}
if (!fs.existsSync(DB_FILE)) writeDB({ cotacoes: [], depoimentos: [] });

/* ---------- utilitários ---------- */
const sessions = new Map(); // token -> expira em
const hits = new Map();     // limite de requisições: chave -> [timestamps]

function rateLimit(key, max, windowMs) {
  const now = Date.now();
  const arr = (hits.get(key) || []).filter(t => now - t < windowMs);
  if (arr.length >= max) { hits.set(key, arr); return false; }
  arr.push(now); hits.set(key, arr); return true;
}
setInterval(() => {
  const now = Date.now();
  for (const [t, exp] of sessions) if (exp < now) sessions.delete(t);
  for (const [k, arr] of hits) if (!arr.some(t => now - t < 3600e3)) hits.delete(k);
}, 600e3).unref();

const clean = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
const ip = req => req.socket.remoteAddress || 'x';

function send(res, status, body, headers = {}) {
  const isObj = typeof body === 'object' && !Buffer.isBuffer(body);
  res.writeHead(status, {
    'Content-Type': isObj ? 'application/json; charset=utf-8' : 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store',
    ...headers,
  });
  res.end(isObj ? JSON.stringify(body) : body);
}

function readBody(req, limit = 1.2e6) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => {
      size += c.length;
      if (size > limit) { reject(Object.assign(new Error('Corpo muito grande'), { status: 413 })); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}); }
      catch { reject(Object.assign(new Error('JSON inválido'), { status: 400 })); }
    });
    req.on('error', reject);
  });
}

function isAdmin(req) {
  const m = /^Bearer (\w{64})$/.exec(req.headers.authorization || '');
  if (!m) return false;
  const exp = sessions.get(m[1]);
  if (!exp || exp < Date.now()) { sessions.delete(m[1]); return false; }
  return true;
}

function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(a).digest();
  const hb = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

const STATUS = ['Novo', 'Em contato', 'Fechado', 'Cancelado'];

/* ---------- rotas da API ---------- */
async function api(req, res, url) {
  const p = url.pathname;
  const m = req.method;

  // ----- públicas -----
  if (p === '/api/cotacoes' && m === 'POST') {
    if (!rateLimit('cot:' + ip(req), 10, 3600e3)) return send(res, 429, { error: 'Muitas solicitações. Tente mais tarde.' });
    const b = await readBody(req);
    if (b.site) return send(res, 201, { ok: true }); // honeypot (robôs)
    const zap = clean(b.whatsapp, 25).replace(/\D/g, '');
    const c = {
      id: crypto.randomUUID(),
      criadoEm: new Date().toISOString(),
      status: 'Novo',
      nome: clean(b.nome, 80),
      whatsapp: zap,
      passageiros: Math.min(Math.max(parseInt(b.passageiros, 10) || 1, 1), 50),
      ida: {
        origem: clean(b.ida && b.ida.origem, 80),
        cidade: clean(b.ida && b.ida.cidade, 80),
        estado: clean(b.ida && b.ida.estado, 80),
        pais: clean(b.ida && b.ida.pais, 80),
        data: clean(b.ida && b.ida.data, 10),
      },
      volta: {
        somenteIda: !!(b.volta && b.volta.somenteIda),
        destino: clean(b.volta && b.volta.destino, 80),
        data: clean(b.volta && b.volta.data, 10),
      },
      observacoes: clean(b.observacoes, 500),
    };
    if (c.nome.length < 2) return send(res, 400, { error: 'Informe seu nome.' });
    if (zap.length < 10 || zap.length > 15) return send(res, 400, { error: 'WhatsApp inválido.' });
    if (!c.ida.cidade || !c.ida.pais) return send(res, 400, { error: 'Informe o destino.' });
    const db = readDB(); db.cotacoes.unshift(c); writeDB(db);
    return send(res, 201, { ok: true, id: c.id });
  }

  if (p === '/api/depoimentos' && m === 'GET') {
    const db = readDB();
    const list = db.depoimentos.filter(d => d.aprovado)
      .map(({ id, nome, destino, nota, texto, foto, criadoEm }) => ({ id, nome, destino, nota, texto, foto, criadoEm }));
    return send(res, 200, list);
  }

  if (p === '/api/depoimentos' && m === 'POST') {
    if (!rateLimit('dep:' + ip(req), 5, 3600e3)) return send(res, 429, { error: 'Muitas solicitações. Tente mais tarde.' });
    const b = await readBody(req);
    if (b.site) return send(res, 201, { ok: true });
    let foto = '';
    if (b.foto) {
      if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(b.foto) || b.foto.length > 700e3)
        return send(res, 400, { error: 'Foto inválida ou muito grande.' });
      foto = b.foto;
    }
    const d = {
      id: crypto.randomUUID(), criadoEm: new Date().toISOString(), aprovado: false,
      nome: clean(b.nome, 60), destino: clean(b.destino, 80),
      nota: Math.min(Math.max(parseInt(b.nota, 10) || 5, 1), 5),
      texto: clean(b.texto, 600), foto,
    };
    if (d.nome.length < 2 || d.texto.length < 5) return send(res, 400, { error: 'Preencha nome e mensagem.' });
    const db = readDB(); db.depoimentos.unshift(d); writeDB(db);
    return send(res, 201, { ok: true });
  }

  // ----- login admin -----
  if (p === '/api/admin/login' && m === 'POST') {
    if (!rateLimit('login:' + ip(req), 5, 15 * 60e3)) return send(res, 429, { error: 'Muitas tentativas. Aguarde 15 minutos.' });
    const b = await readBody(req, 10e3);
    if (typeof b.senha !== 'string' || !safeEqual(b.senha, ADMIN_PASSWORD)) return send(res, 401, { error: 'Senha incorreta.' });
    const token = crypto.randomBytes(32).toString('hex');
    sessions.set(token, Date.now() + SESSION_MS);
    return send(res, 200, { token });
  }

  // ----- tudo abaixo exige login -----
  if (!p.startsWith('/api/admin/')) return send(res, 404, { error: 'Não encontrado' });
  if (!isAdmin(req)) return send(res, 401, { error: 'Não autorizado' });

  if (p === '/api/admin/logout' && m === 'POST') {
    sessions.delete(req.headers.authorization.slice(7));
    return send(res, 200, { ok: true });
  }

  if (p === '/api/admin/cotacoes' && m === 'GET') return send(res, 200, readDB().cotacoes);

  if (p === '/api/admin/depoimentos' && m === 'GET') return send(res, 200, readDB().depoimentos);

  let r;
  if ((r = /^\/api\/admin\/cotacoes\/([\w-]+)$/.exec(p))) {
    const db = readDB(); const i = db.cotacoes.findIndex(x => x.id === r[1]);
    if (i < 0) return send(res, 404, { error: 'Não encontrada' });
    if (m === 'PATCH') {
      const b = await readBody(req, 10e3);
      if (!STATUS.includes(b.status)) return send(res, 400, { error: 'Status inválido' });
      db.cotacoes[i].status = b.status; writeDB(db); return send(res, 200, db.cotacoes[i]);
    }
    if (m === 'DELETE') { db.cotacoes.splice(i, 1); writeDB(db); return send(res, 200, { ok: true }); }
  }

  if ((r = /^\/api\/admin\/depoimentos\/([\w-]+)$/.exec(p))) {
    const db = readDB(); const i = db.depoimentos.findIndex(x => x.id === r[1]);
    if (i < 0) return send(res, 404, { error: 'Não encontrado' });
    if (m === 'PATCH') {
      const b = await readBody(req, 10e3);
      db.depoimentos[i].aprovado = !!b.aprovado; writeDB(db); return send(res, 200, db.depoimentos[i]);
    }
    if (m === 'DELETE') { db.depoimentos.splice(i, 1); writeDB(db); return send(res, 200, { ok: true }); }
  }

  return send(res, 404, { error: 'Não encontrado' });
}

/* ---------- arquivos estáticos (somente a pasta public/) ---------- */
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
};
const CSP = "default-src 'self'; img-src 'self' data: https:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";

function serveStatic(req, res, url) {
  let rel;
  try { rel = decodeURIComponent(url.pathname); } catch { return send(res, 400, 'Requisição inválida'); }
  if (rel.endsWith('/')) rel += 'index.html';
  if (rel === '/admin') rel = '/admin.html';
  const file = path.normalize(path.join(PUBLIC_DIR, rel));
  if (file !== PUBLIC_DIR && !file.startsWith(PUBLIC_DIR + path.sep)) return send(res, 403, 'Acesso negado');
  fs.readFile(file, (err, data) => {
    if (err) return send(res, 404, 'Página não encontrada');
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'same-origin',
      'Content-Security-Policy': CSP,
    });
    res.end(data);
  });
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Método não permitido');
    serveStatic(req, res, url);
  } catch (e) {
    send(res, e.status || 500, { error: e.status ? e.message : 'Erro interno' });
  }
}).listen(PORT, () => console.log(`Barretotour no ar: http://localhost:${PORT}   (admin: /admin)`));
