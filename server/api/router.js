// REST API marshrutizatori: yo'l → handler, autentifikatsiya darajasi va so'rov tanasi chegarasi.
'use strict';
const { HttpError, send, readBody, clientIp, bad } = require('../utils/http');
const { csrfCheck } = require('../middleware/security');
const { limited, LIMITS } = require('../middleware/ratelimit');
const { authenticate } = require('../middleware/auth');
const leaderboard = require('../services/leaderboard');

const routes = [];
const BODY = { none: 16e3, session: 16e3, user: 16e3, admin: 6e6, super: 60e6 };

// opts: { auth: 'none'|'session'|'user'|'admin'|'super', body: maxBytes }
function route(method, pattern, handler, opts = {}) {
  const keys = [];
  const re = new RegExp('^' + pattern.replace(/:(\w+)/g, (_, k) => (keys.push(k), '([^/]+)')) + '$');
  const auth = opts.auth || 'user';
  routes.push({ method, re, keys, handler, auth, body: opts.body || BODY[auth] });
}

async function dispatch(req, res, url) {
  const ip = clientIp(req);
  if (limited('ip:' + ip, LIMITS.ip)) return send(res, 429, { error: "Juda ko'p so'rov. Biroz kuting." }, { 'Retry-After': '10' });
  const r = routes.find((x) => x.method === req.method && x.re.test(url.pathname));
  if (!r) {
    if (routes.some((x) => x.re.test(url.pathname))) throw new HttpError(405, 'Usul ruxsat etilmagan');
    throw new HttpError(404, 'Topilmadi');
  }
  const m = url.pathname.match(r.re);
  let params;
  try { params = Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])])); } catch { bad("Noto'g'ri manzil"); }
  csrfCheck(req);

  let ctx = { user: null, admin: null, role: null, token: null };
  if (r.auth !== 'none') {
    ctx = await authenticate(req, r.auth);
    const bucket = ctx.admin ? LIMITS.admin : LIMITS.user;
    if (limited('u:' + ctx.user.id, bucket)) return send(res, 429, { error: "Juda ko'p so'rov. Biroz kuting." }, { 'Retry-After': '5' });
  }
  const body = ['POST', 'PUT', 'PATCH'].includes(req.method) ? await readBody(req, r.body) : {};
  if (body === null || typeof body !== 'object' || Array.isArray(body)) bad("Noto'g'ri so'rov");
  const out = await r.handler({ req, res, params, body, query: url.searchParams, ip, ...ctx });
  if (req.method !== 'GET') leaderboard.invalidate();
  if (out !== undefined && !res.headersSent) send(res, 200, out);
}

module.exports = { route, dispatch, routes };
