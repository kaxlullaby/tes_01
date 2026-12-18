const { badRequest } = require('../utils/errors');
const { isValidDate } = require('../utils/dates');

// Lempar 400 bila ada pesan kesalahan.
function assertValid(errors) {
  if (Object.keys(errors).length) throw badRequest('Data yang dikirim tidak valid', errors);
}

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const str = (v) => (typeof v === 'string' ? v.trim() : '');

function parseId(value) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) throw badRequest('ID tidak valid');
  return n;
}

function requireBody(body) {
  if (!isObject(body)) throw badRequest('Isi permintaan harus berupa objek JSON');
  return body;
}

module.exports = { assertValid, isObject, str, parseId, requireBody, isValidDate };
