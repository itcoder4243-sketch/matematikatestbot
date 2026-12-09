// Telegram Bot API mijozi (fetch orqali). Token URL ichida bo'lgani uchun xato matnlarida tozalanadi.
'use strict';
const config = require('../config');

class TelegramError extends Error {
  constructor(method, code, description) {
    super(`${method}: ${description}`);
    this.method = method; this.code = code; this.description = description;
  }
}

const scrub = (s) => (config.botToken ? String(s).split(config.botToken).join('***') : String(s));

async function tg(method, params = {}, timeoutMs = 15000) {
  if (!config.botToken) throw new TelegramError(method, 0, 'BOT_TOKEN berilmagan');
  let r;
  try {
    r = await fetch(`${config.tgApi}/bot${config.botToken}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (e) {
    throw new TelegramError(method, 0, scrub(e.cause?.message || e.message)); // tarmoq xatosi
  }
  let j;
  try { j = await r.json(); } catch { throw new TelegramError(method, r.status, `HTTP ${r.status}`); }
  if (!j.ok) throw new TelegramError(method, j.error_code || r.status, scrub(j.description || 'xato'));
  return j.result;
}

module.exports = { tg, TelegramError, scrub };
