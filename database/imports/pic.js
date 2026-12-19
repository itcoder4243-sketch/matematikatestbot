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

module.exports = { svg, pic };

if (require.main === module) {
  // Barcha import fayllarini yuklab, SVG manbalarini chiqarish papkasiga yozadi
  const out = process.argv[2] || DIR;
  require('./3-sinf-04-test');
  require('./3-sinf-05-06-testlar');
  require('./3-sinf-07-test');
  require('./3-sinf-08-test');
  require('./3-sinf-10-test');
  for (const [name, s] of Object.entries(SOURCES)) fs.writeFileSync(path.join(out, name + '.svg'), s);
  console.log(Object.keys(SOURCES).join(' '));
}
