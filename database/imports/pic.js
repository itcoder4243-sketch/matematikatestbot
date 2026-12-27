// Import fayllaridagi chizmalar: manbasi SVG, platformaga esa PNG yuklanadi (Telegram quizi SVG ni ko'rsatmaydi).
// PNG lar rasmlar/ papkasida: `node database/imports/pic.js` SVG larni chiqaradi, so'ng ular PNG ga aylantiriladi
// (masalan, PyMuPDF bilan). PNG hali bo'lmasa — SVG ishlatiladi.
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const DIR = path.join(__dirname, 'rasmlar');
const SOURCES = {}; // nom → SVG matni

function svg(w, h, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="Arial, sans-serif">`
    + `<rect width="${w}" height="${h}" fill="#fff"/>${body}</svg>`;
}

function pic(name, svgText) {
  SOURCES[name] = svgText;
  const png = path.join(DIR, name + '.png');
  return fs.existsSync(png) ? 'data:image/png;base64,' + fs.readFileSync(png).toString('base64')
    : 'data:image/svg+xml;base64,' + Buffer.from(svgText).toString('base64');
}

// ---------------------------------------------------------------- tez-tez kerak bo'ladigan chizmalar
const COLORS = ['#cfe2f7', '#d7f0d2', '#fbe8b0', '#f8d3d0', '#e4dbf5', '#cdeff0', '#fde2c4', '#e0f2fe', '#fce7f3'];
// cols × rows katakli to'r (to'rtburchaklarni sanash)
const grid = (cols, rows, w = 90, h = 70) => svg(30 + cols * w, 30 + rows * h, Array.from({ length: cols * rows }, (_, i) =>
  `<rect x="${15 + (i % cols) * w}" y="${15 + Math.floor(i / cols) * h}" width="${w}" height="${h}" fill="${COLORS[i % COLORS.length]}" stroke="#1f3a5f" stroke-width="3"/>`).join(''));
// Uchburchak: uchidan asosga ichki chiziqlar (xs — asosdagi nuqtalar, 20…340) va ichki gorizontal chiziqlar (ys, 20…220)
function fan(xs, ys = []) {
  const A = [180, 20], yb = 220, xl = 20, xr = 340;
  const edge = (y) => [A[0] - ((y - A[1]) * (A[0] - xl)) / (yb - A[1]), A[0] + ((y - A[1]) * (xr - A[0])) / (yb - A[1])];
  return svg(360, 240, `<polygon points="${A} ${xl},${yb} ${xr},${yb}" fill="#fef3c7" stroke="#1f3a5f" stroke-width="3"/>`
    + xs.map((x) => `<line x1="${A[0]}" y1="${A[1]}" x2="${x}" y2="${yb}" stroke="#1f3a5f" stroke-width="3"/>`).join('')
    + ys.map((y) => { const [l, r] = edge(y); return `<line x1="${l.toFixed(1)}" y1="${y}" x2="${r.toFixed(1)}" y2="${y}" stroke="#1f3a5f" stroke-width="3"/>`; }).join(''));
}
// Kub yoyilmasi: [ustun, qator, raqam]
const net = (cells) => svg(360, 280, cells.map(([c, r, v], i) => `<rect x="${20 + c * 80}" y="${20 + r * 80}" width="80" height="80" fill="${COLORS[i]}" stroke="#1f3a5f" stroke-width="3"/>`
  + `<text x="${60 + c * 80}" y="${72 + r * 80}" text-anchor="middle" font-size="36" font-weight="bold" fill="#1f3a5f">${v}</text>`).join(''));
// Uch bola va ularning gaplari: [ism, rang, gap]
const kids = (list) => svg(480, 150, list.map(([nm, c, say], i) => {
  const x = 80 + i * 160;
  return `<rect x="${x - 75}" y="5" width="150" height="34" rx="10" fill="#fff" stroke="#1f3a5f" stroke-width="2"/>`
    + `<text x="${x}" y="28" text-anchor="middle" font-size="13" font-weight="bold" fill="#1f3a5f">${say}</text>`
    + `<circle cx="${x}" cy="62" r="13" fill="${c}"/><rect x="${x - 15}" y="78" width="30" height="40" rx="10" fill="${c}"/>`
    + `<text x="${x}" y="140" text-anchor="middle" font-size="15" font-weight="bold" fill="#1f3a5f">${nm} (${i + 1})</text>`;
}).join(''));
const KID_COLORS = ['#7ea6d8', '#86c27a', '#e8b84a'];

module.exports = { svg, pic, grid, fan, net, kids, KID_COLORS };

if (require.main === module) {
  // Barcha import fayllarini yuklab, SVG manbalarini chiqarish papkasiga yozadi
  const out = process.argv[2] || DIR;
  require('./3-sinf-04-test');
  require('./3-sinf-05-06-testlar');
  require('./3-sinf-07-test');
  require('./3-sinf-08-test');
  require('./3-sinf-10-test');
  require('./3-sinf-11-13-testlar');
  require('./3-sinf-14-16-testlar');
  require('./3-sinf-17-20-testlar');
  require('./3-sinf-21-25-testlar');
  require('./3-sinf-26-30-testlar');
  require('./1-sinf-mavzular');
  require('./2-sinf-mavzular');
  require('./4-sinf-mavzular');
  for (const [name, s] of Object.entries(SOURCES)) fs.writeFileSync(path.join(out, name + '.svg'), s);
  console.log(Object.keys(SOURCES).join(' '));
}
