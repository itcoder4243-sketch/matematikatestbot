// HTTP yordamchilari: xatolar, JSON javob, so'rov tanasini o'qish, IP.
'use strict';
const zlib = require('node:zlib');

class HttpError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}
const bad = (msg) => { throw new HttpError(400, msg); };
const notFound = (msg = 'Topilmadi') => { throw new HttpError(404, msg); };
const forbidden = (msg = "Ruxsat yo'q") => { throw new HttpError(403, msg); };

// 1.5 KB dan katta JSON javoblar gzip bilan siqiladi (mijoz qo'llasa)
function send(res, code, data, headers = {}) {
  let body = Buffer.from(JSON.stringify(data));
  const h = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', Vary: 'Accept-Encoding', ...headers };
  if (body.length > 1500 && /\bgzip\b/.test(res.req?.headers['accept-encoding'] || '')) {
    body = zlib.gzipSync(body, { level: 6 });
    h['Content-Encoding'] = 'gzip';
  }
  res.writeHead(code, { ...h, 'Content-Length': body.length });
  res.end(body);
}

function readBody(req, max) {
  return new Promise((resolve, reject) => {
    if (Number(req.headers['content-length']) > max) return reject(new HttpError(413, "So'rov juda katta"));
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > max) { reject(new HttpError(413, "So'rov juda katta")); req.destroy(); } else chunks.push(c);
    });
    req.on('end', () => {
      if (!size) return resolve({});
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); } catch { reject(new HttpError(400, "JSON noto'g'ri")); }
    });
    req.on('error', reject);
  });
}

// Proksi (Railway, nginx) haqiqiy IP ni X-Forwarded-For oxiriga qo'shadi; boshidagilarni mijoz soxtalashtirishi mumkin
function clientIp(req) {
  const xff = String(req.headers['x-forwarded-for'] || '').split(',').map((s) => s.trim()).filter(Boolean);
  return xff.length ? xff[xff.length - 1] : req.socket.remoteAddress;
}

module.exports = { HttpError, bad, notFound, forbidden, send, readBody, clientIp };
