// HTTP server, statik Mini App fayllari, fon vazifalari va Telegram botni ishga tushirish.
'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const zlib = require('node:zlib');
const config = require('./config');
const db = require('./database/db');
const { HttpError, send } = require('./utils/http');
const { applyHeaders } = require('./middleware/security');
const { limited, LIMITS } = require('./middleware/ratelimit');
const { clientIp } = require('./utils/http');

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.json': 'application/json', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json',
};

// Statik fayllar xotiraga yuklanadi: path traversal imkonsiz, diskka har so'rovda murojaat yo'q
function loadStatic() {
  const map = new Map();
  const BUILD = Date.now().toString(36);
  (function walk(dir, prefix) {
    for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
      const fp = path.join(dir, f.name);
      if (f.isDirectory()) walk(fp, `${prefix}${f.name}/`);
      else if (MIME[path.extname(f.name)]) {
        let body = fs.readFileSync(fp);
        if (f.name.endsWith('.html')) body = Buffer.from(body.toString('utf8').replace(/(src|href)="(\/[\w./-]+\.(?:js|css))"/g, `$1="$2?v=${BUILD}"`));
        // matnli fayllar oldindan siqiladi (gzip) — tarmoqda 3–5 barobar kam
        const gz = /^(text|application\/(json|manifest)|image\/svg)/.test(MIME[path.extname(f.name)]) ? zlib.gzipSync(body, { level: 9 }) : null;
        map.set(`/${prefix}${f.name}`, { body, gz: gz && gz.length < body.length ? gz : null, type: MIME[path.extname(f.name)], etag: `"${crypto.createHash('sha1').update(body).digest('base64url').slice(0, 20)}"` });
      }
    }
  })(config.miniappDir, '');
  map.set('/', map.get('/index.html'));
  map.set('/admin', map.get('/admin.html'));
  return map;
}

// Savol rasmi: mazmuni o'zgarmaydi (id = sha256), shuning uchun bir yillik kesh
function sendMedia(req, res, file) {
  const m = require('./services/media').read(file);
  if (!m) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Topilmadi'); }
  const etag = `"${m.id}"`;
  if (req.headers['if-none-match'] === etag) { res.writeHead(304, { ETag: etag }); return res.end(); }
  res.writeHead(200, { 'Content-Type': m.mime, 'Content-Length': m.data.length, 'Cache-Control': 'public, max-age=31536000, immutable', ETag: etag,
    'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox" }); // SVG to'g'ridan-to'g'ri ochilsa ham skript ishlamaydi
  res.end(req.method === 'HEAD' ? undefined : m.data);
}

function housekeeping() {
  try {
    require('./auth/sessions').purgeExpired();
    require('./services/attempts').finishStale();
    db.run('DELETE FROM notifications WHERE created_at < ?', Date.now() - 90 * 864e5);
    db.run('DELETE FROM audit_logs WHERE created_at < ?', Date.now() - 365 * 864e5);
    const name = require('./services/backup').daily();
    if (name) console.log('[zaxira]', name);
  } catch (e) { console.error('[housekeeping]', e); }
}

async function startApp({ port = config.port, startBot = true } = {}) {
  fs.mkdirSync(config.dataDir, { recursive: true });
  db.open();
  require('./services/media').migrateInline();
  require('./services/gamification').seedAchievements();
  require('./services/admins').bootstrap();
  if (config.seedOnStart) {
    const n = require('../database/seeds').seedTopics();
    if (n) console.log(`[seed] boshlang'ich mavzular: ${n} ta (savollar faqat admin tomonidan kiritiladi)`);
  }
  // Marshrutlar
  require('./controllers/auth');
  require('./controllers/student');
  require('./controllers/admin');
  const { dispatch } = require('./api/router');
  let STATIC = loadStatic();

  const server = http.createServer(async (req, res) => {
    applyHeaders(res);
    let url;
    try { url = new URL(req.url, 'http://x'); } catch { return send(res, 400, { error: "Noto'g'ri manzil" }); }
    try {
      if (url.pathname === '/healthz') return send(res, 200, { ok: true, bot: require('./bot/bot').status().polling });
      if (url.pathname.startsWith('/api/')) return await dispatch(req, res, url);
      if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
      if (limited('st:' + clientIp(req), LIMITS.static)) { res.writeHead(429); return res.end(); }
      if (url.pathname.startsWith('/media/')) return sendMedia(req, res, url.pathname.slice(7));
      if (config.devMode && (url.pathname === '/' || url.pathname === '/admin')) STATIC = loadStatic(); // lokal sinovda fayllarni qayta o'qish
      const f = STATIC.get(url.pathname);
      if (!f) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Topilmadi'); }
      if (req.headers['if-none-match'] === f.etag) { res.writeHead(304, { ETag: f.etag }); return res.end(); }
      const zip = f.gz && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
      const out = zip ? f.gz : f.body;
      // ?v=<build> bilan so'ralgan JS/CSS o'zgarmaydi — brauzer bir yil keshlaydi; HTML har safar tekshiriladi
      const cache = url.searchParams.has('v') && !f.type.startsWith('text/html') ? 'public, max-age=31536000, immutable' : 'no-cache';
      res.writeHead(200, { 'Content-Type': f.type, 'Content-Length': out.length, 'Cache-Control': cache, ETag: f.etag, Vary: 'Accept-Encoding', ...(zip ? { 'Content-Encoding': 'gzip' } : {}) });
      res.end(req.method === 'HEAD' ? undefined : out);
    } catch (e) {
      if (!(e instanceof HttpError)) console.error(new Date().toISOString(), req.method, url.pathname, e);
      if (!res.headersSent) send(res, e.code || 500, { error: e instanceof HttpError ? e.message : 'Server xatosi. Birozdan so\'ng urinib ko\'ring.', reason: e.reason, data: e.data });
    }
  });
  server.headersTimeout = 15e3;
  server.requestTimeout = 60e3;
  server.keepAliveTimeout = 65e3;

  housekeeping();
  const hk = setInterval(housekeeping, 3600e3);
  hk.unref();

  await new Promise((ok) => server.listen(port, ok));
  const bot = require('./bot/bot');
  console.log(`\n  PRESIDENT SCHOOL MATHEMATICS: http://localhost:${server.address().port}`);
  console.log(`  Admin panel: http://localhost:${server.address().port}/admin`);
  if (!config.appUrl) console.warn('  APP_URL berilmagan — Telegram Mini App tugmalari ishlamaydi');
  if (!config.superadmins.length) console.warn('  SUPERADMIN_TG_IDS berilmagan — admin panelga hech kim kira olmaydi');
  if (config.devMode) console.warn('  DEV_MODE=1 — Telegram\'siz sinov kirishi yoqilgan (production uchun emas!)');
  if (startBot) bot.start();

  let closing = false;
  function shutdown() {
    if (closing) return;
    closing = true;
    bot.stop();
    server.close(() => { try { db.close(); } catch { /* yopilgan */ } process.exit(0); });
    setTimeout(() => { try { db.close(); } catch { /* yopilgan */ } process.exit(0); }, 5000).unref();
  }
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
  process.on('uncaughtException', (e) => console.error('[uncaughtException]', e));
  process.on('unhandledRejection', (e) => console.error('[unhandledRejection]', e));
  return server;
}

module.exports = { startApp };
