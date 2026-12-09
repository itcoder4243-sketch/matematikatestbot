// Brauzer xavfsizligi: CSP (XSS), clickjacking (faqat Telegram ichida joylashtirish), MIME-sniffing, CSRF.
'use strict';
const { HttpError } = require('../utils/http');

const HEADERS = {
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self' https://cdnjs.cloudflare.com https://telegram.org",
    "style-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com https://fonts.googleapis.com",
    "font-src 'self' data: https://cdnjs.cloudflare.com https://fonts.gstatic.com",
    "img-src 'self' data: blob: https:",
    "connect-src 'self'",
    "frame-ancestors 'self' https://web.telegram.org https://*.telegram.org",
    "base-uri 'none'", "form-action 'none'", "object-src 'none'",
  ].join('; '),
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  'Strict-Transport-Security': 'max-age=31536000',
  'Cross-Origin-Opener-Policy': 'same-origin',
};

function applyHeaders(res) { for (const [k, v] of Object.entries(HEADERS)) res.setHeader(k, v); }

// CSRF: sessiya tokeni faqat Authorization sarlavhasida yuboriladi (cookie emas), shuning uchun boshqa sayt
// foydalanuvchi nomidan so'rov yubora olmaydi. Qo'shimcha himoya: o'zgartiruvchi so'rov faqat JSON va faqat shu manbadan.
function csrfCheck(req) {
  if (req.method === 'GET' || req.method === 'HEAD') return;
  const origin = req.headers.origin;
  if (origin && origin !== 'null') {
    let host = '';
    try { host = new URL(origin).host; } catch { /* buzuq */ }
    const fwd = String(req.headers['x-forwarded-host'] || '').split(',')[0].trim();
    if (host !== req.headers.host && host !== fwd) throw new HttpError(403, 'Ruxsat etilmagan manba');
  }
  if (req.method !== 'DELETE' && !String(req.headers['content-type'] || '').startsWith('application/json')) {
    throw new HttpError(415, 'Faqat JSON qabul qilinadi');
  }
}

module.exports = { applyHeaders, csrfCheck, HEADERS };
