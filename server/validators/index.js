// API kirish ma'lumotlarini tekshirish uchun kichik yordamchilar.
'use strict';
const { bad } = require('../utils/http');

function int(v, { min = -Infinity, max = Infinity, name = 'Qiymat', optional = false } = {}) {
  if ((v === undefined || v === null || v === '') && optional) return null;
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) bad(`${name} noto'g'ri`);
  return n;
}

function str(v, { max = 200, min = 0, name = 'Matn', optional = false } = {}) {
  if ((v === undefined || v === null) && optional) return null;
  const s = String(v ?? '').trim();
  if (s.length < min) bad(`${name} kiritilmagan`);
  if (s.length > max) bad(`${name} juda uzun (ko'pi bilan ${max} belgi)`);
  return s;
}

const bool = (v) => v === true || v === 1 || v === '1' || v === 'true';

function oneOf(v, values, name = 'Qiymat') {
  if (!values.includes(v)) bad(`${name} noto'g'ri`);
  return v;
}

const grade = (v, optional = false) => int(v, { min: 1, max: 4, name: 'Sinf', optional });
const id = (v, name = 'ID') => int(v, { min: 1, max: Number.MAX_SAFE_INTEGER, name });

module.exports = { int, str, bool, oneOf, grade, id };
