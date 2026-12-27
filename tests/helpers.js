// Integratsion testlar uchun: soxta Telegram API + haqiqiy serverni alohida jarayonda ishga tushirish.
'use strict';
const http = require('node:http');
const net = require('node:net');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { signInitData } = require('../server/auth/telegram');

const ROOT = path.join(__dirname, '..');
const BOT_TOKEN = '123456:TEST-token-abcdefghijklmnopqrstuvwxyz';
const SUPER = 111;

const freePort = () => new Promise((ok) => { const s = net.createServer(); s.listen(0, () => { const p = s.address().port; s.close(() => ok(p)); }); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Soxta Telegram Bot API: chaqiruvlarni yozib boradi, getUpdates navbatini va getChatMember javobini boshqaramiz
async function mockTelegram() {
  const m = { calls: [], updates: [], members: {}, memberError: false, port: 0, seq: 100 };
  m.server = http.createServer((req, res) => {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', async () => {
      const match = /^\/bot([^/]+)\/(\w+)$/.exec(req.url);
      const reply = (result) => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ ok: true, result })); };
      if (!match || match[1] !== BOT_TOKEN) { res.writeHead(401, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ ok: false, error_code: 401, description: 'Unauthorized' })); }
      const method = match[2];
      const params = body ? JSON.parse(body) : {};
      m.calls.push({ method, params });
      if (method === 'getMe') return reply({ id: 1, is_bot: true, username: 'test_math_bot' });
      if (method === 'getUpdates') {
        for (let i = 0; i < 10 && !m.updates.length; i++) await sleep(100);
        return reply(m.updates.splice(0));
      }
      if (method === 'getChatMember') {
        if (m.memberError) { res.writeHead(502, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ ok: false, error_code: 502, description: 'Bad Gateway' })); }
        // kanal bo'yicha a'zolik: members['<chat>:<user>'], umumiy: members[user]; bot (id 1) — admin
        const st = m.members[`${params.chat_id}:${params.user_id}`] || m.members[params.user_id] || (params.user_id === 1 ? 'administrator' : 'left');
        return reply({ status: st, user: { id: params.user_id } });
      }
      if (method === 'getChat') {
        const at = String(params.chat_id).startsWith('@');
        return reply({ id: at ? -100900 - [...String(params.chat_id)].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 99991, 7) : Number(params.chat_id), title: 'Chat ' + params.chat_id, type: (m.chatTypes || {})[params.chat_id] || 'channel', username: at ? String(params.chat_id).slice(1) : undefined });
      }
      if (method === 'exportChatInviteLink') return reply('https://t.me/+inv' + Math.abs(Number(params.chat_id)));
      if (method === 'sendPoll') { m.seq++; return reply({ message_id: m.seq, poll: { id: 'poll' + m.seq } }); }
      if (/^send(Message|Photo)$/.test(method)) return reply({ message_id: ++m.seq });
      if (method === 'getChatAdministrators') return reply([]);
      return reply(true);
    });
  });
  await new Promise((ok) => m.server.listen(0, '127.0.0.1', ok));
  m.port = m.server.address().port;
  m.close = () => new Promise((ok) => { m.server.closeAllConnections?.(); m.server.close(ok); });
  return m;
}

async function startServer({ env = {}, dataDir } = {}) {
  const tg = await mockTelegram();
  const dir = dataDir || fs.mkdtempSync(path.join(os.tmpdir(), 'psm-test-'));
  const ctx = { tg, dir, logs: '' };

  ctx.boot = async () => {
    ctx.port = await freePort();
    ctx.base = `http://127.0.0.1:${ctx.port}`;
    ctx.proc = spawn(process.execPath, [path.join(ROOT, 'start.js')], {
      cwd: ROOT,
      env: { ...process.env, SKIP_DOTENV: '1', NODE_ENV: 'test', DEV_MODE: '0', PORT: String(ctx.port), DATA_DIR: dir, BOT_TOKEN, APP_URL: 'https://math.example.test',
        SUPERADMIN_TG_IDS: String(SUPER), TG_API: `http://127.0.0.1:${tg.port}`, SEED_ON_START: '1', ...env },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    ctx.proc.stdout.on('data', (d) => { ctx.logs += d; });
    ctx.proc.stderr.on('data', (d) => { ctx.logs += d; });
    for (let i = 0; i < 100; i++) {
      try { const r = await fetch(ctx.base + '/healthz'); if (r.ok) return; } catch { /* hali tayyor emas */ }
      await sleep(100);
    }
    throw new Error('Server ishga tushmadi:\n' + ctx.logs);
  };
  ctx.halt = () => new Promise((ok) => {
    if (!ctx.proc || ctx.proc.exitCode !== null) return ok();
    ctx.proc.once('exit', ok);
    ctx.proc.kill('SIGTERM');
    setTimeout(() => { try { ctx.proc.kill('SIGKILL'); } catch { /* tugagan */ } }, 4000).unref();
  });
  ctx.restart = async () => { await ctx.halt(); await ctx.boot(); };
  ctx.stop = async () => { await ctx.halt(); await tg.close(); try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* Windows: fayl band */ } };

  // HTTP so'rov. ip — X-Forwarded-For orqali (har bir test o'z "IP"siga ega, rate limit aralashmasin)
  ctx.req = async (method, p, { token, body, headers = {}, ip = '10.0.0.1', raw = false } = {}) => {
    const h = { 'X-Forwarded-For': ip, ...headers };
    if (token) h.Authorization = 'Bearer ' + token;
    if (body !== undefined && !h['Content-Type']) h['Content-Type'] = 'application/json';
    const r = await fetch(ctx.base + p, { method, headers: h, body: body === undefined ? undefined : (typeof body === 'string' ? body : JSON.stringify(body)) });
    if (raw) return r;
    const text = await r.text();
    let data = null;
    try { data = JSON.parse(text); } catch { data = text; }
    return { status: r.status, data, headers: r.headers };
  };

  ctx.initData = (user, { authDate = Math.floor(Date.now() / 1000), token = BOT_TOKEN } = {}) => {
    const p = new URLSearchParams({ auth_date: String(authDate), query_id: 'AAE' + user.id, user: JSON.stringify({ first_name: 'Test', ...user }) });
    p.set('hash', signInitData(p, token));
    return p.toString();
  };

  // Telegram orqali kirish → token
  ctx.login = async (id, extra = {}, ip = '10.1.' + (id % 250) + '.1') => {
    const r = await ctx.req('POST', '/api/tg-login', { body: { initData: ctx.initData({ id, ...extra }) }, ip });
    if (r.status !== 200) throw new Error(`login ${id}: ${r.status} ${JSON.stringify(r.data)}`);
    return r.data.token;
  };

  await ctx.boot();
  return ctx;
}

// Testlarda tez-tez kerak bo'ladigan admin amallari
function adminKit(ctx, token) {
  const call = async (method, p, body) => {
    const r = await ctx.req(method, p, { token, body, ip: '10.9.9.9' });
    if (r.status >= 400) throw new Error(`${method} ${p}: ${r.status} ${JSON.stringify(r.data)}`);
    return r.data;
  };
  return {
    call,
    topic: async (grade) => (await call('GET', '/api/admin/topics?grade=' + grade))[0],
    test: (body) => call('POST', '/api/admin/tests', { question_count: 10, time_limit_sec: 600, ...body }),
    question: (body) => call('POST', '/api/admin/questions', body),
    activate: (id) => call('PATCH', '/api/admin/tests/' + id, { status: 'active' }),
  };
}

module.exports = { startServer, adminKit, BOT_TOKEN, SUPER, sleep };
