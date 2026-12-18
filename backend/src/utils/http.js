const { badRequest } = require('./errors');

const ok = (res, data, status = 200) => res.status(status).json({ success: true, data });

// Parameter query opsional berupa ID; kosong -> undefined, tidak valid -> 400.
function optionalId(value, name) {
  if (value === undefined || value === '') return undefined;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) throw badRequest(`Parameter ${name} tidak valid`);
  return n;
}

function optionalText(value) {
  return typeof value === 'string' && value.trim() ? value.trim().slice(0, 100) : undefined;
}

function optionalEnum(value, allowed, name) {
  if (value === undefined || value === '') return undefined;
  if (!allowed.includes(value)) throw badRequest(`Parameter ${name} harus salah satu dari: ${allowed.join(', ')}`);
  return value;
}

module.exports = { ok, optionalId, optionalText, optionalEnum };
