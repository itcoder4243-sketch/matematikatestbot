// Mini App JS fayllari: sintaksis xatosi (masalan, ikki marta import qilingan nom) butun ilovani oq ekranga aylantiradi.
// Har bir modul ES modul sifatida tekshiriladi va import qilingan nomlar haqiqatan eksport qilinganmi — shu ham.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..', 'miniapp', 'js');
const files = [];
(function walk(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (f.name.endsWith('.js')) files.push(p); } }(ROOT));

test('Mini App JS modullarida sintaksis xatosi yo\'q', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mjs-'));
  const bad = [];
  for (const f of files) {
    const copy = path.join(tmp, path.basename(f, '.js') + '.mjs');
    fs.copyFileSync(f, copy);
    const r = spawnSync(process.execPath, ['--check', copy], { encoding: 'utf8' });
    if (r.status !== 0) bad.push(`${path.relative(ROOT, f)}: ${r.stderr.split('\n').find((l) => /Error/.test(l))}`);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  assert.deepEqual(bad, []);
});

test('import qilingan nomlar manba modulda eksport qilingan', () => {
  const exportsOf = (f) => {
    const s = fs.readFileSync(f, 'utf8');
    const names = new Set();
    for (const m of s.matchAll(/export\s+(?:async\s+)?(?:function\*?|const|let|class)\s+([\w$]+)/g)) names.add(m[1]);
    for (const m of s.matchAll(/export\s*\{([^}]+)\}/g)) m[1].split(',').forEach((x) => names.add(x.trim().split(/\s+as\s+/).pop()));
    return names;
  };
  const missing = [];
  for (const f of files) {
    const s = fs.readFileSync(f, 'utf8');
    for (const m of s.matchAll(/import\s*\{([^}]+)\}\s*from\s*'([^']+)'/g)) {
      const src = path.resolve(path.dirname(f), m[2]);
      const ex = exportsOf(src);
      for (const n of m[1].split(',').map((x) => x.trim().split(/\s+as\s+/)[0]).filter(Boolean)) if (!ex.has(n)) missing.push(`${path.relative(ROOT, f)}: ${n} ← ${m[2]}`);
    }
  }
  assert.deepEqual(missing, []);
});
